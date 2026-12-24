# dbt

**Status:** Untested in this kit. The plain-SQL version of the same layers is tested (see local-duckdb.md).
**Used for:** transformation: staging and mart models, tests, documentation.
**Official documentation:** [docs.getdbt.com](https://docs.getdbt.com/) · adapters: [dbt-duckdb](https://github.com/duckdb/dbt-duckdb), dbt-snowflake, dbt-bigquery, [dbt-fabric](https://learn.microsoft.com/en-us/fabric/data-warehouse/tutorial-setup-dbt) · dbt MCP server: [github.com/dbt-labs/dbt-mcp](https://github.com/dbt-labs/dbt-mcp)

## Account and cost

dbt Core is free and runs on your computer. dbt Cloud (the hosted version) has a free developer plan; check current terms.

## Install

Python 3.12 is the safe choice; newer Python versions may not be supported yet.

```
python -m venv .venv
# activate it (see local-duckdb.md)
pip install dbt-core dbt-duckdb        # or dbt-snowflake, dbt-bigquery, dbt-fabric
dbt --version
```

## Connect the AI assistant

The assistant edits the model files and runs `dbt build` in the terminal. That is enough for this kit.

dbt Labs also publishes an MCP server (dbt-mcp) that lets an assistant read the project's models, lineage and (with dbt Cloud) jobs and the semantic layer. It is optional here.

**Credentials** go in `~/.dbt/profiles.yml` (outside the repository) or environment variables, never in the project folder. This kit's `.gitignore` also blocks `profiles.yml`.

## Read-only connection test

```
dbt debug
```

Expected: "All checks passed!"

## Load the practice data

dbt does not load files into a cloud warehouse; load them with the warehouse's own tool first (see its guide). On the local route, either load with DuckDB (local-duckdb.md) or use dbt seeds for small tables and `read_csv` in a source for large ones.

## Build steps for the reference build

```
models/
  staging/    stg_<source>.sql      one per raw table: rename, cast, deduplicate
  marts/      fact_*.sql, dim_*.sql grain written in each model's description
  schema.yml                        tests: not_null, unique, relationships, accepted_values
```

1. Sources point at the raw tables.
2. Staging models mirror `examples/retail-demo/local-build/sql/02_staging.sql`.
3. Mart models mirror `03_marts.sql`.
4. Tests mirror the data quality rules in the preview (planted issues should fail as warnings: `config: severity: warn`).
5. `dbt build`, then compute the answer-key figures from the marts and run `node tools/compare-totals.js`.

## Known problems

| Problem | Fix |
|---|---|
| dbt will not install on the newest Python | Use Python 3.12 in a virtual environment. |
| dbt-fabric cannot connect to a Lakehouse | It needs a Fabric Warehouse. |
| A test passes locally and fails in the cloud | Type differences between warehouses (e.g. string vs date). Cast explicitly in staging. |

## Clean up

`dbt` creates schemas in the target warehouse; drop them there.
