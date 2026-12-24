-- TESTS: the same data quality rules the preview shows, written as SQL. Each query returns failing rows.
-- build.py runs every query and prints the count. Expected: DQ-06 = 9, DQ-07 = 2 (planted teaching issues); the rest 0.

-- name: DQ-02 line_id is unique
select line_id from marts.fact_order_line group by line_id having count(*) > 1;

-- name: DQ-04 every sku exists in dim_product
select l.line_id from marts.fact_order_line l left join staging.stg_products p using (sku) where p.sku is null;

-- name: DQ-05 every return matches an order line
select r.return_id from marts.fact_return r left join marts.fact_order_line l using (line_id) where l.line_id is null;

-- name: DQ-06 refund is not more than the line paid
select r.return_id from marts.fact_return r join marts.fact_order_line l using (line_id)
where r.refund_amount > l.net_sales * r.qty / l.qty + 0.01;

-- name: DQ-07 unit cost below list price
select sku from staging.stg_products where unit_cost >= list_price;

-- name: DQ-09 net sales not negative
select line_id from marts.fact_order_line where net_sales < 0;
