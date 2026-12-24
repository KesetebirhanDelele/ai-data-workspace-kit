-- RAW layer: load the practice CSV files exactly as exported. Never report from these tables.
-- {data} is replaced by build.py with the folder that holds the CSV files.
create schema if not exists raw;

create or replace table raw.fact_order_line as
select * from read_csv('{data}/fact_order_line.csv', header = true,
  types = {'month': 'VARCHAR', 'order_date': 'DATE', 'store_id': 'VARCHAR', 'customer_id': 'VARCHAR'});

create or replace table raw.fact_return as
select * from read_csv('{data}/fact_return.csv', header = true,
  types = {'month': 'VARCHAR', 'return_month': 'VARCHAR', 'return_date': 'DATE'});

create or replace table raw.dim_product as select * from read_csv('{data}/dim_product.csv', header = true, types = {'launched_month': 'VARCHAR'});
create or replace table raw.dim_store as select * from read_csv('{data}/dim_store.csv', header = true, types = {'opened_month': 'VARCHAR'});
create or replace table raw.dim_customer as select * from read_csv('{data}/dim_customer.csv', header = true, types = {'first_order_month': 'VARCHAR'});
