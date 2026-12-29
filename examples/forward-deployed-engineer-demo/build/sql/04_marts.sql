-- Marts: what the figures are computed from. Assistant decisions come from this build's own replay, not from the history.
create schema mart;

-- Grain: one row per return request. The agreed answer is worked out again from the order, the policy on the purchase date and the limit.
create table mart.request as
select r.*, d.decision as assistant_decision, d.suggestion, d.reason as why_person, p.policy_version,
       case when r.line_id is null then 'person'
            when h.refunded_on <= r.request_date then 'reject'
            when r.worn = 'Yes' then 'person'
            when r.request_date - r.order_date > case when r.reason = 'Defective' then p.defective_window_days else p.window_days end then 'reject'
            when r.amount > {limit} then 'person'
            else 'approve' end as agreed_answer
from clean.request r
left join out_decision d using (request_id)
left join clean.policy p on r.order_date >= p.valid_from and r.order_date < p.valid_to
left join assistant.refund_history h on h.line_id = r.line_id;

-- Both views of the return window, clearly named. Decisions use "as was": the policy on the purchase date.
create table mart.request_window as
select r.request_id, r.month, r.request_date - r.order_date as days,
       case when r.reason = 'Defective' then w.defective_window_days else w.window_days end as window_as_was,
       case when r.reason = 'Defective' then n.defective_window_days else n.window_days end as window_as_is
from clean.request r
join clean.policy w on r.order_date >= w.valid_from and r.order_date < w.valid_to
cross join (select * from clean.policy where is_current) n;

-- Grain: one row per returned line, with what should have been refunded. Store returns are outside this project.
create table mart.refund as
select x.return_id, x.return_month, x.refund_amount, q.request_id,
       case when q.request_id is null then x.refund_amount
            when q.agreed_answer = 'reject' or q.worn = 'Yes' then 0
            -- Whole cents, half a cent rounds up. Plain round() on a decimal number gets 12 refunds wrong by a cent.
            else floor((l.net_sales * 100 * x.qty * 2 + l.qty) / (2 * l.qty)) / 100 end as correct_refund
from clean.returned_line x join clean.order_line l using (line_id) left join mart.request q using (request_id);
