# Local route: DuckDB

**Status:** Tested December 2026: DuckDB 2.0.1, Python 3.14.4, Windows 11. The worked example `examples/retail-demo/local-build/` loads the demo data, builds raw, staging and mart layers, runs the data quality tests and reproduces all 13 answer-key figures.
**Used for:** warehouse, transformation (SQL or dbt), orchestration (a script), the fallback for any layer without a cloud account.
**Official documentation:** [duckdb.org/docs](https://duckdb.org/docs/)

## Account and cost

None. DuckDB is free and runs on your computer. The whole warehouse is one file (`warehouse.duckdb`), which Git ignores.

## Install

Use a virtual environment so the kit's packages do not mix with anything else on your computer:

```
python -m venv .venv
# Windows:  .venv\Scripts\activate
# macOS:    source .venv/bin/activate
pip install duckdb
```

Optional, for dbt on the local route (untested in this kit; may need Python 3.12):

```
pip install dbt-core dbt-duckdb
```

## Connect the AI assistant

No MCP server is needed. The assistant writes SQL files and a Python script, and runs them in the terminal. To look at the data interactively, the assistant can run short queries with `python -c` or the DuckDB command-line tool.

## Read-only connection test

```
python -c "import duckdb; print(duckdb.sql('select 42 as ok').fetchall())"
```

Expected: `[(42,)]`

## Load the practice data

```sql
create schema raw;
create table raw.fact_order_line as
select * from read_csv('my-kit/data/fact_order_line.csv', header = true,
  types = {'month': 'VARCHAR'});   -- keep YYYY-MM months as text
```

Then compare `select count(*)` per table with `rowCounts` in `my-kit/expected-totals.json`.

**Watch out:** DuckDB guesses column types. Columns such as `month` (`2026-09`) or IDs with leading zeros must be forced to `VARCHAR` with `types = {...}`, or they may be read as dates or numbers.

## Build steps for the reference build

Follow the worked example in `examples/retail-demo/local-build/`:

1. `sql/01_raw.sql`: load every CSV file unchanged.
2. `sql/02_staging.sql`: one view per source; names, types, empty strings to NULL, duplicates removed.
3. `sql/03_marts.sql`: the reporting tables, each with its grain written above it.
4. `sql/04_tests.sql`: one query per data quality rule, returning the failing rows.
5. `build.py`: runs the files in order (this is the "orchestration"), prints row counts and test results, computes the answer-key figures from the marts and writes `actuals.json`.
6. `node tools/compare-totals.js`: compares with the answer key.

For a data engineer, add a run log (start, end, rows, status per step) written by the script, so it looks like a real scheduler's history.

## Known problems

| Problem | Fix |
|---|---|
| `IO Error: Could not set lock on file` | Another program (often a notebook) has the database open. Close it, or open read-only. |
| Months read as dates | Force `VARCHAR` in `read_csv(..., types = {...})`. |
| Empty text read as empty string, not NULL | Use `nullif(col, '')` in staging. |

## Clean up

Delete `warehouse.duckdb`. Rerunning the build recreates it.
