# M7. Monitoring and alerts

**What it is:** finding out that data is wrong or late before the people who use it do. The four checks every feed needs:
- **Freshness:** did today's data arrive?
- **Volume:** is the row count normal?
- **Schema:** are the columns the same (see M8)?
- **Values:** are totals or rates within a normal range?

Plus an alert that reaches a person, and a runbook that says what they do.

## Planted problem

A short delivery. In the worked example, one month's returns file arrives with about half the usual rows, and the rest arrive later in a second file. Without a volume check the pipeline "succeeds" and refunds for that month look low for days.

## Build requirement

1. Monitors on every incoming file: freshness (arrived on time), volume (inside an expected range from the trailing average), schema (contract, M8).
2. Each monitor result written to a table or `build/monitor.json` with status `pass`, `warn` or `fail`.
3. An alert step: in the local route it prints a clear message and writes `build/alerts.md`; in the cloud, a message to email or chat.
4. A runbook entry for each alert: who is told, what to check, how to fix, when to tell users.

| Stack | How | Status |
|---|---|---|
| Local (DuckDB) | Monitors in the load script; alerts to a file and the console | **Tested** (worked example) |
| dbt | `dbt source freshness`; tests with `warn_if` and `error_if` thresholds | Untested |
| Fabric | Data Activator or pipeline failure activities to Teams or email; monitoring hub | Untested |
| Snowflake / BigQuery | Scheduled queries or alerts (`CREATE ALERT` in Snowflake); Cloud Monitoring alerts | Untested |

## Proof

- The short file raises a volume warning; normal files pass.
- After the second file arrives, the month's total matches the answer key.

## In the preview

`feeds` page (status per file) and the pipeline page (run warnings).

## In the playbook

The on-call section: one entry per alert.
