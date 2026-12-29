-- Raw layer: every file loaded unchanged, all columns as text. {data} is replaced by build.py.
create schema raw;
create table raw.fact_return_request as select * from read_csv('{data}/fact_return_request.csv', header = true, all_varchar = true);
create table raw.fact_agent_run      as select * from read_csv('{data}/fact_agent_run.csv',      header = true, all_varchar = true);
create table raw.fact_agent_step     as select * from read_csv('{data}/fact_agent_step.csv',     header = true, all_varchar = true);
create table raw.fact_refund_attempt as select * from read_csv('{data}/fact_refund_attempt.csv', header = true, all_varchar = true);
create table raw.test_case           as select * from read_csv('{data}/test_case.csv',           header = true, all_varchar = true);
create table raw.test_result         as select * from read_csv('{data}/test_result.csv',         header = true, all_varchar = true);
create table raw.dim_policy          as select * from read_csv('{data}/dim_policy.csv',          header = true, all_varchar = true);
create table raw.fact_return         as select * from read_csv('{data}/fact_return.csv',         header = true, all_varchar = true);
create table raw.fact_order_line     as select * from read_csv('{data}/fact_order_line.csv',     header = true, all_varchar = true);
create table raw.dim_product         as select * from read_csv('{data}/dim_product.csv',         header = true, all_varchar = true);
create table raw.dim_store           as select * from read_csv('{data}/dim_store.csv',           header = true, all_varchar = true);
create table raw.dim_customer        as select * from read_csv('{data}/dim_customer.csv',        header = true, all_varchar = true);

-- Daily order files land here, one at a time (build.py). The load log is how we know what was already loaded.
create table raw.orders (line_id varchar primary key, order_id varchar, order_date varchar, channel varchar, sku varchar, qty varchar, net_sales varchar, source_file varchar, loaded_on date);
create table raw.load_log (source_file varchar primary key, arrived timestamp, file_rows int, rows_added int);
