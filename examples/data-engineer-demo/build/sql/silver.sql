-- SILVER: typed, de-duplicated and checked. One row per real thing.
-- Rows that break a hard rule go to silver.quarantine with the reason; they are never silently dropped.
create schema if not exists silver;

create or replace table silver.order_lines as
select order_id, line_id, order_date::date as order_date, month, channel, region,
       nullif(store_id, '') as store_id, nullif(customer_id, '') as customer_id, segment, sku, category,
       qty::integer as qty, gross_sales::decimal(12, 2) as gross_sales, discount::decimal(12, 2) as discount,
       net_sales::decimal(12, 2) as net_sales, cogs::decimal(12, 2) as cogs
from bronze.order_lines
qualify row_number() over (partition by line_id order by _loaded_at desc) = 1;

create or replace table silver.products as
select sku, product_name, category, list_price::decimal(10, 2) as list_price, unit_cost::decimal(10, 2) as unit_cost, launched_month
from bronze.products;

create or replace table silver.stores as
select store_id, store_name, region, opened_month from bronze.stores;

create or replace table silver.store_history as
select store_sk, store_id, store_name, region, valid_from::date as valid_from, valid_to::date as valid_to, is_current::boolean as is_current
from bronze.store_history;

create or replace table silver.customers as
select customer_id, home_region, loyalty_member, nullif(first_order_month, '') as first_order_month from bronze.customers;

-- Returns: one row per return_id. A re-sent row is the same return, so keep the latest copy (merge on the key).
create or replace table silver.quarantine as
select r.*, case when r.return_id is null or r.return_id = '' then 'missing return_id'
                 when l.line_id is null then 'no matching order line'
                 when coalesce(try_cast(r.qty as integer), 0) <= 0 then 'quantity not positive'
                 when try_cast(r.refund_amount as decimal(12, 2)) is null then 'refund not a number' end as reason_quarantined
from bronze.wms_returns r left join silver.order_lines l using (line_id)
where r.return_id is null or r.return_id = '' or l.line_id is null
   or coalesce(try_cast(r.qty as integer), 0) <= 0 or try_cast(r.refund_amount as decimal(12, 2)) is null;

create or replace table silver.returns as
select return_id, line_id, order_id, return_date::date as return_date, qty::integer as qty,
       refund_amount::decimal(12, 2) as refund_amount, reason, _source_file, _loaded_at
from bronze.wms_returns
where return_id not in (select return_id from silver.quarantine where return_id is not null)
qualify row_number() over (partition by return_id order by _loaded_at desc) = 1;
