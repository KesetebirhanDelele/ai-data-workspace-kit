# Metric dictionary with traps

The measures for the returns assistant. Each ID is used unchanged in the data generator, the preview, the reference build and the answer key.

Three groups must not be mixed:

- **Live measures** come from real requests during the pilot and full use.
- **Test measures** come from a fixed set of past cases with agreed answers.
- **Estimates** rest on an assumption, which must be shown.

## Summary

| Id | Metric | Group | Owner | Basis | Has a trap |
|---|---|---|---|---|---|
| `return_requests` | Return requests | Live | Customer service | Month of request | Yes |
| `auto_resolution_rate` | Share resolved without a person | Live | Customer service | Month of request | Yes |
| `decision_accuracy` | Decision accuracy | Test | Customer service and finance, jointly | Version and test set | Yes |
| `wrong_approval_rate` | Wrong approval rate | Test | Finance | Version and test set | Yes |
| `wrong_rejection_rate` | Wrong rejection rate | Test | Customer service | Version and test set | Yes |
| `escalation_rate` | Escalation rate | Live | Customer service | Month of request | Yes |
| `override_rate` | Override rate | Live | Customer service | Month reviewed | Yes |
| `refund_overpaid` | Refunds overpaid | Live | Finance | Month refund processed | Yes |
| `handling_minutes` | Staff minutes per request | Live | Customer service | Month completed | Yes |
| `cost_per_request` | Running cost per request | Live | Tallgrove deployment team | Month of request | Yes |
| `p95_latency` | Response time, 95th percentile | Live | Tallgrove deployment team | Month of run | Yes |
| `tool_failure_rate` | System lookup failure rate | Live | Brightline Data & Analytics, with Tallgrove | Month of call | Yes |
| `net_benefit` | Net benefit | Estimate | Brightline sponsor and finance | Months in full use | Yes |

## Return requests (`return_requests`)

- **Definition:** Requests from customers to send an item back. Each request is counted once.
- **Formula:** COUNT(DISTINCT request_id)
- **Basis:** Month the request was made. All channels in scope, whether or not the assistant handled it.
- **Grain it is valid at:** Can be added across months, channels and categories.
- **Owner:** Customer service
- **Last 12 months:** 4,451 requests, October 2025 to September 2026. September 2026: 273.
- **Trap:** Counting runs instead of requests. A retry is a second run, so the workload looks larger than it is.
- **How to check it:** Requests handled by the assistant plus requests handled only by staff must equal the total.

## Share resolved without a person (`auto_resolution_rate`)

- **Definition:** Of the live requests given to the assistant, the share it decided with no person involved.
- **Formula:** requests decided with no person ÷ live requests given to the assistant
- **Basis:** Month of the request. Pilot and full use only. Silent testing is left out, because nobody acted on those answers.
- **Grain it is valid at:** Any period or group, but recalculate it each time. Do not average monthly rates.
- **Owner:** Customer service
- **Last 12 months:** 29.4% (June to September 2026; there were no live requests before that)
- **Trap:** It says nothing about being right. An assistant that approves everything scores 100%. Always show it beside the wrong approval and wrong rejection rates.
- **How to check it:** This rate plus the escalation rate must equal 100%.

## Decision accuracy (`decision_accuracy`)

- **Definition:** Of the test cases, the share where the assistant's decision matched the agreed answer. The answer can be approve, reject or pass to a person.
- **Formula:** matching decisions ÷ all test cases
- **Basis:** One assistant version on one fixed set of test cases. It does not depend on a month.
- **Grain it is valid at:** One version and one test set. Scores from different test sets cannot be compared.
- **Owner:** Customer service and finance, jointly
- **Current version:** 90.0%, v1.4 on all 240 test cases. Pass mark: at least 85%.
- **Trap:** A high score can hide a serious weakness if the test set is mostly easy cases. Read it by type of case too.
- **How to check it:** Matches plus mismatches must equal the number of test cases.

## Wrong approval rate (`wrong_approval_rate`)

- **Definition:** Of the test cases that should **not** have been approved, the share the assistant approved.
- **Formula:** approved when it should not have been ÷ test cases whose agreed answer is reject or pass to a person
- **Basis:** One version on one fixed test set.
- **Grain it is valid at:** One version and one test set.
- **Owner:** Finance
- **Current version:** 0.9%, v1.4: 1 of 110 cases. Pass mark: at most 3%.
- **Trap:** Dividing by all test cases makes the rate look much smaller. Also, a rate of zero on a small set does not prove it never happens.
- **How to check it:** Every wrong approval must be listed by case ID and read by a person.

## Wrong rejection rate (`wrong_rejection_rate`)

- **Definition:** Of the test cases that **should** have been approved, the share the assistant rejected.
- **Formula:** rejected when it should have been approved ÷ test cases whose agreed answer is approve
- **Basis:** One version on one fixed test set. A case passed to a person is not a wrong rejection.
- **Grain it is valid at:** One version and one test set.
- **Owner:** Customer service
- **Current version:** 0.8%, v1.4: 1 of 130 cases. Pass mark: at most 3%.
- **Trap:** It is easy to miss. Finance notices money going out, but nobody may report a fair request that was refused.
- **How to check it:** Every wrong rejection must be listed by case ID and read by a person.

## Escalation rate (`escalation_rate`)

- **Definition:** Of the live requests given to the assistant, the share passed to a person. This includes cases passed on because something failed.
- **Formula:** requests passed to a person ÷ live requests given to the assistant
- **Basis:** Month of the request. Pilot and full use only.
- **Grain it is valid at:** Any period or group, recalculated each time.
- **Owner:** Customer service
- **Last 12 months:** 70.6% (June to September 2026; there were no live requests before that)
- **Trap:** Lower is not always better. A fall may mean the assistant has become overconfident. Split it by reason: over the limit, unclear, or a system failure.
- **How to check it:** This rate plus the share resolved without a person must equal 100%.

## Override rate (`override_rate`)

- **Definition:** Of the cases a person reviewed where the assistant had made a suggestion, the share where the person decided differently.
- **Formula:** reviewed cases with a different decision ÷ reviewed cases with a suggestion
- **Basis:** Month of the review.
- **Grain it is valid at:** Any period, recalculated each time.
- **Owner:** Customer service
- **Last 12 months:** 5.2% (June to September 2026; there were no live requests before that)
- **Trap:** It is not the assistant's overall error rate. People review the harder cases. A rate near zero may also mean staff are approving without reading.
- **How to check it:** Compare with a sample checked by a second person.

## Refunds overpaid (`refund_overpaid`)

- **Definition:** Refund dollars paid above the correct amount. The correct amount comes from the order and the policy; it is zero if no refund was due.
- **Formula:** SUM(MAX(refund paid − correct refund, 0))
- **Basis:** Month the refund was **processed**, which is how finance books it.
- **Grain it is valid at:** Can be added across months and categories.
- **Owner:** Finance
- **Last 12 months:** $803, October 2025 to September 2026. Includes refunds decided by staff.
- **Trap:** Taking underpaid refunds away from overpaid ones. Two mistakes then look like none. Refunds that include shipping also look overpaid unless shipping is kept separate.
- **How to check it:** The total refunds used must match refunds processed in the finance report.

## Staff minutes per request (`handling_minutes`)

- **Definition:** Average staff working time spent on each completed request.
- **Formula:** total staff minutes ÷ completed requests, including those that needed no staff time
- **Basis:** Month the request was completed.
- **Grain it is valid at:** Any period, recalculated from the totals.
- **Owner:** Customer service
- **Latest month:** 5.0 minutes, September 2026. A year earlier: 11.8 minutes. Do not use a 12-month average: it mixes before and after launch.
- **Trap:** Three common mistakes: averaging only the cases staff touched; confusing working time with waiting time; comparing a quiet month with a peak month.
- **How to check it:** Total minutes should be believable for the size of the team.

## Running cost per request (`cost_per_request`)

- **Definition:** What it costs to run the assistant for each request it handled: model use and paid system calls, including retries.
- **Formula:** total running cost ÷ distinct requests given to the assistant
- **Basis:** Month of the request. Silent testing is reported separately.
- **Grain it is valid at:** Any period, recalculated from the totals.
- **Owner:** Tallgrove deployment team
- **Last 12 months:** $0.04 (June to September 2026; there were no live requests before that)
- **Trap:** Dividing by runs hides the cost of retries. This figure also leaves out staff time, set-up work and the subscription.
- **How to check it:** Total cost should match the supplier's bill for the same dates.

## Response time, 95th percentile (`p95_latency`)

- **Definition:** The time within which 95% of the assistant's runs finish. The slowest 5% take longer.
- **Formula:** 95th percentile of run duration in seconds
- **Basis:** Month the run started. Measures the assistant only, not the wait for a person.
- **Grain it is valid at:** Must be recalculated from the individual runs. Percentiles cannot be added or averaged.
- **Owner:** Tallgrove deployment team
- **Last 12 months:** 18.7 seconds, April to September 2026, including silent testing
- **Trap:** Quoting the average instead, which hides slow cases. Waiting for a person can take far longer and is not included.
- **How to check it:** It must be at least as high as the median (the middle value).

## System lookup failure rate (`tool_failure_rate`)

- **Definition:** Of the assistant's calls to other systems, the share that ended in an error.
- **Formula:** calls with an error ÷ all calls, counting each retry as a call
- **Basis:** Month of the call. View it by system.
- **Grain it is valid at:** Any period or system, recalculated each time.
- **Owner:** Brightline Data & Analytics, with Tallgrove
- **Last 12 months:** 2.9% of calls, April to September 2026, including silent testing
- **Trap:** A lookup that works but returns nothing is not counted as a failure. A late file therefore shows up as "order not found", not as an error. Track empty results too.
- **How to check it:** Failures by system must add up to the total.

## Net benefit (`net_benefit`)

- **Definition:** The estimated value of staff time saved, less the assistant's running cost.
- **Formula:** (staff minutes per request before − after) × completed requests × assumed staff cost per minute − running cost
- **Basis:** Months in full use, against the position before launch.
- **Grain it is valid at:** Can be added across months if the assumptions stay the same.
- **Owner:** Brightline sponsor and finance
- **Last 12 months:** $2,315 (estimate), August and September 2026, the months in full use
- **Trap:** It is an estimate, not cash. Time saved is only money if the time is used for something else. It leaves out set-up cost, the subscription and refunds overpaid, so show those beside it.
- **How to check it:** Recalculate with a lower staff cost. If the answer changes from yes to no, say so.

## Pairs that are often confused

| Pair | Why both are right | When to use which |
|---|---|---|
| Resolved vs resolved correctly | One counts decisions; the other checks them | Use both together, always |
| Requests vs runs | A retried request has more than one run | Requests for workload and cost; runs for speed |
| Wrong approvals vs wrong rejections | One costs money; the other costs goodwill | Report both. Lowering one often raises the other. |
| Test accuracy vs override rate | One uses fixed cases; the other uses the live cases people reviewed | Test accuracy to decide on a release; override rate to spot a change |
| Refund processed month vs sale month | The money leaves in one month; the sale was in another | Processed month for finance; sale month to study products |
| Working time vs waiting time | A case can wait two days and take four minutes | Working time for savings; waiting time for customer experience |
| Return request vs return | Some approved items are never sent back | Requests for this project; returns for stock and refunds |

## Confirm with your manager

- Who agrees the correct answer for a test case when two people differ?
- What is the pass mark for each test measure, and who signs it?
- Does "resolved without a person" include a request the customer later appeals?
- Is shipping refunded with the item, and where does finance record it?
- How is staff time measured today: by system records, or by estimate?
- What staff cost per minute may be used in the net benefit?
- Should overpaid refunds be taken off the net benefit, or shown beside it as here?
