# Job profile

**Source:** [`job-description/examples/data-platform-engineer-retail.md`](../../job-description/examples/data-platform-engineer-retail.md) (fictional).
**Mode:** job description. **Role:** Data Platform Engineer. **Role family:** data engineer.

## The organisation

Brightline Outfitters: outdoor clothing and gear, sold online across the US and in six stores (four in the Mountain region,
two in the West). A four-person Data & Analytics team. Finance, merchandising, store operations and customer service use the
platform daily. This is the team's first dedicated platform engineer.

## Duties

| Duty (from the job description) | Where the kit covers it |
|---|---|
| Own the daily pipelines that load web orders, store sales and warehouse returns | Pipeline and Data feeds pages; `build.py` nightly replay |
| Organise the warehouse into bronze, silver and gold layers | M3; Lineage page; `build/sql/bronze.sql`, `silver.sql`, `gold.sql` |
| Move the largest loads to incremental loading, with late returns and safe backfills | M4; Data feeds page; load log in `bronze.sql` |
| Keep history for stores (slowly changing dimensions) | M5; Trading page note; `dim_store_history` |
| Monitoring and alerting for freshness, volumes and failures; on-call with runbooks | M7; Data feeds and Data quality pages; `alerts.md` |
| Data contracts with source owners; schema changes without breaking reports | M8; `build/contracts/wms_returns.json` |
| Access control: roles, grants, row-level security for store managers | M1; Access control page; `build/sql/security.sql` |
| Git-based development, pull requests, CI/CD with GitHub Actions, dev/test/prod | M2; Releases page; `build/ci/kit-checks.yml`, `promote.py` |
| Tune slow queries and dashboards; keep costs under control | M6; Query tuning page; `profile.json` |
| Work with analytics engineers who build dbt models and Tableau dashboards | Semantic model, Metrics and Trading pages |

## Stack

| Layer | In the job | Run in this kit |
|---|---|---|
| Ingestion | Fivetran and warehouse (WMS) files | CSV files in `data/incoming/`, loaded by Python |
| Warehouse | Snowflake | DuckDB (local route) |
| Transformation | dbt Core | SQL files run by `build.py` |
| Orchestration | Airflow | `build.py` replays the nightly runs in date order |
| CI/CD | GitHub Actions | Workflow file written; steps run locally, not on GitHub |
| Dashboards | Tableau | Preview pages (no Tableau workbook built) |

## Business entities

Orders and order lines, returns, products, stores (with history), customers (by ID only), incoming returns files.

## Candidate metrics

Net sales, refunds processed, net revenue, gross margin and %, orders, units, average order value, return rate, active
customers, Mountain store sales as-was and as-is, and refunds a naive incremental load would miss.

## Capability modules

| Module | On or off | Triggered by |
|---|---|---|
| M1 Access control | On | "Manage access control: roles, grants and row-level security for regional store managers" |
| M2 CI/CD and environments | On | "Git-based development, pull request reviews, CI/CD with GitHub Actions, and separate dev, test and production environments" |
| M3 Medallion architecture | On | "Organise the warehouse into bronze, silver and gold layers" |
| M4 Incremental loading and refresh | On | "Move our largest loads from full reloads to incremental loading with merge logic, including late-arriving returns and safe backfills" |
| M5 History tracking (SCD type 2) | On | "Keep history for products, stores and customers (slowly changing dimensions)" |
| M6 Query tuning | On | "Tune slow queries and dashboards, and keep warehouse costs under control" |
| M7 Monitoring and alerts | On | "Build monitoring and alerting for freshness, volumes and failures ... on-call rota with clear runbooks" |
| M8 Source changes (schema drift) | On | "Put data contracts in place with source system owners, and handle schema changes without breaking reports" |

## Out of scope

- Real Snowflake, Fivetran, Airflow, Terraform and Tableau accounts. The module guides give the Snowflake versions, untested.
- History for products and customers: only stores have a planted history change (one store moved region).
- Cost reporting in dollars. Query tuning is measured in rows read, which is what drives warehouse cost.

## Questions for the student

1. Which source owners would you agree a data contract with first, and what would it contain?
2. Who approves a new role or a change to the store-manager policy, and how often is access reviewed?
3. What is the agreed time by which the nightly data must be ready, and who is paged if it is late?
