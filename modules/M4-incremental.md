# M4. Incremental loading and refresh

**What it is:** loading only what is new or changed instead of everything every night, without losing or double-counting anything. Key ideas:
- **Watermark:** the point up to which data has been loaded (a load time, a file name, a change number).
- **Merge (upsert):** insert new rows, update changed ones, on a business key.
- **Idempotent:** running the same load twice gives the same result.
- **Late-arriving data:** rows that belong to an old period but arrive now.
- **Backfill:** reloading a past period on purpose.

## Planted problem

Late-arriving rows. In the worked example, returns arrive up to 90 days after the sale. A naive incremental load that picks up "sales months after the last one loaded" misses returns for older sales, so refunds are understated. The correct watermark is the **file** (or arrival time), not the sale month.

## Build requirement

1. An initial full load, then one load per incoming file, in arrival order.
2. A watermark table (`bronze._load_log` or similar) recording each file loaded, its row count and time. A file already in the log is skipped (idempotent).
3. Silver built with a merge on the business key, so re-sent rows update instead of duplicate.
4. Show the naive approach and its error once, then the correct one.
5. Prove the incremental result equals a full rebuild.
6. If the job uses Power BI or Fabric, set up **incremental refresh** on the largest table (RangeStart and RangeEnd parameters, a refresh window and an archive window) and document it.

| Stack | How | Status |
|---|---|---|
| Local (DuckDB) | Python loop over `data/incoming/*.csv` with a load log; `INSERT ... ON CONFLICT` or `MERGE` into silver | **Tested** (worked example) |
| dbt | `materialized='incremental'`, `unique_key`, `is_incremental()` with a look-back window for late rows | Untested |
| Power BI / Fabric | Incremental refresh policy on the semantic model; in Fabric, notebooks or pipelines with Delta `MERGE` | Untested |
| Snowflake | Streams and tasks, or `MERGE` from a staging table | Untested |
| BigQuery | Partitioned tables and `MERGE` | Untested |

## Proof

- Incremental result = full rebuild, on row count and on the refund total (both in `checks.json`).
- Loading the same file twice changes nothing.
- The naive load's shortfall is recorded with its figure, so the student can explain it.

## In the preview

`feeds` page: files received, watermark, and a note showing the naive shortfall with a live figure.

## In the playbook

"Backfilling a period" and "a file arrived twice".
