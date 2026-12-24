-- QUESTIONS: five stakeholder questions, answered from the marts. findings.py runs these and writes the memo.
-- "Last 12 months" is October 2025 to September 2026.

-- name: q1_monthly
-- Media director: which channel should get the next dollar? Cost per conversion by month.
select month, channel, sum(spend) as spend, sum(conversions) as conversions,
       sum(spend) / nullif(sum(conversions), 0) as cost_per_conversion
from marts.monthly_conversion_cost
where month between '2025-10' and '2026-09' and channel in ('Paid search', 'Paid social')
group by all order by month, channel;

-- name: q1_channel
select channel, sum(spend) as spend, sum(conversions) as conversions,
       sum(spend) / nullif(sum(conversions), 0) as cost_per_conversion
from marts.monthly_conversion_cost where month between '2025-10' and '2026-09'
group by all order by cost_per_conversion;

-- name: q1_funnel
-- Where does the rise come from: ad price, click rate, or what happens after the click?
with ads as (
  select month, channel, sum(spend) as spend, sum(impressions) as impressions, sum(clicks) as clicks
  from marts.fact_ad_daily where objective = 'Conversion' group by all
), web as (
  select month, channel, sum(sessions) as sessions, sum(conversions) as conversions
  from marts.fact_web_daily where is_paid and objective = 'Conversion' group by all
)
select month, channel, spend / impressions * 1000 as cpm, clicks::double / impressions as ctr,
       conversions::double / sessions as conversion_rate
from ads join web using (month, channel)
where month in ('2026-03', '2026-09') and channel in ('Paid search', 'Paid social') order by channel, month;

-- name: q1_same_campaigns
-- Is it only a change in which campaigns ran? Compare campaigns that ran in both months.
select campaign_id,
       sum(spend) filter (where month = '2026-07') / sum(conversions) filter (where month = '2026-07') as july,
       sum(spend) filter (where month = '2026-09') / sum(conversions) filter (where month = '2026-09') as september
from marts.monthly_conversion_cost where channel = 'Paid social'
group by all having july is not null and september is not null order by campaign_id;

-- name: q1_june_with_missing_tags
-- June paid social if the 21 days of missing link tags (question 5) had been credited correctly.
select sum(spend) / (sum(conversions) + (select sum(conversions) from marts.fact_web_daily
         where channel = 'Unassigned' and sessions > 500)) as cost_per_conversion
from marts.monthly_conversion_cost where channel = 'Paid social' and month = '2026-06';

-- name: q2_pacing
-- Account director: which campaigns finished far from their budget? Whole campaign life, finished campaigns only.
select c.campaign_id, c.campaign_name, cl.client_name, c.end_date, c.budget, sum(a.spend) as spend,
       sum(a.spend) / max(c.budget) as pacing, sum(a.spend) filter (where a.after_end_date) as spend_after_end,
       count(*) filter (where a.after_end_date) as rows_after_end
from marts.dim_campaign c join marts.dim_client cl using (client_id) join marts.fact_ad_daily a using (campaign_id)
where c.end_date < date '2026-09-30'
group by all order by pacing;

-- name: q3_invoices
-- Finance: does media spend match the invoices?
select i.invoice_id, i.month, cl.client_name, i.channel, i.invoiced_amount, coalesce(a.spend, 0) as spend,
       i.invoiced_amount - coalesce(a.spend, 0) as gap, i.invoiced_amount / nullif(a.spend, 0) - 1 as gap_pct
from marts.fact_media_invoice i join marts.dim_client cl using (client_id)
left join (select month, client_id, channel, sum(spend) as spend from marts.fact_ad_daily group by all) a
  using (month, client_id, channel)
order by gap desc;

-- name: q4_format
-- Creative and social team: which posts worked best? Posts from the last 7 days are left out: still collecting activity.
select platform, format, count(*) as posts, sum(impressions) as impressions,
       sum(engagements)::double / sum(impressions) as engagement_rate
from marts.fact_social_post where publish_date between date '2025-10-01' and date '2026-09-23'
group by all order by platform, engagement_rate desc;

-- name: q4_topic
select topic, count(*) as posts, sum(engagements)::double / sum(impressions) as engagement_rate
from marts.fact_social_post where publish_date between date '2025-10-01' and date '2026-09-23'
group by all order by engagement_rate desc;

-- name: q4_topic_by_platform
select platform, arg_max(topic, r) as best_topic, arg_min(topic, r) as weakest_topic from (
  select platform, topic, sum(engagements)::double / sum(impressions) as r
  from marts.fact_social_post where publish_date between date '2025-10-01' and date '2026-09-23' group by all
) group by platform order by platform;

-- name: q4_all_formats
select format, count(*) as posts, sum(engagements)::double / sum(impressions) as engagement_rate
from marts.fact_social_post where publish_date between date '2025-10-01' and date '2026-09-23'
group by all order by engagement_rate desc;

-- name: q5_rows
-- Web team and programme manager: why did one client's paid social conversions fall in June 2026?
select w.date, w.client_id, cl.client_name, w.sessions, w.conversions
from marts.fact_web_daily w join marts.dim_client cl using (client_id)
where w.channel = 'Unassigned' and w.sessions > 500 order by w.date;

-- name: q5_monthly
-- The same client by month.
select month, coalesce(sum(conversions) filter (where channel = 'Paid social'), 0) as paid_social,
       coalesce(sum(conversions) filter (where channel = 'Unassigned'), 0) as unassigned
from marts.fact_web_daily
where client_id in (select client_id from marts.fact_web_daily where channel = 'Unassigned' and sessions > 500)
  and month between '2026-05' and '2026-07'
group by all order by month;

-- name: check_repeats
-- What the ad file that was loaded twice would have added to spend.
select count(*) as rows, sum(spend::decimal(14,2)) as spend, min(month) as first_month, max(month) as last_month
from raw.fact_ad_daily where load_no <> '1';
