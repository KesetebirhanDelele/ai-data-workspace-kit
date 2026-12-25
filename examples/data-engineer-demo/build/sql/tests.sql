-- DATA QUALITY TESTS on gold. Each query returns failing rows; build.py compares the count with "expect".
-- Planted teaching issues: DQ-06 = 9 rows, DQ-07 = 2 rows. Everything else must be 0.

-- name: DQ-02 line_id is unique | expect: 0
select line_id from gold.fact_order_line group by line_id having count(*) > 1;

-- name: DQ-04 every sku exists in dim_product | expect: 0
select l.line_id from gold.fact_order_line l left join gold.dim_product p using (sku) where p.sku is null;

-- name: DQ-05 every return matches an order line | expect: 0
select r.return_id from silver.returns r left join gold.fact_order_line l using (line_id) where l.line_id is null;

-- name: DQ-06 refund is not more than the line paid | expect: 9
select r.return_id from gold.fact_return r join gold.fact_order_line l using (line_id)
where r.refund_amount > l.net_sales * r.qty / l.qty + 0.01;

-- name: DQ-07 unit cost below list price | expect: 2
select sku from gold.dim_product where unit_cost >= list_price;

-- name: DQ-09 net sales not negative | expect: 0
select line_id from gold.fact_order_line where net_sales < 0;

-- name: M3 return_id unique in silver | expect: 0
select return_id from silver.returns group by return_id having count(*) > 1;

-- name: M3 nothing quarantined | expect: 0
select * from silver.quarantine;

-- name: M5 one current version per store | expect: 0
select store_id from gold.dim_store_history group by store_id having count(*) filter (where is_current) <> 1;

-- name: M5 no overlapping store versions | expect: 0
select a.store_sk from gold.dim_store_history a join gold.dim_store_history b
  on a.store_id = b.store_id and a.store_sk < b.store_sk and a.valid_from <= b.valid_to and b.valid_from <= a.valid_to;
