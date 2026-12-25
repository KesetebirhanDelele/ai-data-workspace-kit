-- GOLD: what dashboards, finance and store managers read. Grain stated on each table.
-- Gold reads silver only, never bronze (checked by build.py).
create schema if not exists gold;

-- Grain: one row per order line. region = the store's CURRENT region for store sales (as is), customer home region online.
create or replace table gold.fact_order_line as select * from silver.order_lines;

-- Grain: one row per returned line. Both date bases: sale_month (cohort) and return_month (finance).
-- Returned cost goes back into stock except for defective items.
create or replace table gold.fact_return as
select r.return_id, r.line_id, r.order_id, r.return_date, strftime(r.return_date, '%Y-%m') as return_month,
       l.month as sale_month, l.channel, l.region, l.category, l.segment, r.qty, r.refund_amount,
       case when r.reason = 'Defective' then 0 else round(p.unit_cost * r.qty, 2) end::decimal(12, 2) as cogs_returned, r.reason
from silver.returns r
join silver.order_lines l using (line_id)
join silver.products p on p.sku = l.sku;

create or replace table gold.dim_product as select * from silver.products;
create or replace table gold.dim_store as select * from silver.stores;
create or replace table gold.dim_customer as select * from silver.customers;
-- Type 2 history: one row per store version. Facts join on store_id and order_date between valid_from and valid_to.
create or replace table gold.dim_store_history as select * from silver.store_history;

-- Grain: month x channel x category x region. Pre-aggregated for the trading dashboard and the month-end pack (M6).
-- Refunds on the FINANCE basis (return month), so net revenue ties to the ledger.
-- {refund_month_col} is return_month; change PR-47 (rejected) set it to sale_month.
create or replace table gold.monthly_sales as
with sales as (
  select month, channel, category, region, sum(gross_sales) as gross_sales, sum(discount) as discounts,
         sum(net_sales) as net_sales, sum(cogs) as cogs, sum(qty) as units
  from gold.fact_order_line group by all
), refunds as (
  select {refund_month_col} as month, channel, category, region, sum(refund_amount) as refunds_processed, sum(cogs_returned) as cogs_returned
  from gold.fact_return group by all
)
select coalesce(s.month, r.month) as month, coalesce(s.channel, r.channel) as channel,
       coalesce(s.category, r.category) as category, coalesce(s.region, r.region) as region,
       coalesce(gross_sales, 0) as gross_sales, coalesce(discounts, 0) as discounts, coalesce(net_sales, 0) as net_sales,
       coalesce(refunds_processed, 0) as refunds_processed, coalesce(net_sales, 0) - coalesce(refunds_processed, 0) as net_revenue,
       coalesce(cogs, 0) - coalesce(cogs_returned, 0) as cogs_net, coalesce(units, 0) as units
from sales s full outer join refunds r using (month, channel, category, region);
