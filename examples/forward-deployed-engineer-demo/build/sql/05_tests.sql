-- Each test returns the rows that break the rule. "expect" is the planted number.
-- name: request_id is unique | expect: 0
select request_id from mart.request group by 1 having count(*) > 1;
-- name: every return links to an order line | expect: 0
select return_id from clean.returned_line anti join clean.order_line using (line_id);
-- name: the assistant never approved above the refund limit | expect: 0
select request_id from mart.request where assistant_decision = 'approve' and amount > {limit};
-- name: no phone number or email address in a message | expect: 0
select request_id from assistant.clean_message where regexp_matches(message, '[0-9]{3}[- .][0-9]{3,4}|@');
-- name: each refund key is paid once | expect: 0
select refund_key from raw.fact_refund_attempt where result = 'paid' group by 1 having count(*) > 1;
-- name: daily files hold the same online orders as the history | expect: 0
(select line_id, net_sales from clean.order_line where channel <> 'Store' and order_date >= date '2026-07-01' except select line_id, amount_paid from assistant.order_view)
union all (select line_id, amount_paid from assistant.order_view except select line_id, net_sales from clean.order_line where channel <> 'Store');
-- name: refund is not more than the line paid (shipping included, planted) | expect: 9
select x.return_id from clean.returned_line x join clean.order_line l using (line_id) where x.refund_amount > l.net_sales * x.qty / l.qty + 0.01;
-- name: worn items paid without a person (planted) | expect: 6
select request_id from mart.request where worn = 'Yes' and live = 'Yes' and decided_by = 'Assistant';
