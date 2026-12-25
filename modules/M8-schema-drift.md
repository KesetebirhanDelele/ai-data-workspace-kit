# M8. Source changes (schema drift and data contracts)

**What it is:** sources change without warning: a column is renamed, a new one appears, a type changes. A **data contract** writes down what each feed must look like (columns, types, keys, allowed values). The load checks every file against it and **stops loudly** when a file breaks it, instead of loading nulls or wrong numbers.

## Planted problem

A renamed column. In the worked example, one incoming returns file calls the refund column `refund_amt` instead of `refund_amount`. A careless load fills refunds with nulls (or zero) for that month; a contract check stops the load and names the problem. The engineer then adds a reviewed mapping to the contract and reruns.

## Build requirement

1. A contract file per feed (`build/contracts/<feed>.json` or the stack's own form): required columns and types, the key, and a list of **approved renames** (empty to start).
2. The load compares each file's columns with the contract before loading. Unknown or missing columns stop that file with a clear message.
3. Show the stop once, then add the rename to the contract with a dated note, and reload.
4. New optional columns are allowed but logged.

| Stack | How | Status |
|---|---|---|
| Local (DuckDB) | JSON contract checked in the load script | **Tested** (worked example) |
| dbt | Model contracts (`contract: {enforced: true}`) and source tests | Untested |
| Fabric | Schema checks in the notebook before writing to silver; Delta schema enforcement | Untested |
| Snowflake / BigQuery | Check `INFORMATION_SCHEMA` columns of the landed file before merging | Untested |

## Proof

- The drifted file is stopped on the first run, with the column named in the message.
- After the approved rename, it loads and the month's refunds match the answer key.

## In the preview

`feeds` page: the drifted file shows its schema change and status.

## In the playbook

"A source changed": who to tell, how to decide between a mapping and a fix at the source, and how to update the contract.
