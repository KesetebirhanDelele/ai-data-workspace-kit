# Worked example: retail demo, local reference build

The local reference build (part 6) for the demo kit in `preview-template/` (Brightline Outfitters, analytics engineer). It shows the whole chain on the free local route, with no cloud account:

**generator → preview → CSV files → SQL warehouse → answer key matches**

## Run it

From the repository folder:

```
node tools/export-kit.js preview-template
pip install duckdb
python examples/retail-demo/local-build/build.py
node tools/compare-totals.js preview-template/expected-totals.json examples/retail-demo/local-build/actuals.json
```

## Result when this kit was built (24 December 2026)

- Loaded 102,204 order lines and 8,577 returns into DuckDB; built raw, staging and mart layers.
- Data quality tests: 0 failing rows on the four integrity rules; 9 on DQ-06 and 2 on DQ-07, exactly the issues the generator plants (the preview shows the same counts).
- **13 of 13 answer-key figures matched exactly**, computed with SQL from the marts alone.

## What a student should notice

- `sql/03_marts.sql` keeps **two date bases** for returns: sale month (to judge products) and return month (what finance books). Net revenue uses the return month so it ties to the ledger.
- `orders_in_cell` in `monthly_sales` does not add up across categories: one order can contain several categories. Count distinct orders from the line table.
- `build.py` reads `expected-totals.json` only to learn **which** figures to compute, never their values.
