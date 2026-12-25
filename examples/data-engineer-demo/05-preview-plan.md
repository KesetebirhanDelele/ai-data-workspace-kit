# Interactive preview: page plan

20 pages, built on the engine in `preview-template/js/engine/`. Kit content in `preview/js/kit/`. Bundled into
`preview-standalone.html`. Tour: 15 steps.

## Pages every kit has

Overview, Metric dictionary, Verification, Glossary, Quiz, and the Learn pages (How the platform works; Your role and
on-call; When numbers disagree).

## Pages by role family

Data engineer: Pipeline monitor, Data feeds, Data quality, Lineage (bronze, silver, gold), Releases, Access control,
Query tuning, Semantic model, Data explorer. Three dashboards show what the platform feeds: Trading, Returns, Month-end
sales pack.

## Duty map

| Duty | Page | Module |
|---|---|---|
| Daily pipelines | Pipeline monitor | M7 |
| Incremental loads, late returns, contracts | Data feeds (click a file for its story) | M4, M7, M8 |
| Bronze, silver, gold | Lineage, Data feeds "Rows by layer" | M3 |
| Store history | Trading (as-was and as-is note), How the platform works | M5 |
| Monitoring and on-call | Data quality, Your role and on-call | M7 |
| Access control | Access control | M1 |
| CI/CD and environments | Releases (click PR-47 for the blocked change) | M2 |
| Query tuning and cost | Query tuning | M6 |
| Work with analytics engineers | Semantic model, Metric dictionary, dashboards | none |

## Wave log

| Wave | Date | What | Result |
|---|---|---|---|
| 1 | 2026-12-24 | All 20 pages, 4 new page types in the engine (feeds, access, release, tuning) and 2 new panels (file, change) | Page check 20 of 20 pass |
| 2 | 2026-12-24 | 15-step tour; panel test for the August file, June file and PR-47 | Every tour step finds its highlight; no empty or broken values |

## Publishing

Not published. Open `preview-standalone.html` locally.
