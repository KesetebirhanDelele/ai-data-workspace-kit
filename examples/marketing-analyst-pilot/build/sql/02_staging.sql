-- STAGING: correct column types, blanks become NULL, repeated ad rows removed. No business rules yet.
create schema if not exists staging;

create or replace view staging.stg_client as
select client_id, client_name, client_type, service_area, fiscal_year_end from raw.dim_client;

create or replace view staging.stg_campaign as
select campaign_id, campaign_name, client_id, client_type, objective, region,
       start_date::date as start_date, end_date::date as end_date, budget::decimal(14,2) as budget,
       nullif(video_length_sec, '')::int as video_length_sec
from raw.dim_campaign;

create or replace view staging.stg_date as
select date::date as date, month, quarter, federal_fiscal_year from raw.dim_date;

create or replace view staging.stg_channel as
select channel, channel_type from raw.dim_channel;

-- One paid social file was loaded twice in August 2026. Keep the first copy of each ad_row_id.
create or replace view staging.stg_ad_daily as
select ad_row_id, date::date as date, month, campaign_id, client_id, client_type, objective, region, channel, age_band,
       spend::decimal(14,2) as spend, impressions::bigint as impressions, clicks::bigint as clicks,
       video_starts::bigint as video_starts, video_completions::bigint as video_completions,
       platform_conversions::bigint as platform_conversions
from raw.fact_ad_daily
qualify row_number() over (partition by ad_row_id order by load_no::int) = 1;

create or replace view staging.stg_media_plan as
select plan_id, month, campaign_id, client_id, client_type, objective, region, channel,
       planned_spend::decimal(14,2) as planned_spend
from raw.fact_media_plan;

create or replace view staging.stg_media_invoice as
select invoice_id, month, client_id, client_type, channel, invoiced_amount::decimal(14,2) as invoiced_amount
from raw.fact_media_invoice;

create or replace view staging.stg_web_daily as
select web_row_id, date::date as date, month, client_id, client_type, channel,
       nullif(campaign_id, '') as campaign_id, nullif(objective, '') as objective, nullif(region, '') as region,
       sessions::bigint as sessions, engaged_sessions::bigint as engaged_sessions,
       conversions::bigint as conversions, conversion_value::decimal(14,2) as conversion_value
from raw.fact_web_daily;

create or replace view staging.stg_social_post as
select post_id, publish_date::date as publish_date, month, client_id, client_type, platform, format, topic,
       impressions::bigint as impressions, reactions::bigint as reactions, comments::bigint as comments,
       shares::bigint as shares, saves::bigint as saves
from raw.fact_social_post;

create or replace view staging.stg_lead as
select lead_id, created_date::date as created_date, month, client_id, client_type, campaign_id, channel, company_size,
       form_type, pages_viewed::int as pages_viewed, returning_visitor, sales_calls::int as sales_calls, qualified
from raw.fact_lead;
