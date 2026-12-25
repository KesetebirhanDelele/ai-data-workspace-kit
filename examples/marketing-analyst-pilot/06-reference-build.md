# Reference build

**Status:** database, findings memo, lead model, Excel check, Power BI model and three Power BI report pages are built and pass.

**Route per layer:** everything runs on this computer, at no cost.

| Layer | Tool | Route |
|---|---|---|
| Database | DuckDB (a database in one file) and SQL | local |
| Analysis and model | Python | local |
| Check | Excel | local |
| Dashboard | Power BI Desktop | local |

## What was built

| Component | Tool | File in `examples/marketing-analyst-pilot/build/` | Built by |
|---|---|---|---|
| Database in three layers, with 11 tests | SQL | `sql/01_raw.sql` to `sql/04_tests.sql`, run by `build.py` | AI assistant |
| Queries for five stakeholder questions | SQL | `sql/05_questions.sql` | AI assistant |
| Findings memo with three charts | Python | `findings.py` writes `findings-memo.md` and `charts/` | AI assistant |
| Lead score model | Python notebook | `lead_model.ipynb` writes `model-card.md` | AI assistant |
| Second check of every figure | Excel | `excel_tieout.py` writes `tie-out.xlsx` | AI assistant |
| One command to run it all, with a log | Python | `run_all.py` writes `run.log` | AI assistant |
| Semantic model: 10 tables, 21 joins, 26 measures | Power BI | `make_powerbi.py` writes `powerbi/Larkfield.pbip` | AI assistant |
| Three report pages, 29 visuals | Power BI | `make_report.py` writes the pages into `powerbi/` | AI assistant |

## Architecture

```mermaid
flowchart LR
  A[CSV files<br/>examples/marketing-analyst-pilot/data] --> B[raw<br/>text, unchanged]
  B --> C[staging<br/>types fixed, repeats removed]
  C --> D[marts<br/>tables for reports]
  D --> E[Findings memo]
  D --> F[Lead model]
  D --> G[actuals.json]
  A --> H[Excel tie-out]
  G --> H
  D --> I[Power BI model]
  I --> J[Report pages]
```

The Excel check adds up the CSV files itself. It does not use the database, so a mistake in the SQL would show as a difference.

## How to run it from scratch

Run these from the repository folder, in PowerShell.

1. Create the practice data: `node tools/export-kit.js examples/marketing-analyst-pilot/preview`
2. Close `tie-out.xlsx` if it is open in Excel; the run cannot replace an open file. Then run everything: `.venv\Scripts\python examples\marketing-analyst-pilot\build\run_all.py` (about 25 seconds)
3. Read `examples/marketing-analyst-pilot/build/findings-memo.md` and `examples/marketing-analyst-pilot/build/model-card.md`.
4. Open `examples/marketing-analyst-pilot/build/tie-out.xlsx` in Excel. Cell A3 should say "15 of 15 figures agree".

5. Open `examples/marketing-analyst-pilot/build/powerbi/Larkfield.pbip` in Power BI Desktop and click **Refresh**. It has three pages: Campaign performance, Audience and region, Return on investment.

If the project folder is missing, or you want to start it again, close Power BI Desktop and run both scripts in this order:

```
.venv\Scripts\python examples\marketing-analyst-pilot\build\make_powerbi.py --force
.venv\Scripts\python examples\marketing-analyst-pilot\build\make_report.py --force
```

**`--force` deletes your own changes to the model and pages.** The two scripts are not part of `run_all.py` for that reason. Always run the second after the first, because the first one removes the pages.

If a step fails, the run stops. The reason is in `examples/marketing-analyst-pilot/build/run.log`. If the message says the database file is in use, close any other program that has `warehouse.duckdb` open.

## Checks along the way

| Step | Check | Expected | Result |
|---|---|---|---|
| Load | Row count of 10 tables | Same as `expected-totals.json` | PASS, 10 of 10 |
| Transform | Four planted issues | 240, 21, 12 and 3 rows | PASS, exact |
| Transform | Seven other data tests | 0 rows each | PASS |
| Output | `compare-totals.js` | All figures match | PASS, 15 of 15 |
| Output | Same figures to 4 decimals, in `build.py` | All match | PASS |
| Output | Excel formulas, recalculated in Excel | 15 of 15 agree | PASS |
| Output | Return on ad spend for government clients | Blank, not zero | PASS |
| Power BI | 15 answer-key figures, to 4 decimals | All match | PASS after one fix (see below) |
| Power BI | Six measures for each paid channel, against DuckDB | All match | PASS |
| Power BI | Filter by age band | Measures without ages go blank | PASS |
| Report pages | Validator, then a picture of each page checked by eye | No errors, nothing cut off | PASS, 0 errors. 2 warnings: the newest file formats are not published yet, so those files were not fully checked |
| Report pages | Every table and chart figure, against DuckDB | All match | PASS, compared by eye |
| Report pages | Rebuild from nothing in another folder | Same pages and measures | PASS. The rebuilt copy was not opened in Power BI |
| Model | Beats the simple rule on later leads | Yes | PASS, 0.744 against 0.658 |

The model score is AUC (area under the curve): 0.5 is guessing and 1.0 is perfect.

## Answer key comparison

```
Answer key: examples/marketing-analyst-pilot/expected-totals.json
Your build: examples/marketing-analyst-pilot/build/actuals.json  (DuckDB marts, examples/marketing-analyst-pilot/build/build.py)

PASS  Media spend · Oct 25 to Sep 26  expected 11792238.85  got 11792238.85
PASS  Media spend, repeated rows removed · Aug 2026 · channel=Paid social  expected 340152.47  got 340152.47
PASS  Budget pacing · Oct 25 to Sep 26  expected 0.9827  got 0.9827
PASS  Impressions · Oct 25 to Sep 26  expected 966573755  got 966573755
PASS  Cost per 1,000 impressions · Oct 25 to Sep 26 · channel=Online video  expected 15.8892  got 15.8892
PASS  Clicks · Oct 25 to Sep 26  expected 7134519  got 7134519
PASS  Click-through rate · Oct 25 to Sep 26  expected 0.0074  got 0.0074
PASS  Conversions · Oct 25 to Sep 26  expected 79533  got 79533
PASS  Conversion rate · Oct 25 to Sep 26 · channel=Paid search  expected 0.052  got 0.052
PASS  Cost per conversion · Oct 25 to Sep 26  expected 94.8944  got 94.8944
PASS  Return on ad spend · Oct 25 to Sep 26 · client_type=Commercial  expected 3.8705  got 3.8705
PASS  Website sessions · Oct 25 to Sep 26  expected 11483084  got 11483084
PASS  Website engagement rate · Oct 25 to Sep 26  expected 0.5686  got 0.5686
PASS  Social engagement rate · Oct 25 to Sep 26  expected 0.0321  got 0.0321
PASS  Video completion rate · Oct 25 to Sep 26  expected 0.5418  got 0.5418

15 of 15 figures match; 0 differ; 0 not reported.
```

`compare-totals.js` allows a gap of up to 1 on small dollar figures and on return on ad spend. That is too loose for a figure such as 3.87, so `build.py` also checks every figure to 4 decimals.

## Decisions and differences from the preview

- **The five questions** come from the stakeholder table in the business primer: media director, account director, finance, creative and social team, web team.
- **Finished campaigns only** in the budget question. A running campaign cannot be judged against its full budget.
- **Posts from the last 7 days are left out** when posts are compared. They are still collecting activity.
- **Spend and conversions are added up before they are joined.** Joining daily rows directly would repeat rows and inflate both.
- **The memo protects its own wording.** If new data breaks a claim, such as "paid search is steady", the script stops instead of writing a wrong sentence. The recommendations are still a person's judgement.
- **The notebook run ignores personal Jupyter settings.** Old settings on this computer name an add-on that is not installed here.

- **Cost per 1,000 impressions was wrong at first in Power BI:** $15.90 instead of $15.89. Power BI rounded the division to 4 decimals and then multiplied by 1,000. The measure now multiplies first. `compare-totals.js` allows a gap of $1 here and would not have caught it.
- **Measures go blank by age band** when their table has no ages, so nobody reads a total as if it were for one age group.
- **The lead table in Power BI leaves out `sales_calls`,** the leaked column.
- **Click-through rate shows two decimals on the report pages.** With one decimal, two of the three age bands looked the same.
- **The report covers October 2025 to September 2026.** That is a report filter. Remove it to see all 24 months.
- **The folder path** to the data is saved in the model as `DataFolder`. On another computer, change it under Transform data, Edit parameters.

## Cloud resources created

None.

## Untested or incomplete

- **The filters on the report pages** were not clicked through by a person. The measures behind them were tested.
- **Only three pages are in Power BI.** The preview has more, such as social posts and data checks.
- **Fixed wording on the pages.** Notes such as "June 2026 is a little high" do not change if the data changes.
- **Known limit in the model:** posts have no channel or campaign, and invoices have no campaign. Filtering by those does not change their totals. Keep such filters off pages that show posts or invoices.
- **The step-by-step instructions were run on one computer only.** Installing from nothing on a second computer is untested.
- **Memo recommendations** rest on invented data and general knowledge. Confirm with your manager how your team would act on them.
