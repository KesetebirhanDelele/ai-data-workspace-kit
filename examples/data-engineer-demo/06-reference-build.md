# Reference build

**Route:** local (DuckDB 1.1 or later for session variables, Python 3.12 or later, Node.js 20 or later). Built and checked
on 24 December 2026 with DuckDB 2.0.1, Python 3.14 and Node.js 20. **Not run:** Snowflake, dbt, Airflow, and the workflow on GitHub itself.

## What was built

A small data platform for the returns feed and the sales warehouse: three layers, an incremental returns load with a data
contract and monitors, store history, row-level security, a month-partitioned copy for fast queries, three environments and
a promotion step that refuses a failed build. Every figure in the answer key is computed from the gold layer.

## Architecture

```
data/incoming/returns_*.csv ──(contract check, M8)──► bronze.wms_returns ──► silver.returns ──► gold.fact_return ─┐
data/*.csv (orders, products, stores, customers) ──► bronze.* ──► silver.* ──► gold.* (star, store history M5) ───┼─► gold.monthly_sales
                                    load log = watermark (M4)      dedupe + quarantine (M3)                         ├─► gold.v_store_sales_secure (M1)
                                    freshness + volume (M7)                                                         └─► <env>_parquet/ by month (M6)
build.py --env test ──► out/test/checks.json ──► promote.py ──► prod.duckdb (M2)
```

Layer promises: [build/LAYERS.md](build/LAYERS.md).

## How to run it from scratch

From the repository folder:

```
node tools/export-kit.js examples/data-engineer-demo/preview
pip install duckdb
python examples/data-engineer-demo/build/build.py --env test
python examples/data-engineer-demo/build/promote.py
```

`build.py` starts from an empty database every time. It replays the nightly runs in date order (every file arrival, plus
1 September when the August rename was approved), so the alerts appear on the dates they would have in real life.

| File | What it does |
|---|---|
| `build/build.py` | The whole build: load, layers, monitors, security, tests, tuning, proofs, answer key |
| `build/sql/bronze.sql` | Bronze tables and the load log |
| `build/sql/silver.sql` | Typing, quarantine, removing re-sent rows |
| `build/sql/gold.sql` | Star schema, store history, monthly sales table |
| `build/sql/security.sql` | Store-manager scope table, secure view, and the rejected region-only view kept for the test |
| `build/sql/tests.sql` | Data tests, each with the count it expects |
| `build/contracts/wms_returns.json` | The returns feed contract: columns, key, approved renames, volume range, freshness |
| `build/promote.py` | Test to production, only if every check passed; logs to `out/releases.json` |
| `build/ci/kit-checks.yml` | GitHub Actions workflow: copy to `.github/workflows/` to switch it on |

## Checks along the way

Data tests (`sql/tests.sql`): DQ-02, DQ-04, DQ-05, DQ-09 find 0 rows. DQ-06 finds 9 and DQ-07 finds 2, the planted counts.
Alerts raised during the replay (`out/test/alerts.md`):

| Run date | Monitor | Message |
|---|---|---|
| 2026-06-30 | Volume | 156 returns after `returns_2026-06.csv`, expected 205 to 479 |
| 2026-08-31 | Contract | stopped `returns_2026-08.csv`: missing `refund_amount`, unknown `refund_amt` |

## Answer key comparison

`node tools/compare-totals.js` (run by the build): **20 of 20 figures match; 0 differ; 0 not reported.**

## Capability modules

Every proof from `build/out/test/checks.json`. All ran on the local route.

| Module | Proof | Expected | Actual | Pass |
|---|---|---|---|---|
| M1 | Region-only policy leaks online sales (why it was rejected) | more than the secure view | $1,097,067 more | yes |
| M1 | West manager sees only West store sales (rows outside scope) | 0 | 0 | yes |
| M1 | An unknown user sees nothing | 0 | 0 | yes |
| M1 | Analyst database: gold readable, silver refused | refused | refused | yes |
| M2 | Answer key matches (compare-totals) | all figures match | 20 of 20 | yes |
| M2 | Change PR-47 is blocked (run with `--change PR-47`) | build fails, promotion refused | 27 of 28 pass; refused | yes |
| M3 | Bronze keeps every row; silver removes re-sent rows | 25 removed | 8,602 − 8,577 = 25 | yes |
| M3 | Gold reads silver only | 0 references to bronze | 0 | yes |
| M3 | `return_id` unique in silver; nothing quarantined | 0; 0 | 0; 0 | yes |
| M4 | Incremental result equals a full rebuild | 8,577 rows, $1,226,191.96 | same | yes |
| M4 | Rerunning a loaded file changes nothing | skipped | skipped | yes |
| M4 | A naive sale-month filter would miss late returns | more than 0 | 775 rows, $112,443.33 | yes |
| M5 | One current version per store; no overlapping versions | 0; 0 | 0; 0 | yes |
| M5 | As-was and as-is Mountain store sales (answer key) | $1.37M; $1.63M | match | yes |
| M6 | One month from the partitioned copy: rows read | under a tenth, same result | 102,204 → 4,000 | yes |
| M6 | Trend from the monthly table: rows read | fewer, same result | 102,204 → 1,728 | yes |
| M7 | Short June file raises a volume warning | warn | warn | yes |
| M7 | June is inside the range after the late file | pass | pass | yes |
| M7 | Every other file passes freshness and volume | 0 alerts | 0 | yes |
| M8 | Renamed column stops the August file on its first run | stopped, naming `refund_amt` | stopped | yes |
| M8 | After the approved rename it loads | loaded on 2026-09-01 | loaded on 2026-09-01 | yes |

The M2 row for PR-47 and the M5 row for the answer-key figures come from separate runs and the answer key; every other row is
one line of `checks.json` (28 lines in all, 28 pass).

## Decisions and differences from the preview

- The preview says Snowflake, dbt and Airflow; the build uses DuckDB, SQL files and a Python replay. Same logic, same figures.
- DuckDB has no users, so row-level security is a secure view that reads a session variable (`SET VARIABLE app_user`). In
  Snowflake this would be a row access policy; the module guide shows it, untested.
- Tuning is measured as rows read (DuckDB's profiler), not seconds or credits.
- Net revenue and gross margin are read from `gold.monthly_sales`, so a change to how that table treats refunds (PR-47) shows
  up in the answer key. That is how the CI check catches it.

## Cloud resources created

None.

## Untested or incomplete

- The GitHub Actions workflow has not run on GitHub. Its steps pass when run by hand.
- The Snowflake, dbt and Airflow versions in `modules/M*.md` have not been run.
- No Tableau workbook: the dashboards exist only in the preview.
