# Snowflake

**Status:** Untested. Steps follow Snowflake's documentation; check the links before relying on any detail.
**Used for:** warehouse; transformation with dbt (`dbt-snowflake`).
**Official documentation:** [docs.snowflake.com](https://docs.snowflake.com/) · Snowflake CLI: [docs.snowflake.com/en/developer-guide/snowflake-cli](https://docs.snowflake.com/en/developer-guide/snowflake-cli/index) · Managed MCP server: search "Snowflake MCP server" in the Snowflake documentation.

## Account and cost

Snowflake offers a free trial with a credit allowance for a limited number of days. Check the current length and credit amount on the sign-up page. When the trial ends, the account is suspended unless billing is added. Use the smallest warehouse size (X-Small) and set it to auto-suspend after 60 seconds so the credits last.

## Install

- Sign up in the browser and choose a cloud and region near you.
- Snowflake CLI (needs Python): `pip install snowflake-cli`, then `snow --version`.
- For dbt: `pip install dbt-core dbt-snowflake` (Python 3.12 recommended).

## Connect the AI assistant

- **Recommended for this kit:** the Snowflake CLI. The assistant runs `snow sql -q "..."` in the terminal. Set up a connection with `snow connection add` and sign in with **browser authentication** (`authenticator = externalbrowser`), so no password is stored or typed into the chat.
- **Managed MCP server (optional):** Snowflake now provides an MCP server that is created as an object inside your account (`CREATE MCP SERVER ...`, scoped to a database and schema). Follow Snowflake's current documentation; it changes often.
- **Do not use** the older community server from the Snowflake-Labs GitHub repository: its README says it is no longer supported.

## Read-only connection test

```
snow sql -q "select current_user(), current_role(), current_warehouse(), current_version()"
```

Expected: one row with your user, role, warehouse and version.

## Load the practice data

1. Create a database, schema and file format: `create database kit; create schema kit.raw; create file format kit.raw.csv type = csv skip_header = 1 field_optionally_enclosed_by = '"' empty_field_as_null = true;`
2. Create each raw table with explicit column types (keep `month` as `varchar`).
3. Upload and load: `snow stage copy my-kit/data/fact_order_line.csv @kit.raw.%fact_order_line` then `copy into kit.raw.fact_order_line file_format = (format_name = 'kit.raw.csv');`. (Or use the "Load data" button in Snowsight for small files.)
4. Compare `count(*)` per table with `rowCounts` in `my-kit/expected-totals.json`.

## Build steps for the reference build

- Analytics or data engineer: a dbt project with `staging/` and `marts/` folders, sources pointing at `kit.raw`, tests in `schema.yml`, and `dbt build`. The marts must reproduce the answer key.
- Orchestration (if the job names Airflow): a DAG file that runs `dbt build` after the load step; on the local route, a script that does the same.

## Known problems

| Problem | Fix |
|---|---|
| Credits used faster than expected | Warehouse left running. Set auto-suspend to 60 seconds; use X-Small. |
| `externalbrowser` sign-in does not open | Run the command in a normal terminal, not a remote session. |
| Dates or IDs loaded wrongly | Declare column types in `create table`; do not rely on automatic detection. |

## Clean up

`drop database kit;` and suspend or drop the warehouse. Cancel the trial if you will not use it.
