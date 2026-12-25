# Practice data specification

The same fictional business as `preview-template/` (Brightline Outfitters, October 2024 to September 2026, seed 20260930),
with one addition for the platform role: **returns arrive as files from the warehouse system**, and the problems a platform
engineer meets are planted in those files. Generator: `preview/js/kit/generator.js`. Export: `node tools/export-kit.js
examples/data-engineer-demo/preview`.

## Tables

| File | Rows | Grain |
|---|---|---|
| `fact_order_line.csv` | 102,204 | order line (web, app and store) |
| `fact_return.csv` | 8,577 | returned line: **the answer**, what silver must end up with after the files are loaded |
| `dim_product.csv` | 240 | product |
| `dim_store.csv` | 6 | store, current region |
| `dim_store_history.csv` | 7 | store version (type 2): Boise has two rows |
| `dim_customer.csv` | 14,000 | customer, by ID only |
| `incoming/returns_*.csv` | 8,602 in 8 files | the raw returns feed, in the order the build must load it |
| `incoming/_manifest.csv` | 8 | file name and arrival time |
| `ops_*.csv` | small | pipeline runs, stages, lineage and test results shown in the preview |

## Columns

Returns files: `return_id, line_id, order_id, return_date, qty, refund_amount, reason`. August's file says `refund_amt`
instead of `refund_amount` (planted). The other tables are described in the preview's **Data explorer** and **Semantic
model** pages.

## How the data behaves

- Returns arrive up to 90 days after the sale, so every month's file holds returns of sales from several earlier months.
- The first file (`returns_initial.csv`, 6,503 rows) is the history up to March 2026. From April one file arrives each month
  at 23:00 on the last day.
- Refunds are booked by **return month**. The return rate is measured by **sale month**. The two bases give different totals
  for the same month, on purpose.

## Planted issues

The same data quality warnings as the analytics engineer demo: DQ-06 (9 refunds above the line paid), DQ-07 (2 products
costing more than their price), DQ-08 (10,656 store sales without a customer, information only).

## Capability module problems

| Module | Planted problem | Where | How the build must handle it |
|---|---|---|---|
| M7 | June's file is short: the extract stopped on 13 June. 156 rows, expected 205 to 479. | `returns_2026-06.csv` | Volume monitor warns; the re-send is loaded when it arrives |
| M4, M3 | June's re-send arrives on 3 July at 08:15: 236 rows, **25 of them already sent** in the short file | `returns_2026-06_late.csv` | Load log loads it once; silver removes the 25 duplicates on `return_id` |
| M8 | August's file renames `refund_amount` to `refund_amt` | `returns_2026-08.csv` | Contract stops the file on 31 August; it loads after the rename is approved on 1 September (change PR-48) |
| M4 | Late returns of older sales | every monthly file | A load filtered on "sale month at or after the latest loaded" would miss **775 rows, $112,443.33**. The load log, not a sale month, is the watermark. |
| M5 | Store S04 (Boise) moved from West to Mountain on 1 January 2026 | `dim_store_history.csv` | As-was and as-is reports differ: Mountain store sales for October 2024 to September 2025 are $1.37M as was, $1.63M as is |
| M1 | `region` on an order line is the store's region for store sales but the customer's home region for online sales | `fact_order_line.csv` | A policy on region alone shows the Mountain manager $1,097,067 of online sales; the policy must filter on the store |
| M2 | Change PR-47 subtracts refunds by sale month instead of return month | preview Releases page, `build.py --change PR-47` | The answer-key check fails and promotion is refused |
| M6 | Two slow queries: a function on the date column, and a trend chart read from the line table | preview Query tuning page | Partitioned copy and monthly table: same results, far fewer rows read |

## Realism ranges

Gross margin 43.9% (apparel range 35% to 60%). Return rate 9.3% on mature months (online apparel 5% to 20%). Expected
volume per monthly file: 0.6 to 1.4 times the average of the previous three months.

## Answer key figures

20 figures, written to `expected-totals.json`: the 13 of the analytics engineer demo plus 7 module figures (refunds
processed for September, June and August; Mountain store sales as was and as is; what the Mountain store manager sees;
refunds a naive incremental load would miss).

## Result of the export

All 14 integrity checks pass (C01 to C14). C11 finds 1 short file, 25 re-sent rows and 1 renamed column. C12 finds 775 rows
and $112,443.33 missed by a naive load. C14 finds the $1,097,067 access leak.
