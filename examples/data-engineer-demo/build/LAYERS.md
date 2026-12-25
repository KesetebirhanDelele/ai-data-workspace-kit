# Layers: what bronze, silver and gold each promise (M3)

| Layer | Schema | Promise | Never |
|---|---|---|---|
| Bronze | `bronze` | Every row exactly as received, all as text, plus `_source_file` and `_loaded_at`. `bronze._load_log` records each file loaded. | Never changed after loading. Never read by dashboards. |
| Silver | `silver` | Types fixed. Re-sent rows removed (latest `_loaded_at` wins per `return_id`). Rows that cannot be typed or are impossible go to `silver.quarantine`, with the reason. | No business rules beyond cleaning. |
| Gold | `gold` | Star schema (`fact_order_line`, `fact_return`, dimensions, `dim_store_history`), `monthly_sales`, the secure view for store managers. Reads silver only. | Never reads bronze (checked by a module proof). |

Row counts after the test build: bronze 8,602 returns, silver 8,577 (25 re-sent removed, 0 quarantined), gold 8,577.

Files: `sql/bronze.sql`, `sql/silver.sql`, `sql/gold.sql`, `sql/security.sql`, `sql/tests.sql`.

## Environments (M2)

Each environment is its own database file in `warehouse/`: `dev.duckdb`, `test.duckdb`, `prod.duckdb`, plus
`<env>_analyst.duckdb` (gold only, opened read-only) and `<env>_parquet/` (the month-partitioned copy). Production is never
built directly: `promote.py` copies test to production, and only when every check in `out/test/checks.json` passed.
In Snowflake the same idea is three databases (or schemas) and a deployment role; the module guide gives it, untested.
