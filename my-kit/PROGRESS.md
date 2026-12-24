# Kit progress
| Stage | Status | Date | Notes |
|---|---|---|---|
| 1 Starting point | done | 2026-12-24 | Mode: job description. Role: data analyst, secondary BI developer. Stack: DuckDB, SQL, Python, Power BI. |
| 2 Set up the stack | done | 2026-12-24 | All layers on the local route. PASS: DuckDB, notebook, Excel files, Git, Power BI tools (example model, read-only). |

## Decisions
- 2026-12-24: student accepted all four defaults: lead as data analyst; Power BI for the dashboard; DuckDB on this computer; client mix of 6 government, 4 non-profit, 4 commercial.
- 2026-12-24: `.gitignore` changed, with the student's agreement, so `my-kit/build/` is saved to Git.

## Open items
- Workspace check: no FAIL. Node.js 20 works for the kit, but some tool connections (for example Tableau) need 22 or later. Python 3.14 works for the kit; dbt may need 3.12.
- Before stage 6: student checks the Power BI project (.pbip) save option, and opens a new Power BI file for this kit.
