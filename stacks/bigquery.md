# Google BigQuery (Google Cloud)

**Status:** Untested. Steps follow Google's documentation; check the links before relying on any detail.
**Used for:** warehouse; transformation with dbt (`dbt-bigquery`) or Dataform.
**Official documentation:** [BigQuery](https://cloud.google.com/bigquery/docs) · [BigQuery MCP server](https://docs.cloud.google.com/bigquery/docs/use-bigquery-mcp) · [MCP Toolbox for Databases with BigQuery](https://cloud.google.com/bigquery/docs/pre-built-tools-with-mcp-toolbox)

## Account and cost

- **BigQuery sandbox:** use BigQuery without a credit card, within free limits. Tables in the sandbox expire after a set number of days; check the current limits on Google's sandbox page.
- **Free trial:** new Google Cloud accounts can get trial credit (needs a card). Check current terms.
- The kit's data is far below the free query and storage limits.

## Install

- Create a Google Cloud project in the console (note its project ID).
- Install the [Google Cloud CLI](https://cloud.google.com/sdk/docs/install), then sign in:
  ```
  gcloud auth login
  gcloud auth application-default login
  gcloud config set project <your-project-id>
  ```
  Both sign-ins open a browser window. Nothing secret is typed into the chat.
- For dbt: `pip install dbt-core dbt-bigquery` (Python 3.12 recommended), using `method: oauth` in the dbt profile.

## Connect the AI assistant

Google offers two MCP options; they are easy to confuse:

1. **MCP Toolbox for Databases** (open source, runs on your computer). Google's guide starts it with npx and the prebuilt BigQuery configuration over stdio (package `@toolbox-sdk/server`, option `--prebuilt bigquery`). It uses your `gcloud` application-default sign-in. Google's documentation notes a row limit on query results.
2. **Remote BigQuery MCP server** hosted by Google at `https://bigquery.googleapis.com/mcp`. It needs specific IAM permissions and does not accept API keys.

Either is optional: the `bq` command-line tool (installed with the Google Cloud CLI) does everything this kit needs.

## Read-only connection test

```
bq query --use_legacy_sql=false "select current_timestamp() as ok"
```

Expected: one row with the current time.

## Load the practice data

```
bq mk --dataset <project-id>:kit_raw
bq load --source_format=CSV --skip_leading_rows=1 kit_raw.fact_order_line my-kit/data/fact_order_line.csv order_id:STRING,line_id:STRING,...
```

Give an explicit schema (keep `month` as `STRING`) rather than `--autodetect`, which may read `2026-09` as a date. Compare row counts with `rowCounts` in `my-kit/expected-totals.json`.

## Build steps for the reference build

- Data or analytics engineer: dbt (or Dataform, if the job names it) with staging and marts datasets, tests, and partitioning by month on large fact tables. The marts must reproduce the answer key.
- Orchestration (Cloud Composer in many job descriptions): Composer is a paid Airflow service. On the kit, write the DAG file and run the same steps with a local script; explain what would change in Composer.
- Dashboards (Looker or Looker Studio): Looker Studio is free and connects to BigQuery; Looker needs a licence. Without one, the preview shows the dashboard.

## Known problems

| Problem | Fix |
|---|---|
| Sandbox tables disappear | Sandbox tables expire. Reload from `my-kit/data/` or upgrade the project. |
| Permission denied with the MCP server | The remote server needs the IAM permissions listed in Google's page; ask the project owner or use `bq`. |
| Wrong project used | `gcloud config set project <id>` and check `bq ls`. |

## Clean up

`bq rm -r -d <project-id>:kit_raw` (and the other datasets), or delete the whole project in the console.
