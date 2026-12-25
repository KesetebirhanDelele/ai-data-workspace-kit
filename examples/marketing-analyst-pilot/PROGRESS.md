# Kit progress
| Stage | Status | Date | Notes |
|---|---|---|---|
| 1 Starting point | done | 2026-12-24 | Mode: job description. Role: data analyst, secondary BI developer. Stack: DuckDB, SQL, Python, Power BI. |
| 2 Set up the stack | done | 2026-12-24 | All layers on the local route. PASS: DuckDB, notebook, Excel files, Git, Power BI tools (example model, read-only). |
| 3 Primer, playbook, metric dictionary | done | 2026-12-24 | 15 metrics defined. Figures added in stage 7. |
| 4 Practice data | done | 2026-12-24 | Nine tables exported. All checks pass; planted issues at exact counts; 15 of 15 figures matched in DuckDB. |
| 5 Interactive preview | done (waves 1 and 2) | 2026-12-24 | 19 pages, 19-step tour. All pages and data checks pass. Not published. |
| 6 Reference build | done | 2026-12-24 | Database, five-question memo, lead model and Excel check pass; 15 of 15 figures match. Power BI model matches too, with three report pages. Not published. |
| 7 Verification checklist | evidence done; waiting for the student's signature | 2026-12-24 | Evidence filled in; figures added to parts 1 and 3. 15 of 15 match in the database, Excel and Power BI. |
| 8 Wrap-up | done | 2026-12-24 | `README.md` and `08-practice-questions.md` written. |

## Decisions
- 2026-12-24: student accepted all four defaults: lead as data analyst; Power BI for the dashboard; DuckDB on this computer; client mix of 6 government, 4 non-profit, 4 commercial.
- 2026-12-24: `.gitignore` changed, with the student's agreement, so `my-kit/build/` is saved to Git.
- 2026-12-24: kit moved from `my-kit/` to `examples/marketing-analyst-pilot/` so new users start with an empty `my-kit/`. The job posting was anonymised and saved as `job-description/examples/data-analyst-marketing-agency.md`. The Power BI `DataFolder` path is now a placeholder.
- 2026-12-24: student accepted three definitions: GA4 is the official source for conversions; cost per conversion uses only campaigns with a conversion goal; social engagement rate is divided by impressions.

## Open items
- Workspace check: no FAIL. Node.js 20 works for the kit, but some tool connections (for example Tableau) need 22 or later. Python 3.14 works for the kit; dbt may need 3.12.
- Student: tick and sign `07-verification-checklist.md`.
