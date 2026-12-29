-- The only data the assistant may read. build.py copies these four tables into a separate database file,
-- which the assistant opens read-only. In Snowflake this would be one role with four views.
create schema assistant;

create table assistant.order_view as    -- no customer ID, no region, no contact details
select line_id, order_id, order_date, category, net_sales as amount_paid, qty, date '1900-01-01' as loaded_on
from clean.order_line where channel <> 'Store' and order_date < date '2026-07-01'
union all                               -- from July, orders come from the daily files, so late files are really late
select o.line_id, o.order_id, o.order_date::date, p.category, o.net_sales::decimal(12,2), o.qty::int, o.loaded_on
from raw.orders o join raw.dim_product p using (sku);

create table assistant.refund_history as
select line_id, min(return_date) as refunded_on from clean.returned_line where channel <> 'Store' group by line_id;

create table assistant.policy_lookup as select * from clean.policy;

create table assistant.clean_message as -- what the customer wrote. The sim_ columns stand in for a real model's reading.
select request_id, line_id, request_date, message, amount, reason as sim_reason, worn as sim_worn, clarity as sim_clarity, sim_draw
from clean.request where version is not null;
