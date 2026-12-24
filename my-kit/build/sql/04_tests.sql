-- TESTS: each query returns the rows that break a rule. build.py stops if a count is not the expected one.
-- The first four are planted teaching issues. Their expected counts are not zero.

-- name: DQ-01 ad rows loaded twice (raw) | expect 240
select * from raw.fact_ad_daily where load_no <> '1';

-- name: DQ-02 unassigned visits above 500 a day | expect 21
select * from marts.fact_web_daily where channel = 'Unassigned' and sessions > 500;

-- name: DQ-03 ads after the campaign end date | expect 12
select * from marts.fact_ad_daily where after_end_date;

-- name: DQ-04 invoice more than 1% above ad spend | expect 3
select i.invoice_id
from marts.fact_media_invoice i
left join (select month, client_id, channel, sum(spend) as spend from marts.fact_ad_daily group by all) a
  using (month, client_id, channel)
where i.invoiced_amount > coalesce(a.spend, 0) * 1.01;

-- name: DQ-05 ad rows with no known campaign | expect 0
select a.ad_row_id from marts.fact_ad_daily a anti join marts.dim_campaign c using (campaign_id);

-- name: DQ-06 paid visits with no campaign, or unpaid visits with one | expect 0
select w.web_row_id from marts.fact_web_daily w join marts.dim_channel ch using (channel)
left join marts.dim_campaign c using (campaign_id)
where (ch.channel_type = 'Paid') <> (c.campaign_id is not null);

-- name: DQ-07 clicks above impressions | expect 0
select ad_row_id from marts.fact_ad_daily where clicks > impressions;

-- name: DQ-08 dates after 30 September 2026 | expect 0
select date from marts.fact_ad_daily where date > date '2026-09-30'
union all select date from marts.fact_web_daily where date > date '2026-09-30';

-- name: T-09 ad_row_id still repeated after cleaning | expect 0
select ad_row_id from marts.fact_ad_daily group by 1 having count(*) > 1;

-- name: T-10 channel missing from dim_channel | expect 0
select channel from (select channel from marts.fact_ad_daily union select channel from marts.fact_web_daily
  union select channel from marts.fact_media_plan) x anti join marts.dim_channel using (channel);

-- name: T-11 conversion cost table does not add up to its two sources | expect 0
select * from (
  select (select sum(spend) from marts.monthly_conversion_cost) - (select sum(spend) from marts.fact_ad_daily where objective = 'Conversion') as spend_gap,
         (select sum(conversions) from marts.monthly_conversion_cost) - (select sum(conversions) from marts.fact_web_daily where is_paid and objective = 'Conversion') as conversion_gap
) where spend_gap <> 0 or conversion_gap <> 0;
