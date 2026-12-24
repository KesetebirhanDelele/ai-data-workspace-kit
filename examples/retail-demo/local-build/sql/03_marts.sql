-- MARTS layer: the tables dashboards and finance read. Grain is stated on each.
create schema if not exists marts;

-- Grain: one row per order line.
create or replace table marts.fact_order_line as
select * from staging.stg_order_lines;

-- Grain: one row per returned line. Keeps BOTH date bases: sale_month (cohort) and return_month (finance).
create or replace table marts.fact_return as
select * from staging.stg_returns;

-- Grain: one row per month x channel x category. The month-end pack reads this.
-- Refunds and returned cost are on the FINANCE basis (return month), so net revenue ties to the ledger.
create or replace table marts.monthly_sales as
with sales as (
  select order_month as month, channel, category,
         sum(gross_sales) as gross_sales, sum(discount) as discounts, sum(net_sales) as net_sales,
         sum(cogs) as cogs, sum(qty) as units, count(distinct order_id) as orders
  from marts.fact_order_line group by all
), refunds as (
  select return_month as month, channel, category,
         sum(refund_amount) as refunds_processed, sum(cogs_returned) as cogs_returned
  from marts.fact_return group by all
)
select coalesce(s.month, r.month) as month, coalesce(s.channel, r.channel) as channel, coalesce(s.category, r.category) as category,
       coalesce(gross_sales, 0) as gross_sales, coalesce(discounts, 0) as discounts, coalesce(net_sales, 0) as net_sales,
       coalesce(refunds_processed, 0) as refunds_processed,
       coalesce(net_sales, 0) - coalesce(refunds_processed, 0) as net_revenue,
       coalesce(cogs, 0) - coalesce(cogs_returned, 0) as cogs_net,
       coalesce(units, 0) as units, coalesce(orders, 0) as orders_in_cell  -- orders do NOT add across cells: one order can span categories
from sales s full outer join refunds r using (month, channel, category);
