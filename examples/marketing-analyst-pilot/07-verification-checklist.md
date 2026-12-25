# Verification checklist

**Kit:** Larkfield Communications Group (invented), data analyst for marketing and communications · **Data as of:** 30 September 2026 · **Seed:** 20260930 (the fixed number that makes the practice data come out the same every time)

**How to use this page:** the AI assistant prepared the evidence. **Only you tick the boxes.** Change `[ ]` to `[x]` when you have looked at the evidence yourself and could explain it to a manager. Run commands from the repository folder.

## 1. The practice data hangs together

- [ ] `node tools/export-kit.js examples/marketing-analyst-pilot/preview` ends with "All checks passed"
- [ ] Planted issues show their expected counts: 240 repeated ad rows, 21 days of untagged visits, 12 ad rows after the end date, 3 invoices above ad spend
- [ ] The eleven realism checks, R01 to R11, all say PASS

*Evidence: run on 24 December 2026. All passed. The four planted issues show as WARN on purpose.*

## 2. The build reproduces the answer key

```
Answer key: examples\marketing-analyst-pilot\expected-totals.json
Your build: examples\marketing-analyst-pilot\build\actuals.json  (DuckDB marts, examples/marketing-analyst-pilot/build/build.py)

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

- [ ] Every figure matches
- [ ] I can trace one figure from a file to the final page, using the steps below

*Evidence: three separate calculations each match 15 of 15: the database, Excel (recalculated in Excel) and Power BI. The Power BI figures were saved when the model was built; its pages were compared with the database afterwards.*

**Trace: paid social media spend in August 2026**

| Step | Where | Figure |
|---|---|---|
| 1. The file as it arrived | `examples/marketing-analyst-pilot/data/fact_ad_daily.csv` | $405,611.17 |
| 2. Remove the 240 repeated rows (`load_no` = 2) | `examples/marketing-analyst-pilot/build/sql/02_staging.sql` | less $65,458.70 |
| 3. The clean table | `marts.fact_ad_daily` in the database | $340,152.47 |
| 4. The answer key | `examples/marketing-analyst-pilot/expected-totals.json`, second figure | $340,152.47 |
| 5. Excel | `examples/marketing-analyst-pilot/build/tie-out.xlsx`, row 7 | $340,152.47 |

## 3. Tie-outs

| Must agree | Value A | Value B | Result | I checked |
|---|---|---|---|---|
| Ad spend in the files, less repeated rows = database spend, 24 months | $22,804,409.16 less $65,458.70 | $22,738,950.46 | Equal | [ ] |
| Spend by channel added up = total spend, 12 months | $3,657,008.95 + $3,253,260.67 + $2,945,635.36 + $1,936,333.87 | $11,792,238.85 | Equal | [ ] |
| Media spend: Power BI = database, 12 months | $11,792,238.85 | $11,792,238.85 | Equal | [ ] |
| Visits by source added up = all visits, 12 months | 11,483,084 | 11,483,084 | Equal | [ ] |
| Campaign budgets = media plan, 24 months | $23,100,000.16 | $23,100,000.16 | Equal | [ ] |
| Invoices = ad spend, 24 months | $22,748,601.17 | $22,738,950.46 | **Does not agree.** Gap $9,650.71: $7,077.10 on 3 invoices with a likely fee, and $2,573.61 of small differences (each under 1%) on the other 1,073 | [ ] |
| GA4 conversions = ad platform conversions, 12 months | 79,533 | 103,284 | **Should not agree.** Platforms use their own credit rules. GA4 is the official figure | [ ] |

## 4. The planted issues

| Issue | How the build caught it | What should happen next | Owner |
|---|---|---|---|
| One paid social file loaded twice, August 2026 (240 rows, $65,458.70) | Test DQ-01 counts second copies. The staging step keeps only the first copy | Make the load refuse a file it has already loaded. Correct any report that used the higher total | Marketing data specialist |
| Link tags missing for Medistream Clinic Systems, 5 to 25 June 2026 (21 days, 310 conversions without a campaign) | Test DQ-02 flags more than 500 unassigned visits in a day | Fix the tags and set an alert. Explain the gap to the client. Do not add the conversions back without the director of analytics agreeing | Web team, then account director |
| Ads ran for 4 days after a campaign ended, 17 to 20 August 2026 (12 rows, $1,554.04) | Test DQ-03 compares each ad date with the campaign's end date | Ask who approved it. Tell the account director. Set end dates in the ad platform | Media director |
| 3 invoices more than 1% above ad spend ($7,077.10 in total) | Test DQ-04 matches invoices to spend by client, channel and month | Ask for a breakdown before paying. A fee mixed in is likely, not proven | Finance |

- [ ] I can explain each issue, and why the official figures remove the first one but keep the other three

*Hint: repeated rows are not real. The other three are real records.*

## 5. Before anyone else sees this

| Check | What the assistant found | I checked |
|---|---|---|
| Every report page states its period | Yes, on all three Power BI pages | [ ] |
| Recent, unfinished figures are labelled | Yes. Cost per qualified lead stops at July 2026, and the page says so | [ ] |
| Return on ad spend is blank for government clients | Yes, blank and not zero | [ ] |
| Choosing an age band blanks the conversion columns | Tested in the model. **Not clicked on the page** | [ ] |
| Filters on the three pages work, and all are reset to "All" | Reset. **Not clicked through by a person** | [ ] |
| Preview: guided tour, filters and quiz work | Pages load. **Not clicked through by a person** | [ ] |
| No real client data or passwords in the kit | A search of the saved kit files found no email addresses or passwords. All names are invented | [ ] |
| No personal details in the files | **To fix before sharing.** The Power BI project holds a folder path with your Windows user name (`DataFolder` setting) | [ ] |
| The real employer is not named | The kit does not name it. **The pasted job posting in `job-description/` does.** Decide before you push to GitHub | [ ] |
| The findings memo stays internal | It names several clients, so it must not go to any of them | [ ] |
| The date of the data is shown, and a refresh plan exists | Dates are shown. **There is no refresh schedule**; practice data does not change | [ ] |
| Someone else could rerun the build from `06-reference-build.md` | **Untested** on a second computer | [ ] |

## 6. Questions I can now answer

1. **Media director: where should the next dollar go?** Test moving 20% of paid social conversion budget to paid search. In September 2026 a conversion cost $149 on paid social and $59 on paid search. *Findings memo, section 1.*
2. **Account director: are we on budget?** Spend was 98.3% of plan in total, but 7 of 61 finished campaigns missed their budget by more than 10%. *Findings memo, section 2.*
3. **Finance: do the invoices match?** All but 3 of 1,076 do. Those 3 are $7,077.10 too high. *Findings memo, section 3.*
4. **Social media manager: what should we post more of?** Stories and videos. Story posts got 4.6 reactions, comments, shares and saves for every 100 showings; promotions got 2.1. *Findings memo, section 4.*
5. **Web team: did Medistream's ads stop working in June?** No. Link tags were missing for 21 days, so 310 conversions lost their credit. *Findings memo, section 5.*

- [ ] I can answer all five without reading

## Sign-off

I have checked each ticked line myself and can explain it.

Name: ______________________ Date: ______________
