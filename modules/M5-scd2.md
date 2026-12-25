# M5. History tracking (slowly changing dimensions)

**What it is:** keeping old versions of reference data (a store's region, a product's cost, a customer's segment) so that past reports still show what was true at the time. **Type 1** overwrites the old value. **Type 2** keeps every version with `valid_from`, `valid_to` and `is_current`, and facts join to the version valid on their date.

## Planted problem

A reorganisation that silently rewrites history. In the worked example, the Boise store moved from the West region to the Mountain region on 1 January 2026. With type 1, last year's Mountain store sales grow by Boise's sales and no longer match the figures leadership saw at the time. With type 2, "as it was" and "as it is now" are both available and both correct.

## Build requirement

1. A type 2 dimension for the changed attribute, with `valid_from`, `valid_to`, `is_current` and a surrogate key.
2. Facts joined to the version valid on the fact's date.
3. Both views available in gold: **as was** (history) and **as is** (current structure), clearly named.
4. A short note in the reference build on which one each report uses, and why.

| Stack | How | Status |
|---|---|---|
| Local (DuckDB) | History table plus a range join on the order date | **Tested** (worked example) |
| dbt | `snapshot` with `strategy: check` or `timestamp` | Untested |
| Power BI / Fabric | Type 2 table in the Lakehouse or warehouse; relationship on the surrogate key | Untested |
| Snowflake / BigQuery | `MERGE` that closes the old row and inserts the new one | Untested |

## Proof

- Two answer-key figures for the same period: the region "as was" and "as is". The build matches both.
- Each dimension key has exactly one current row and no overlapping date ranges.

## In the preview

A dashboard note or learn section with both live figures and the explanation.

## In the playbook

"Someone asks why last year's number changed": check whether a dimension changed and which view the report uses.
