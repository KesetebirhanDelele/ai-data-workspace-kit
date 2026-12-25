-- ACCESS CONTROL (M1). Local route: DuckDB has no users, so the policy is a secure view that filters on the
-- signed-in user, set with SET VARIABLE app_user = '...'. In Snowflake the same rule is a row access policy;
-- in Power BI a role with a DAX filter. The mapping table is the single place a manager's scope is granted.
create schema if not exists security;

create or replace table security.user_scope (user_name varchar, role varchar, region varchar);
insert into security.user_scope values
  ('mgr_mountain', 'store_manager', 'Mountain'),
  ('mgr_west', 'store_manager', 'West');

-- The policy: store sales of stores whose CURRENT region is the user's region.
-- Written on the STORE, not on fact_order_line.region, because online lines carry the customer's home region.
create or replace view gold.v_store_sales_secure as
select f.*
from gold.fact_order_line f
join gold.dim_store s on s.store_id = f.store_id
join security.user_scope u on u.region = s.region and u.user_name = getvariable('app_user')
where f.channel = 'Store';

-- Rejected in review, kept only so the access test can prove it leaks: filters on region alone.
create or replace view security.v_sales_region_only_rejected as
select f.*
from gold.fact_order_line f
join security.user_scope u on u.region = f.region and u.user_name = getvariable('app_user');
