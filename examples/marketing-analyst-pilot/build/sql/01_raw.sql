-- RAW: the CSV files exactly as exported. Every column is text. Nothing is fixed here.
-- build.py replaces {data} with the path of examples/marketing-analyst-pilot/data.
create schema if not exists raw;
create or replace table raw.dim_client         as select * from read_csv('{data}/dim_client.csv',         header = true, all_varchar = true);
create or replace table raw.dim_campaign       as select * from read_csv('{data}/dim_campaign.csv',       header = true, all_varchar = true);
create or replace table raw.dim_date           as select * from read_csv('{data}/dim_date.csv',           header = true, all_varchar = true);
create or replace table raw.dim_channel        as select * from read_csv('{data}/dim_channel.csv',        header = true, all_varchar = true);
create or replace table raw.fact_ad_daily      as select * from read_csv('{data}/fact_ad_daily.csv',      header = true, all_varchar = true);
create or replace table raw.fact_media_plan    as select * from read_csv('{data}/fact_media_plan.csv',    header = true, all_varchar = true);
create or replace table raw.fact_media_invoice as select * from read_csv('{data}/fact_media_invoice.csv', header = true, all_varchar = true);
create or replace table raw.fact_web_daily     as select * from read_csv('{data}/fact_web_daily.csv',     header = true, all_varchar = true);
create or replace table raw.fact_social_post   as select * from read_csv('{data}/fact_social_post.csv',   header = true, all_varchar = true);
create or replace table raw.fact_lead          as select * from read_csv('{data}/fact_lead.csv',          header = true, all_varchar = true);
