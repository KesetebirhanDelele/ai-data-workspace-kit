# Claims360 Health console prompt (recreate `console-health/`)

Written 2026-12-23. **This is a reconstructed prompt, not the original.** The prompt that first built the console (October 2026) was not saved in this repository, the claude.ai artifacts, or the local Claude Code session history. This version was written afterwards by reading the finished code in `console-health/` (`index.html`, `js/data.js`, `js/ui.js`, `js/ops.js`, `js/views1-3.js`, `js/learn.js`, `js/tours.js`) and the figures in the source project's build log. Running it should give a console with the same scope and rules; the generated figures will differ unless the data model below is followed exactly.

## Before relying on the output

- Check the headline figures against the expected totals at the end of this file.
- Open every page and drawer; the original passed a smoke test of 51 routes with no console errors.
- All names, IDs and figures are fictional. Keep it that way: no real member, provider or employer data.

## The prompt

You are a senior analytics engineer and front-end developer who knows US health insurance operations (enrollment, premium, claims adjudication, reserving, MLR reporting). Build **Claims360 Health**, a data-platform operations and reporting console for **Harborview Health Plan**, a fictional regional health plan covering Maryland, DC and Virginia.

### Constraints

1. Plain HTML, CSS and JavaScript. No framework, no build step, no external libraries or CDN calls. It must run by opening `index.html` from disk.
2. File layout: `index.html`, `css/styles.css`, and `js/` with `data.js` (data model), `ops.js` (platform-operations data), `ui.js` (formatters, SVG charts, table component, hash router), `views1.js` (overview, pipeline, data quality), `views2.js` (lineage, close pack), `views3.js` (portfolio analytics, governance, member and claim drawers), `learn.js`, `tours.js`. Also produce `claims360-health-standalone.html`, a single file that inlines all of these.
3. All charts are hand-written SVG (line, column, horizontal bar, sparkline, meter) with hover tooltips and click-through.
4. Light and dark themes (follow the system setting, with a toggle saved in local storage). Accessible colours; status badges carry an icon as well as a colour.
5. Every table sorts, pages, searches where useful, and exports to CSV.
6. Hash routing (`#/view/sub?query`), so every page, filter and drawer has a shareable URL.

### Data model (`js/data.js`)

Generate all data in the browser from a **seeded** random generator (mulberry32), so every load shows the same figures. Generation must take about a second. Everything downstream (cube, close pack, KPIs, drill-downs) must be computed from member-level and claim-level records, so every view reconciles to every other.

- **Calendar:** monthly, January 2023 to the as-of date of 30 September 2026. First reporting month January 2024.
- **Lines of business (6):** Large Group, Small Group, Individual (ACA Marketplace), Medicare Advantage, Medicaid Managed Care, Federal Employee Program. Each has its own starting enrollment, churn, enrollment steps, claims cost PMPM, target MLR, premium taxes and fees, cost trend, filed rate increases, member cost-sharing, MLR minimum (85% or 80%), age mix, category spend shares and plan types. Include realistic events: Medicaid redetermination losses during 2023, an Individual-market enrollment drop and cost shock in 2026.
- **Regions (10):** Baltimore Metro, Suburban Maryland, Southern Maryland, Eastern Shore, Western Maryland, District of Columbia, Northern Virginia, Richmond & Central VA, Hampton Roads, Shenandoah Valley, each with a rate factor and a cost factor.
- **Age bands (5):** 0–17, 18–34, 35–49, 50–64, 65+.
- **Service categories (7):** inpatient, outpatient, professional, emergency, pharmacy, behavioral health, DME/home health/other. Each has its own severity spread, denial rate, auto-adjudication rate, receipt lag, turnaround, seasonality and trend. Add respiratory-season spikes (Jan–Feb 2024, a severe Jan–Mar 2025 flu season, Jan–Feb 2026).
- **Accounts:** about 22 named large employers, about 58 small groups, and program accounts per region for Individual, Medicare Advantage and Medicaid, plus FEHB accounts by state.
- **Members:** about 19,500, each with ID, name, sex, date of birth, line, region, account, plan, and a lognormal risk score.
- **Providers:** about 100 (hospitals, outpatient campuses, physician groups, behavioral health, ancillary, pharmacies), each with NPI, TIN and network status.
- **Claims:** about 250,000, generated per member-month with Poisson frequency and lognormal severity. Each claim carries service, received, adjudicated and payment dates; billed, allowed, member cost-share and paid amounts; ICD-10 diagnosis; denial reason (CARC codes such as CO-197 prior authorization absent, CO-18 duplicate, CO-50 not medically necessary); an initial reserve; and occasional later adjustments. Claims received but not yet adjudicated at the as-of date are pended.
- **Cube:** one row per month × line × region × age band × category, plus a membership and premium row, with an aggregation function that filters by any of these and groups by one.

**Definitions (must hold everywhere):**
- **Paid** and **incurred** are on one basis: claims received in the period, valued at the as-of date. Incurred = paid + outstanding, so paid never exceeds incurred.
- Keep the calendar-month cash paid and the incurred movement as separate fields, used only by the close-pack reconciliations to the payment register.
- **MLR** = incurred ÷ premium net of taxes and fees. Incurred is reported-basis (no IBNR). IBNR appears only in the lag triangles and the completed MLR.
- Also derive premium PMPM, incurred PMPM, utilization per 1,000, severity, denial rate, auto-adjudication rate, turnaround, prompt-pay rate (adjudicated within 30 days) and billed-to-allowed discount.
- **Lag triangles:** paid completion by month of service, up to 15 months of lag, with development factors, completion factors, ultimate, IBNR and a % complete row.
- **Completed MLR and rebates:** 12 service months ending three months before the valuation month, IBNR-adjusted; rebate = shortfall below each line's MLR minimum × net premium.

### Pages

Left navigation in three groups: Platform operations, Business analytics, Learn. A top bar with breadcrumbs, a Guided tour button, a **Run pipeline** button and the theme toggle.

1. **Platform overview:** KPI cards for the as-of month with month-on-month deltas: premium revenue, members (member months), paid claims, incurred claims, MLR (target 82–88%), claims received, auto-adjudication, denial rate, average turnaround and pended inventory. Cards for the latest pipeline run, run history (last 30 runs), data quality score, lineage health, close pack status, an "Attention" list of open alerts and control exceptions, and a 24-month MLR chart.
2. **Pipeline monitor:** run history and a run detail page. Stages: ingest enrollment, premium billing, medical claims, pharmacy and provider/reference files; raw landing load; data-quality gate; staging; business-rule transforms; model load (dims and facts); reconciliation; reporting build; Power BI dataset refresh. Row counts must tie to the generated data. **Run pipeline** animates a new run stage by stage, then opens its detail page.
3. **Data quality:** tabs for Scorecard, Rules, Rejected records and Reconciliation. 24 rules (DQ-001 to DQ-024) covering member, premium and claim completeness, uniqueness, validity, timeliness and reconciliation (for example: member eligible on date of service; billing NPI valid and in the directory; paid ≤ allowed ≤ billed; filing lag ≤ 365 days; premium GL ↔ warehouse; payment register ↔ warehouse; schema matches the data contract). Show a weighted score overall, by dimension and by entity, with a few rules in warning.
4. **Data lineage:** tabs for Asset graph, Metric lineage (premium revenue, member months, paid, incurred, MLR, completion factor and IBNR, traced back to their sources) and Asset catalogue.
5. **Audit & governance:** tabs for Controls, Report register, Run audit log, Business definitions and Data dictionary. 16 controls (CTL-01 to CTL-16), including source completeness and EDI acknowledgments, schema validation, duplicate detection, eligibility integrity, premium and paid-claims reconciliations, independent premium recomputation, MLR movement review (> ±5 points), 4-eyes report approval, PHI access review, rule-change management, backup and restore test, register and triangle tie-outs, PHI de-identification in non-production, and prompt-pay monitoring. The report register lists every close-pack version with row count and a SHA-256 hash.
6. **Close pack & MLR reporting**, with a month picker and these tabs:
   - Summary
   - Enrollment & premium roster (one line per account)
   - Claims register (claims with any activity in the month)
   - Claims inventory (pended claims aged 0–15, 16–30, 31–45 and 46+ days, with 30-day due dates and prompt-pay interest)
   - Claims lag & IBNR
   - MLR & rebates
   - Versions & controls, with 12 pre-submission checks (ties to the warehouse, premium re-performed, reconciliations, taxes band, reserve and triangle tie-outs, prompt pay). One month (August 2026) fails the two reconciliation checks by design, to show what a failure looks like.
7. **Portfolio analytics:** period presets (last 12 months, YTD, last 24 months, single month) with comparison to the prior period; a metric selector; breakdowns by line, region, age band and category that drill down with removable filter chips; Claims and Members tabs; and side drawers for a member (profile, coverage, claim history) and a claim (dates, amounts, status, diagnosis, provider, denial reason).
8. **Learn the console:** tabs for Visual guide, Concepts, Glossary and Running the console (a console manager's handbook with daily, weekly and month-end duties).
9. **Guided tours:** a walkthrough for each page, plus role-based paths for an actuarial/finance analyst, data and operations, the console manager, and compliance and audit.

### Export for Power BI (`powerbi/export-csv.js`)

After the console works, write a Node.js script that exports its data to CSV for Power BI.

1. **Reuse, never copy.** The script must `require` the console's own `js/data.js` and `js/ops.js` and read the objects they build. Write `data.js` and `ops.js` so they run in both the browser and Node.js (attach the model to `globalThis`, with no reliance on the page). Do not duplicate any generation logic in the script.
2. **Write 22 files** to `powerbi/data/` (git-ignored):
   - **9 lookup tables:** `dim_date` (daily), `dim_lob`, `dim_region`, `dim_age`, `dim_category`, `dim_denial`, `dim_account`, `dim_provider`, `dim_member`.
   - **3 fact tables:**
     - `fact_premium_monthly`: month × line × region × age band, with member months, premium, taxes and fees, and adjusted premium.
     - `fact_claim`: one row per claim, valued at 30 Sep 2026, with paid, outstanding and incurred to date.
     - `fact_payment`: payments, recoupments and supplemental payments.
   - **10 operations tables:** `ops_rules`, `ops_reconciliation`, `ops_runs`, `ops_run_stages`, `ops_controls`, `ops_report_versions`, `ops_dictionary`, `ops_definitions`, `ops_lineage_nodes`, `ops_lineage_edges`.
3. **Prove it matches.** Re-read the written files and check them against the console's own aggregates, printing PASS or FAIL for each check and exiting with an error if any fail:
   - last 12 months paid, incurred, outstanding, premium, member months, adjusted premium and MLR;
   - September 2026 paid and incurred;
   - September 2026 cash paid;
   - September 2026 lag-0 paid against the lag triangle;
   - claim row count;
   - incurred = paid + outstanding on every claim.

## Expected figures (to verify a rebuild)

From the source project's build log, for the original seed and model. A rebuild with different parameters will not match exactly but should land close.

- Last 12 months (Oct 2025 to Sep 2026): paid $105.20M, incurred $107.18M, outstanding $1.97M, MLR 85.8%.
- September 2026 alone: paid $7.06M, incurred $8.87M, MLR 83.0%.
- No month, line, region, age band or category has paid greater than incurred, and incurred = paid + outstanding everywhere.
- All close-pack tie-outs pass for every month except the designed August 2026 reconciliation failures.
