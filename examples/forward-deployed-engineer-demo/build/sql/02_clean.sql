-- Clean layer: right types, empty text as null, contact details removed from messages.
create schema clean;

create table clean.policy as            -- one row per policy version
select policy_version, valid_from::date as valid_from, valid_to::date as valid_to,
       window_days::int as window_days, defective_window_days::int as defective_window_days, valid_to = '9999-12-31' as is_current
from raw.dim_policy;

create table clean.request as           -- one row per return request
select request_id, request_date::date as request_date, month, completed_month, channel, category,
       nullif(line_id, '') as line_id, nullif(return_id, '') as return_id, nullif(order_date, '')::date as order_date,
       regexp_replace(regexp_replace(message, '[^ ]+@[^ ]+', '[email removed]', 'g'), '[0-9]{3}[- .][0-9]{3,4}([- .][0-9]{4})?', '[phone number removed]', 'g') as message,
       reason, amount::decimal(12,2) as amount, worn, duplicate, order_found, clarity::double as clarity, sim_draw::int as sim_draw,
       stage, live, nullif(version, '') as version, nullif(assistant_decision, '') as recorded_decision,
       nullif(suggestion, '') as recorded_suggestion, nullif(escalation_reason, '') as recorded_reason,
       decided_by, final_decision, agreed_answer as recorded_agreed_answer, staff_minutes::double as staff_minutes
from raw.fact_return_request;

create table clean.agent_run as         -- one row per attempt
select run_id, request_id, month, run_date::date as run_date, live, version, status, seconds::double as seconds, cost_cents::decimal(12,2) as cost_cents
from raw.fact_agent_run;

create table clean.agent_step as        -- one row per step
select run_id, step_no::int as step_no, month, step_date::date as step_date, tool, kind, system, status, nullif(error_type, '') as error_type, nullif(result, '') as result
from raw.fact_agent_step;

create table clean.returned_line as     -- one row per item sent back
select return_id, line_id, return_date::date as return_date, return_month, channel, qty::int as qty,
       refund_amount::decimal(12,2) as refund_amount, nullif(request_id, '') as request_id
from raw.fact_return;

create table clean.order_line as        -- one row per order line: history, all channels
select line_id, order_id, order_date::date as order_date, month, channel, category, qty::int as qty, net_sales::decimal(12,2) as net_sales
from raw.fact_order_line;

create table clean.test_case as         -- one row per test case
select case_id, test_set, case_type, order_found, nullif(order_date, '')::date as order_date, request_date::date as request_date,
       reason, worn, duplicate, amount::decimal(12,2) as amount, clarity::double as clarity, sim_draw::int as sim_draw, agreed_answer
from raw.test_case;
