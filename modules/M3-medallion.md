# M3. Medallion architecture

**What it is:** three layers with a written promise each.
- **Bronze:** data exactly as received, never changed, with load details (file name, load time). Append only.
- **Silver:** cleaned, typed, de-duplicated and checked. One row per real thing.
- **Gold:** shaped for use: star schema, business measures, aggregates. The only layer reports read.

Most kits already have raw, staging and marts. This module names the layers, writes down what each one guarantees, and proves it.

## Planted problem

Duplicates that only a layer rule removes. In the worked example, one incoming file is re-sent with rows that were already delivered. Bronze keeps them (it must keep what arrived); silver removes them on the business key; gold totals match the answer key only if silver did its job.

## Build requirement

1. Schemas or folders named `bronze`, `silver`, `gold`.
2. `my-kit/build/LAYERS.md`: for each layer, what it guarantees, what it never does, and who may read it (links to M1).
3. Bronze tables carry `_source_file` and `_loaded_at`.
4. Silver: types fixed, duplicates removed on the key, rows failing hard rules moved to a `silver.quarantine` table with the reason, not silently dropped.
5. Gold: the star schema and measures the preview's semantic model shows.

| Stack | How | Status |
|---|---|---|
| Local (DuckDB) | Three schemas in one database file per environment | **Tested** (worked example) |
| Fabric | Lakehouses or schemas named bronze, silver, gold; notebooks or Dataflows between them; the semantic model on gold | Untested in this kit |
| Snowflake / BigQuery + dbt | Folders `models/bronze`, `silver`, `gold` with a schema per folder | Untested |

## Proof

- Row counts by layer, with the difference explained: bronze minus duplicates minus quarantine equals silver.
- No gold object reads from bronze directly (checked from the SQL or the dbt lineage).
- Gold figures match the answer key.

## In the preview

`feeds` page, "Rows by layer"; lineage page with layers named Bronze, Silver, Gold.

## In the playbook

"Where does a new source go?": land it in bronze unchanged, clean it in silver, expose it in gold only when it has an owner and a definition.
