# Larkfield starter kit: Data Analyst, Marketing and Communications

A practice version of a real job. It has the business background, the data, the dashboards and the checks a new analyst would meet in the first weeks. **Larkfield Communications Group, its clients and all figures are invented.**

This is a worked example: the first full run of `BUILD-KIT.md`, all 8 stages, on a real job posting. The posting, with the employer's name, location and salary removed, is in [job-description/examples/data-analyst-marketing-agency.md](../../job-description/examples/data-analyst-marketing-agency.md). Your own kit goes in `my-kit/`, not here.

- **Role:** data analyst at a marketing agency with government, non-profit and commercial clients. Some dashboard-building work too.
- **Tools:** DuckDB (a database in one file), SQL, Python, Power BI Desktop, Excel. Everything runs on your computer and is free, except Excel, which needs a licence.
- **Data:** October 2024 to September 2026, as of 30 September 2026.

## Start here

1. Open `examples/marketing-analyst-pilot/preview-standalone.html` in any browser. Double-click the file; no internet or installation is needed.
2. Press **Guided tour** and follow it to the end (19 steps).
3. Read the [business primer](01-business-primer.md), then the [role playbook](02-role-playbook.md).
4. Read the [findings memo](build/findings-memo.md). It shows what finished work looks like.
5. Practise with the [10 stakeholder questions](08-practice-questions.md).

## What is in the kit

| Part | File | Use it to |
|---|---|---|
| Job profile | [00-job-profile.md](00-job-profile.md) | See the duties and where each one is covered |
| 1 Business primer | [01-business-primer.md](01-business-primer.md) | Learn how an agency works and makes money |
| 2 Role playbook | [02-role-playbook.md](02-role-playbook.md) | See a normal day, week and month end |
| 3 Metric dictionary | [03-metric-dictionary.md](03-metric-dictionary.md) | Look up 15 metrics and their traps |
| 4 Practice data | [04-practice-data.md](04-practice-data.md) | Understand the tables and the planted problems |
| 5 Preview | [05-preview-plan.md](05-preview-plan.md) | See how the 19 preview pages were planned |
| 6 Reference build | [06-reference-build.md](06-reference-build.md) | Rebuild everything, step by step |
| 7 Verification checklist | [07-verification-checklist.md](07-verification-checklist.md) | Prove the numbers are right, then sign |
| Practice questions | [08-practice-questions.md](08-practice-questions.md) | Rehearse a stakeholder meeting |
| Setup | [SETUP-STACK.md](SETUP-STACK.md) | Install the tools |
| Progress | [PROGRESS.md](PROGRESS.md) | See the status and decisions |

## Open the Power BI report

Open `examples/marketing-analyst-pilot/build/powerbi/Larkfield.pbip` in Power BI Desktop. It has three pages: Campaign performance, Audience and region, Return on investment. If they are empty, click **Refresh**.

On another computer, or in another folder, the report will not find its data at first. Run steps 1 and 2 below, then:

```
.venv\Scripts\python examples\marketing-analyst-pilot\build\make_powerbi.py --force
.venv\Scripts\python examples\marketing-analyst-pilot\build\make_report.py --force
```

The first script creates the tables Power BI reads and sets the folder path for that computer. The saved copy holds a placeholder, `<YOUR-REPOSITORY-FOLDER>`, until you run it. The second adds the pages. **Both replace any changes you made in Power BI.** These steps are untested on a second computer.

## Run the build and the checks again

Set up the tools first with [SETUP-STACK.md](SETUP-STACK.md). Run these in PowerShell, from the repository folder. Close `tie-out.xlsx` in Excel before step 2.

| Step | Command | You should see |
|---|---|---|
| 1. Create the data | `node tools/export-kit.js examples/marketing-analyst-pilot/preview` | All checks passed |
| 2. Build and test | `.venv\Scripts\python examples\marketing-analyst-pilot\build\run_all.py` | Five lines that say PASS |
| 3. Compare with the answer key | `node tools/compare-totals.js examples/marketing-analyst-pilot/expected-totals.json examples/marketing-analyst-pilot/build/actuals.json` | 15 of 15 figures match |
| 4. Check the preview | `node tools/check-preview.js examples/marketing-analyst-pilot/preview` | All pages render |

The [reference build](06-reference-build.md) explains each step and what to do if one fails.

## Open items

- **The checklist is not signed.** Only the student can tick and sign it.
- **Before sharing on GitHub:** the Power BI `DataFolder` setting holds a path with the student's Windows user name. The job posting in `job-description/` names the real employer.
- **Not clicked through by a person:** the report filters, and the preview's tour, filters and quiz.
- **Not tested on a second computer.**
- **Not verified:** business facts written from general knowledge. Each is listed under "Confirm with your manager" in parts 1 and 3.
- **Not published:** the preview and the Power BI report exist only on the student's computer.
