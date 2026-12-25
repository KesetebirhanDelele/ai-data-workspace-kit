# Practice data specification

<!-- Part 4. Stage 4 of BUILD-KIT.md. Show this spec to the student and wait for agreement BEFORE writing generator code. -->

**Seed:** <!-- an integer, e.g. 20260930 -->
**As-of date:** <!-- last day of the data, e.g. 2026-09-30 -->
**Date range:** <!-- 24 months ending at the as-of date -->
**Company scale this data represents:** <!-- must match the job profile -->

## Tables

| Table | Grain (one row per...) | Key | Approx. rows | Notes |
|---|---|---|---|---|

<!-- Facts carry a `month` column (YYYY-MM). Shared dimension columns use the same name in every fact (e.g. `region`). Largest table: at most about 250,000 rows. -->

## Columns

<!-- One small table per table: column, type, meaning, example. -->

## How the data behaves

- **Seasonality:** <!-- which months peak, by how much -->
- **Growth:** <!-- year on year -->
- **Mix:** <!-- shares by channel, region, product, customer type -->
- **Timing and lags:** <!-- e.g. returns arrive up to 90 days after sale; claims paid over months. Recent periods must be incomplete where the real business is -->
- **Distributions:** <!-- prices, sizes, durations: ranges and typical values -->

## Planted issues

<!-- 2 to 4 realistic data quality problems a new hire should learn to spot. Each must have an exact expected count that the export confirms. -->

| Issue | Where | Expected count | What the student should learn |
|---|---|---|---|

## Capability module problems

<!-- Only if modules are on. One row per module: the planted problem and its exact size, and the check that proves it is there.
     M3, M4, M7 and M8 share the incoming-files feed: list each file, what it covers, and what is planted in it. -->

| Module | Planted problem | Exact size | Check |
|---|---|---|---|

## Realism ranges

<!-- Ranges a knowledgeable person would expect. These become checks in kit.js; the export fails if the data falls outside them. -->

| Metric | Expected range | Source of the range |
|---|---|---|

## Answer key figures

<!-- 10 to 15 figures the reference build must reproduce: metric id, period (L12, M, P12...), optional filter. -->

## Result of the export

<!-- Filled after `node tools/export-kit.js` passes: row counts, check results, planted issue counts. -->
