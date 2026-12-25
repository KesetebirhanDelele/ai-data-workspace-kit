-- MARTS: the tables that reports and Power BI read. One row per the grain in examples/marketing-analyst-pilot/04-practice-data.md.
create schema if not exists marts;

create or replace table marts.dim_client   as select * from staging.stg_client;
create or replace table marts.dim_campaign as select * from staging.stg_campaign;
create or replace table marts.dim_date     as select * from staging.stg_date;
create or replace table marts.dim_channel  as select * from staging.stg_channel;

create or replace table marts.fact_ad_daily as
select a.*, a.date > c.end_date as after_end_date      -- real spend, but not approved for that day
from staging.stg_ad_daily a left join staging.stg_campaign c using (campaign_id);

-- month_start gives the monthly tables a real date, so Power BI can join them to dim_date.
create or replace table marts.fact_media_plan as
select *, (month || '-01')::date as month_start from staging.stg_media_plan;

create or replace table marts.fact_media_invoice as
select *, (month || '-01')::date as month_start from staging.stg_media_invoice;

-- A visit is paid when a campaign can be credited with it. Official conversions count paid visits only.
create or replace table marts.fact_web_daily as
select *, campaign_id is not null as is_paid from staging.stg_web_daily;

create or replace table marts.fact_social_post as
select *, reactions + comments + shares + saves as engagements from staging.stg_social_post;

create or replace table marts.fact_lead as select * from staging.stg_lead;

-- Spend next to the official conversions, for campaigns with a conversion goal.
-- Each side is added up first and joined after. Joining daily rows directly would multiply the numbers.
create or replace table marts.monthly_conversion_cost as
with ads as (
  select month, client_id, client_type, campaign_id, channel, sum(spend) as spend
  from marts.fact_ad_daily where objective = 'Conversion' group by all
), web as (
  select month, client_id, client_type, campaign_id, channel, sum(sessions) as sessions,
         sum(conversions) as conversions, sum(conversion_value) as conversion_value
  from marts.fact_web_daily where is_paid and objective = 'Conversion' group by all
)
select month, client_id, client_type, campaign_id, channel, coalesce(spend, 0) as spend,
       coalesce(sessions, 0) as sessions, coalesce(conversions, 0) as conversions,
       coalesce(conversion_value, 0) as conversion_value
from ads full join web using (month, client_id, client_type, campaign_id, channel);
