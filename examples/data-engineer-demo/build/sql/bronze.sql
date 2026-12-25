-- BRONZE: data exactly as received, never changed, with where it came from and when it was loaded.
-- {data} is replaced by build.py with the folder that holds the exported CSV files.
-- Order lines and reference tables are small and arrive whole each night (full load).
-- Returns arrive as files and are loaded incrementally by build.py into bronze.wms_returns.
create schema if not exists bronze;

create or replace table bronze.order_lines as
select *, 'fact_order_line.csv' as _source_file, now() as _loaded_at
from read_csv('{data}/fact_order_line.csv', header = true, all_varchar = true);

create or replace table bronze.products as
select *, 'dim_product.csv' as _source_file, now() as _loaded_at from read_csv('{data}/dim_product.csv', header = true, all_varchar = true);

create or replace table bronze.stores as
select *, 'dim_store.csv' as _source_file, now() as _loaded_at from read_csv('{data}/dim_store.csv', header = true, all_varchar = true);

create or replace table bronze.store_history as
select *, 'dim_store_history.csv' as _source_file, now() as _loaded_at from read_csv('{data}/dim_store_history.csv', header = true, all_varchar = true);

create or replace table bronze.customers as
select *, 'dim_customer.csv' as _source_file, now() as _loaded_at from read_csv('{data}/dim_customer.csv', header = true, all_varchar = true);

-- Incremental target and its load log (the watermark).
create or replace table bronze.wms_returns (
  return_id varchar, line_id varchar, order_id varchar, return_date varchar, qty varchar,
  refund_amount varchar, reason varchar, _source_file varchar, _loaded_at timestamp
);
create or replace table bronze._load_log (
  file varchar primary key, arrived timestamp, run_date date, status varchar, rows_in_file integer, message varchar
);
