# Tool guides (stacks)

One guide per tool. The build file (stage 2) picks the guides that match the job profile and turns them into `my-kit/SETUP-STACK.md`.

**Status words used in every guide:**
- **Tested**: the steps were run successfully while building this kit, on the date shown.
- **Untested**: the steps follow the vendor's documentation (linked) but have not been run end to end for this kit. Expect small differences; the vendor's page wins.

| Layer | Tool | Guide | Status | Free option |
|---|---|---|---|---|
| Warehouse (local fallback) | DuckDB | [local-duckdb.md](local-duckdb.md) | Tested Dec 2026 (DuckDB 2.0.1, Python 3.14, Windows 11) | Free |
| Warehouse | Snowflake | [snowflake.md](snowflake.md) | Untested | Time-limited trial |
| Warehouse | Google BigQuery | [bigquery.md](bigquery.md) | Untested | BigQuery sandbox (limits apply) |
| Warehouse and lakehouse | Microsoft Fabric | [fabric.md](fabric.md) | Tested Nov 2026 (Lakehouse, model deploy, scheduled refresh) | 60-day trial |
| Transformation | dbt | [dbt.md](dbt.md) | Untested in this kit | dbt Core is free |
| Dashboards | Power BI | [power-bi.md](power-bi.md) | Tested Nov 2026 (model built through the MCP server) | Power BI Desktop is free (Windows) |
| Dashboards | Tableau | [tableau.md](tableau.md) | Untested | Tableau Public (free, publishes publicly) |
| CI/CD | GitHub Actions | [github-actions.md](github-actions.md) | Commands tested Dec 2026; not yet run on GitHub | Free for public repositories; monthly minutes for private |
| Data science | Python notebooks | [python-notebooks.md](python-notebooks.md) | Untested in this kit | Free |

**No guide yet** (the assistant writes one into `my-kit/stacks/` from official documentation and marks it untested; see "When the job asks for something the kit does not cover" in `BUILD-KIT.md`): Databricks, Amazon Redshift, Azure Synapse, SQL Server and SSIS, Airflow, Dagster, Fivetran, Airbyte, Looker, Qlik, Dataform, Terraform. Add good ones back to this folder for the next student.

## Choosing the route for each layer

The kit works layer by layer. For every layer the student picks:

1. **Cloud route**: the tool named in the job description, with the student's own account.
2. **Local route**: the free fallback, always available:

| Layer | Local fallback |
|---|---|
| Warehouse | DuckDB (a database in one file on your computer) |
| Transformation | dbt with the dbt-duckdb adapter, or plain SQL files run in order |
| Orchestration | A Python or Node script that runs the steps in order and logs each one |
| Dashboards | The interactive preview shows the dashboard; Power BI Desktop (Windows) or Tableau Public can read the CSV files |
| Data science | A Jupyter notebook in VS Code |

A mixed route is normal, for example BigQuery for the warehouse but the preview for dashboards, because the student has no Looker licence.

## Rules for every guide

- Never paste passwords, keys or tokens into the chat. Sign in through the tool's own browser window or CLI.
- Every guide ends with a **read-only connection test**: a query that proves the connection works without changing anything.
- Note trial lengths and what happens to the data when a trial ends.
