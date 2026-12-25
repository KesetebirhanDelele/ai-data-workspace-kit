# Interactive preview: page plan

<!-- Part 5. Stage 5 of BUILD-KIT.md. Size follows the job description: one page or page group per duty the preview can show.
     Build in waves: wave 1 is about 10 to 16 pages; later waves add up to about 8 pages each. -->

## Pages every kit has

Overview · Metric dictionary · Data explorer · Verification · How the organisation works (for a company: "How <name> makes money"; for a public body or non-profit: "How <name> is funded and what it delivers") · Your role · When numbers disagree · Glossary · Quiz

Also required:
- **Semantic model** (`semantic` page) whenever the kit has a warehouse, marts or a dashboard: tables, relationships and every measure with its formula in the stack's language (DAX for Power BI and Fabric, SQL or dbt metrics for Snowflake, BigQuery and DuckDB, LookML for Looker, calculated fields for Tableau) and a plain description.
- **Guided tour** (`KIT.tour`): 10 to 20 steps that walk through the system once, in the order a new hire would meet it, ending at the reading pages and the quiz. If it is left out, the engine builds a simple one-stop-per-page tour.

Capability modules (when on): `access` (M1), `release` (M2), `feeds` (M3, M4, M7, M8), `tuning` (M6), a note or learn section (M5). With M3 on, name the lineage layers Bronze, Silver and Gold.

## Pages by role family

| Role family | Core pages (page type) |
|---|---|
| data-engineer | Pipeline monitor (`pipeline`), Data quality (`quality`), Lineage (`lineage`), one consumer dashboard (`dashboard`) |
| analytics-engineer | Pipeline monitor, Data quality, Lineage, two or more dashboards built on the marts |
| data-analyst | Three or more dashboards from the duties, a findings page (`learn` or `dashboard` with notes), Data quality (light) |
| bi-developer | The report pages from the duties (`dashboard`, with `look` set to the BI tool), a month-end or KPI pack (`dashboard` with tables), Data quality |
| data-scientist | One model page per use case (`model`), a feature or data explorer, Data quality, a business impact dashboard |
| ml-engineer | Model pages, Pipeline monitor for the scoring job, Data quality on model inputs |

## Duty map

| Duty | Page id | Page type | Wave | Notes |
|---|---|---|---|---|
| D1 | | | 1 | |

<!-- Every duty from the job profile appears: either mapped to a page or marked "not in the preview" with the reason. -->

## Wave log

| Wave | Pages added | check-preview result | Date |
|---|---|---|---|
| 1 | | | |

## Publishing

- Standalone file: `my-kit/preview-standalone.html` (opens in any browser)
- Claude artifact: <!-- "not published" or the link, with the date and who it is shared with -->
