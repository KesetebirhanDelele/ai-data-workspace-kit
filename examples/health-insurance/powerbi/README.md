# Power BI data for Claims360 Health

CSV export of the Harborview Health Plan model (fictional data), for building the Power BI report.

The export script does not generate data of its own: it loads the preview's generator (`../console-health/js/data.js` and `ops.js`) and writes its records to CSV, so Power BI shows the same numbers as the preview.

## Regenerate and verify

```
node powerbi/export-csv.js
```

Writes `powerbi/data/*.csv` (about 51 MB, about 20 s), then re-reads the files and checks them against the console. All checks must print PASS. The data folder can be regenerated at any time.

The semantic model's `DataFolder` parameter holds a placeholder OneLake address (`https://<region>-onelake.dfs.fabric.microsoft.com/<YourWorkspace>/<YourLakehouse>.Lakehouse/Files/data`). Before you refresh, set it to your own Lakehouse `Files/data` folder, or to the local `powerbi/data` directory for Power BI Desktop. See `../README.md` for how the original was deployed to Fabric.

## Tables

| Table | Rows | Grain and key |
|---|---|---|
| `dim_date` | 1,491 | One row per day, 1 Sep 2022 to 30 Sep 2026. Key `date`. |
| `dim_lob`, `dim_region`, `dim_age`, `dim_category`, `dim_denial` | 6 / 10 / 5 / 7 / 9 | Small lookups. Keys `lob_key`, `region_key`, `age_key`, `category_key`, `denial_code`. |
| `dim_account`, `dim_provider`, `dim_member` | 113 / 100 / 19,502 | Keys `account_key`, `provider_key`, `member_key`. Member names are fictional. |
| `fact_premium_monthly` | 12,244 | Month x line x region x age band: member months, premium, taxes and fees, adjusted premium. Month is `month_start` (first day of month). |
| `fact_claim` | 249,014 | One row per claim, valued at 30 Sep 2026. |
| `fact_payment` | 235,638 | One row per payment, recoupment or supplemental payment dated up to 30 Sep 2026. |
| `ops_*` (10 tables) | small | Data quality rules, reconciliation, pipeline runs and stages, controls, report versions, dictionary, definitions, lineage nodes and edges. |

## Relationships to create (all one-to-many, one direction)

- `dim_date[date]` to `fact_premium_monthly[month_start]` (active), `fact_claim[received_date]` (active), `fact_claim[service_date]` and `fact_claim[adjudicated_date]` (inactive, use `USERELATIONSHIP`), `fact_payment[payment_date]` (active), `fact_payment[service_date]` (inactive), `ops_runs[run_date]` (not created in the built model, see "Decisions from the first build"), `ops_reconciliation[month_start]`.
- `dim_lob`, `dim_region`, `dim_age` to both `fact_premium_monthly` and `fact_claim`.
- `dim_category`, `dim_provider`, `dim_account`, `dim_member`, `dim_denial` to `fact_claim` only. Premium has no service category, so a category filter narrows claims and leaves premium whole, as in the console (MLR then reads as the category's contribution).
- `fact_claim[claim_id]` to `fact_payment[claim_id]`, so line, region and age filters reach payments. Built as **inactive**: an active link makes two date paths to `fact_payment` and the engine rejects it.
- `ops_runs[run_id]` to `ops_run_stages[run_id]`; `ops_lineage_nodes[node_id]` to `ops_lineage_edges[source_node]` (active) and `[target_node]` (inactive).

Avoid many-to-many and bidirectional filters.

## Basis for paid and incurred (important)

`fact_claim` has `paid_to_date`, `outstanding_to_date` and `incurred_to_date`, so incurred = paid + outstanding on every row. For a period, take claims **received** in that period, which is the basis the console now uses. Measures:

- Paid = `SUM(fact_claim[paid_to_date])`, Outstanding = `SUM(fact_claim[outstanding_to_date])`, Incurred = `SUM(fact_claim[incurred_to_date])`.
- MLR = Incurred ÷ `SUM(fact_premium_monthly[adjusted_premium])`.
- Cash paid in a month (close pack tie-out to the payment register) = `SUM(fact_payment[amount])` by `payment_date`. Do not show it next to Incurred without saying it is a different basis.
- Lag triangle: payments by service month and months since service, from `fact_payment`. The console only counts services from 1 Jan 2023.

## Expected totals (last 12 months, Oct 2025 to Sep 2026)

Gross premium $127.22M (adjusted premium $124.86M), paid $105.20M, outstanding $1.97M, incurred $107.18M, MLR 85.8% (incurred divided by adjusted premium), 148,708 member months. September 2026 alone: paid $7.06M, incurred $8.87M. All claims 249,014; denied claims 17,556. Use these to test every measure.

## Decisions from the first build (2 Nov 2026)

Recorded from the first agent-assisted build. Status: proposed and applied in the model; confirmation by the business owner is pending.

- **Premium.** Gross Premium = `SUM(fact_premium_monthly[premium])`, before taxes and fees. Adjusted Premium = `SUM(fact_premium_monthly[adjusted_premium])`, which is approximately premium less taxes and fees (the two differ by about $1 over the last 12 months). MLR uses Adjusted Premium. The $127.22M total above is Gross Premium; 107.18 ÷ 124.86 gives the 85.8% MLR.
- **Denied claims.** Denied Claims = claims with `claim_status` = "Denied" (17,556). Another 46 claims with status "Pended" carry a denial code (received 23 Aug to 30 Sep 2026). Whether those are expected is for the claims data owner to confirm. A denial-reason visual built from the code includes them.
- **Cash Paid (payment date basis).** `SUM(fact_payment[amount])` by payment date. Do not slice it by claim attributes: the claim-to-payment link is inactive, and a by-category version counts payments on claims received in the window (equal to Paid), not all payments made in the window (a $1.87M difference over the last 12 months).
- **Relationship not created.** `dim_date[date]` to `ops_runs[run_date]`: six runs dated 1 to 6 Oct 2026 fall outside the date table (ends 30 Sep 2026). Run history does not feed the claims measures.
- **Member names** are not imported into the model.
- **Measures built** (folder "Claims360 KPIs"): Gross Premium, Adjusted Premium, Member Months, Paid, Outstanding, Incurred, MLR, Cash Paid (payment date basis), Claim Count, Denied Claims. Measure names avoid column names; a measure called "Premium" clashed with the `premium` column.
- **Open items.** Definitions of 11 columns need an owner (account type, tax fee rate, MLR floor, member status, provider type, settled plan amount, initial reserve, claim status, payment service date, payment received date, payment type). Denial rate, completion factors, IBNR and rebates are not defined or built.

## Not included

IBNR, completion factors and rebates are measures to build in DAX from `fact_payment` (they are not stored). The lineage graph is exported as nodes and edges only.
