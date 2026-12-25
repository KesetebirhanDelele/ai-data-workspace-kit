"""Step 4 of the reference build: an Excel workbook that checks the database a second way.

    .venv/Scripts/python examples/marketing-analyst-pilot/build/excel_tieout.py

The Data sheet is added up from the CSV files with pandas, without using the database. The Tie-out sheet holds
live Excel formulas on that data, next to the database figures from actuals.json.
"""
import json
import sys
from pathlib import Path

import pandas as pd
from openpyxl import Workbook
from openpyxl.formatting.rule import CellIsRule
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

sys.stdout.reconfigure(encoding="utf-8")
HERE = Path(__file__).resolve().parent
DATA = HERE.parent / "data"
read = lambda t, **k: pd.read_csv(DATA / f"{t}.csv", dtype={"month": str}, **k)
KEY = ["month", "client_type", "channel"]

ad = read("fact_ad_daily").drop_duplicates("ad_row_id")
web = read("fact_web_daily")
paid = web[web.campaign_id.notna()]
goal = lambda d: d[d.objective == "Conversion"]
social = read("fact_social_post").assign(channel="Unpaid posts")
social["engagements"] = social[["reactions", "comments", "shares", "saves"]].sum(axis=1)
part = lambda d, cols: d.groupby(KEY)[list(cols)].sum().rename(columns=cols)
data = pd.concat([
    part(ad, {"spend": "Spend", "impressions": "Impressions", "clicks": "Clicks", "video_starts": "Video starts", "video_completions": "Video completions"}),
    part(goal(ad), {"spend": "Spend, conversion goal"}),
    part(read("fact_media_plan"), {"planned_spend": "Planned spend"}),
    part(web, {"sessions": "Sessions", "engaged_sessions": "Engaged sessions"}),
    part(paid, {"sessions": "Paid sessions", "conversions": "Paid conversions"}),
    part(goal(paid), {"conversions": "Conversions, conversion goal", "conversion_value": "Conversion value, conversion goal"}),
    part(social, {"impressions": "Post impressions", "engagements": "Post engagements"}),
], axis=1).fillna(0).round(2).sort_index().reset_index()
data = data.rename(columns={"month": "Month", "client_type": "Client type", "channel": "Channel"})

wb = Workbook()
ws, d = wb.active, wb.create_sheet("Data")
ws.title = "Tie-out"
head, bold = PatternFill("solid", fgColor="1757AC"), Font(bold=True)


def header(sheet, row, labels):
    for c, v in enumerate(labels, 1):
        cell = sheet.cell(row, c, v)
        cell.font, cell.fill = Font(bold=True, color="FFFFFF"), head
        cell.alignment = Alignment(wrap_text=True, vertical="center")


header(d, 1, data.columns)
for row in data.itertuples(index=False):
    d.append(list(row))
d.freeze_panes = "D2"
d.auto_filter.ref = d.dimensions
for i in range(1, len(data.columns) + 1):
    d.column_dimensions[get_column_letter(i)].width = 16
    for cell in d[get_column_letter(i)][1:] if i > 3 else []:
        cell.number_format = "#,##0"
last = len(data) + 1
rng = lambda col: f"Data!${get_column_letter(list(data.columns).index(col) + 1)}$2:${get_column_letter(list(data.columns).index(col) + 1)}${last}"

# metric: top column, bottom column, multiplier, number format, how close it must be
M = {"media_spend": ("Spend", None, 1, "$#,##0.00", 0.01), "budget_pacing": ("Spend", "Planned spend", 1, "0.00%", 0.0001),
     "impressions": ("Impressions", None, 1, "#,##0", 0), "cpm": ("Spend", "Impressions", 1000, "$#,##0.0000", 0.0001),
     "clicks": ("Clicks", None, 1, "#,##0", 0), "ctr": ("Clicks", "Impressions", 1, "0.00%", 0.0001),
     "conversions": ("Paid conversions", None, 1, "#,##0", 0), "conversion_rate": ("Paid conversions", "Paid sessions", 1, "0.00%", 0.0001),
     "cost_per_conversion": ("Spend, conversion goal", "Conversions, conversion goal", 1, "$#,##0.0000", 0.0001),
     "roas": ("Conversion value, conversion goal", "Spend, conversion goal", 1, "0.0000", 0.0001),
     "web_sessions": ("Sessions", None, 1, "#,##0", 0), "web_engagement_rate": ("Engaged sessions", "Sessions", 1, "0.00%", 0.0001),
     "social_engagement_rate": ("Post engagements", "Post impressions", 1, "0.00%", 0.0001),
     "video_completion_rate": ("Video completions", "Video starts", 1, "0.00%", 0.0001)}

ws["A1"] = "Tie-out: Excel against the database"
ws["A1"].font = Font(bold=True, size=14)
ws["A2"] = "Practice data. Larkfield Communications Group is invented. The Excel column is calculated here from the Data sheet; the database column comes from actuals.json."
header(ws, 5, ["Figure", "From month", "To month", "Channel (* = all)", "Client type (* = all)", "Excel", "Database", "Difference", "Allowed", "Result"])
expected = json.loads((HERE.parent / "expected-totals.json").read_text(encoding="utf-8"))["figures"]
actual = json.loads((HERE / "actuals.json").read_text(encoding="utf-8"))["figures"]
assert len(expected) == len(actual)
for r, (f, a) in enumerate(zip(expected, actual), 6):
    assert (f["label"], f["period"], f["filter"]) == (a["label"], a["period"], a["filter"])
    top, bottom, scale, fmt, tol = M[f["metric"]]
    flt = f["filter"] or {}
    assert set(flt) <= {"channel", "client_type"}
    # Months are compared by exact text (SUMPRODUCT), because SUMIFS would try to read "2026-08" as a date.
    ok = (f'({rng("Month")}>=$B{r})*({rng("Month")}<=$C{r})*(($D{r}="*")+({rng("Channel")}=$D{r})>0)'
          f'*(($E{r}="*")+({rng("Client type")}=$E{r})>0)')
    add = lambda col: f"SUMPRODUCT({ok}*{rng(col)})"
    formula = "=" + add(top) + (f"/{add(bottom)}" if bottom else "") + (f"*{scale}" if scale != 1 else "")
    ws.append([f["label"], f["firstMonth"], f["lastMonth"], flt.get("channel", "*"), flt.get("client_type", "*"),
               formula, a["value"], f"=F{r}-G{r}", tol, f'=IF(ROUND(ABS(H{r}),6)<=I{r},"OK","CHECK")'])
    for col in "FG":
        ws[f"{col}{r}"].number_format = fmt
    ws[f"H{r}"].number_format = "0.000000"
end = 5 + len(expected)
ws["A3"] = f'=COUNTIF(J6:J{end},"OK")&" of "&COUNTA(A6:A{end})&" figures agree"'
ws["A3"].font = bold
ws.conditional_formatting.add(f"J6:J{end}", CellIsRule(operator="equal", formula=['"CHECK"'], fill=PatternFill("solid", bgColor="F8C9C9")))
for col, w in zip("ABCDEFGHIJ", (38, 12, 12, 18, 18, 20, 20, 14, 10, 10)):
    ws.column_dimensions[col].width = w
ws.freeze_panes = "B6"
wb.properties.creator = "Larkfield practice kit"
wb.save(HERE / "tie-out.xlsx")
print(f"Wrote tie-out.xlsx: {len(expected)} figures, {len(data):,} data rows.")
