-- STAGING layer: one light clean-up per source. Consistent names and types, empty strings to NULL,
-- duplicates removed (a re-sync can load the same line twice in real life).
create schema if not exists staging;

create or replace view staging.stg_order_lines as
select
  order_id, line_id, order_date, month as order_month, channel, region,
  nullif(store_id, '') as store_id, nullif(customer_id, '') as customer_id, segment,
  sku, category, qty::integer as qty,
  gross_sales::decimal(12, 2) as gross_sales,
  discount::decimal(12, 2) as discount,
  net_sales::decimal(12, 2) as net_sales,
  cogs::decimal(12, 2) as cogs
from raw.fact_order_line
qualify row_number() over (partition by line_id order by order_date) = 1;

create or replace view staging.stg_returns as
select
  return_id, line_id, order_id, return_date, return_month, month as sale_month,
  channel, region, category, segment, qty::integer as qty,
  refund_amount::decimal(12, 2) as refund_amount,
  cogs_returned::decimal(12, 2) as cogs_returned, reason
from raw.fact_return
qualify row_number() over (partition by return_id order by return_date) = 1;

create or replace view staging.stg_products as
select sku, product_name, category, list_price::decimal(10, 2) as list_price, unit_cost::decimal(10, 2) as unit_cost, launched_month
from raw.dim_product;
