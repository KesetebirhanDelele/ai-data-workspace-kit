# Practice data specification

**Seed:** 20260930 (the same as the retail example)
**As-of date:** 2026-09-30
**Date range:** October 2024 to September 2026 (24 months)
**Company scale this data represents:** Brightline Outfitters, about $7M of net sales a year, online and in six stores. About 370 online return requests a month.

All data is made up. The assistant is simulated by ordinary code, so no AI model is called.

Sales, products, stores, customers and returns come from the retail example's own code, copied without change. Only online returns (web and app) are in this project.

## Settings agreed for this example

Each is an assumption. They sit together at the top of `preview/js/kit/kit.js`.

| Setting | Value |
|---|---|
| Refund the assistant may pay without a person | Up to $100 |
| Pass mark: decision accuracy | At least 85% |
| Pass mark: wrong approvals | At most 3% |
| Pass mark: wrong rejections | At most 3% |
| Staff cost | $0.55 a minute |
| Model price | $4 per million tokens read, $20 per million written |
| Silent testing, pilot, full use | From 1 April, 1 June and 1 August 2026 |

**Returns policy versions.** The one on the purchase date decides.

| Version | Bought from | Days to return | Days if defective |
|---|---|---|---|
| P1 | Before November 2025 | 45 | 90 |
| P2 | 1 November 2025 | 60 | 90 |
| P3 | 1 June 2026 | 30 | 90 |

**Agreed answers.** Already refunded or outside the window: reject. Order not found, signs of use, or over $100: pass to a person. Everything else: approve.

## Tables

| Table | Grain (one row per...) | Key | Approx. rows | Notes |
|---|---|---|---|---|
| `fact_return_request` | return request | `request_id` | 8,300 | New |
| `fact_agent_run` | attempt by the assistant | `run_id` | 1,500 | New. A retry is a second run. |
| `fact_agent_step` | step in a run | `run_id`, `step_no` | 9,000 | New |
| `fact_refund_attempt` | payment call | `attempt_id` | 170 | New |
| `test_case` | test case | `case_id` | 240 | New. Set A has 200 cases, set B has 40. |
| `test_result` | version and test case | `version`, `case_id` | 1,440 | New. Six versions. |
| `dim_policy` | policy version | `policy_version` | 3 | New |
| `fact_return` | returned line | `return_id` | 8,600 | Retail example, plus `request_id` and `correct_refund` |
| `fact_order_line` | order line | `line_id` | 102,000 | Retail example |
| `dim_product`, `dim_store`, `dim_customer` | product, store, customer | `sku`, `store_id`, `customer_id` | 240, 6, 14,000 | Retail example |

Files as they arrive: 93 daily order files, July to September 2026, in `data/incoming/`.

## Columns

Every column is described in the console: open **Data explorer** and choose a table. Two need care:

- `month` is the month of the request, run or sale. `completed_month` and `return_month` are used where the metric dictionary says so.
- `sim_draw` exists only for the simulation. It decides whether a version misreads a case. A real system has no such column.

## How the data behaves

- **Seasonality:** sales peak in November and December. Return requests stay high into the new year.
- **Growth:** about 9% a year in orders.
- **Mix:** about three-quarters of requests come from the web, the rest from the app.
- **Timing and lags:** items come back up to 90 days after the sale. The latest months will still gain returns.
- **Distributions:** staff take about 12 minutes on a request before launch. Review of a case prepared by the assistant takes about 7 minutes. Most assistant runs finish in about 10 seconds.

## Planted issues

| Issue | Where | Expected count | What the student should learn |
|---|---|---|---|
| Worn items paid without a person | `fact_return_request`, rule DQ-07 | 6 | The assistant can be sure and wrong. Read real cases. |
| Shipping refunded with the item | `fact_return`, rule DQ-06 | 9 | Not every overpaid refund is the AI's fault. |
| Phone number typed in a message | `fact_return_request`, rule DQ-09 | 4 | Remove contact details before the assistant reads the text. |
| Version v1.5 looks accurate but pays too much | `test_result` | 21 wrong approvals | Read every pass mark, not only accuracy. |

## Capability module problems

| Module | Planted problem | Exact size | Check |
|---|---|---|---|
| M1 Access | None. Access tests show what is refused. | 7 tests | Access page |
| M2 Releases | One version refused by its checks | v1.5 | C06 |
| M4 Late files | Order files for 4 to 10 August arrive together on 13 August | 7 files, 24 requests affected | C09 |
| M4 Late files | A loader that keeps only newer dates would skip rows | 627 order lines | C10 |
| M4 Repeated file | The file for 19 August is sent twice | 91 repeated rows | C11 |
| M5 Policy history | Version v1.2 used today's policy | 8 fair requests refused in June | C07, C08 |
| M7 Monitoring | Refund history stops replying, 14 to 16 September | 8 requests passed on | C13 |
| M8 Changed column | `order_date` becomes `ordered_at` in the file for 8 September | 1 file | C11 |

## Realism ranges

These are judgement, not published figures. Confirm with your manager.

| Metric | Expected range | Source of the range |
|---|---|---|
| Resolved without a person | 20% to 60% | Judgement. Low, because many items cost more than $100. |
| Staff minutes per request before launch | 8 to 16 | Judgement |
| Override rate | 3% to 30% | Judgement |
| Running cost per request | $0.01 to $0.20 | Assumed model price and message length |
| Overpaid refunds | Under 3% of refunds | Judgement |

The first range was set at 30% to 70%. The result was just under 30%. A $100 limit against these prices explains it, so the range was changed, not the data.

## Answer key figures

17 figures, written to `expected-totals.json`. They cover all 13 metrics, plus net sales and refunds.

## Result of the export

Run on 2026-12-29 with `node tools/export-kit.js examples/forward-deployed-engineer-demo/preview`:

- 19 of 19 integrity checks pass.
- 7 data quality rules pass, 2 give the planned warnings, 2 are for information. None fail.
- Every exported file matches the generator.
- All 17 answer-key figures were worked out again in DuckDB from the exported files. All match.
- Sales, products, stores, customers and returns are identical to the retail example.
