# M6. Query tuning

**What it is:** making queries cheaper and faster by reading less data. In cloud warehouses, reading less is also paying less. The usual levers:
- **Partition pruning:** store data split by date so a query for one month reads one month.
- **Pre-aggregation:** build a summary table once instead of scanning detail rows on every dashboard click.
- **Selecting fewer columns.**
- **Clustering or sort order.**
- **Avoiding repeated work**, such as the same subquery run per row.

## Planted problem

Slow queries a dashboard would really run. In the worked example:
1. A monthly sales query scans every order line in the table to answer a question about one month.
2. A dashboard query aggregates order lines on every click instead of reading the monthly gold table.

## Build requirement

1. At least two before-and-after cases, each with the query plan or profile, and the **rows (or bytes) read** before and after.
2. The tuned query returns exactly the same result as the original (checked).
3. Measure reads, not only time. At practice-data sizes timings are noisy; rows or bytes read are stable and match how cloud warehouses charge.

| Stack | How to see what a query reads | Status |
|---|---|---|
| Local (DuckDB) | `EXPLAIN ANALYZE`; partitioned Parquet (`COPY ... (PARTITION_BY (month))`) for pruning | **Tested** (worked example) |
| Snowflake | Query Profile: partitions scanned vs total; clustering keys; result cache | Untested |
| BigQuery | Dry run "bytes processed"; partitioned and clustered tables | Untested |
| Power BI / Fabric | Performance Analyzer in Power BI Desktop; DAX Studio server timings; aggregations tables | Untested |

## Proof

- For each case: rows read before and after, and "results identical: yes" in `checks.json`.
- At least one case reads less than one tenth of the original.

## In the preview

Page type `tuning` (`KIT.tuning`): each case side by side, with the rows read calculated from the practice data.

## In the playbook

"A dashboard is slow" and "the warehouse bill went up": where to look first.
