"""Step 1 of the reference build: load the practice data into DuckDB, clean it, test it, and match the answer key.

Run from the repository folder:
    .venv/Scripts/python examples/marketing-analyst-pilot/build/build.py

It reads expected-totals.json for row counts and for WHICH figures to compute (label, months, filter).
It never copies a figure's value: every figure is computed with SQL on the marts.
"""
import json
import re
import sys
from pathlib import Path

import duckdb

sys.stdout.reconfigure(encoding="utf-8")
HERE = Path(__file__).resolve().parent
KIT = HERE.parent
DATA = KIT / "data"
EXPECTED = json.loads((KIT / "expected-totals.json").read_text(encoding="utf-8"))
if not (DATA / "fact_ad_daily.csv").exists():
    sys.exit("No CSV files found. Run: node tools/export-kit.js")

con = duckdb.connect(str(HERE / "warehouse.duckdb"))
problems = []

print("1. Build the layers")
for name in ["01_raw.sql", "02_staging.sql", "03_marts.sql"]:
    con.execute((HERE / "sql" / name).read_text(encoding="utf-8").replace("{data}", DATA.as_posix()))
    print(f"   built {name}")

print("\n2. Row counts, raw tables against the answer key")
for table, want in EXPECTED["rowCounts"].items():
    got = con.execute(f"select count(*) from raw.{table}").fetchone()[0]
    print(f"   {'PASS' if got == want else 'FAIL'}  {table:20} {got:>9,}")
    if got != want:
        problems.append(f"row count of {table}: {got}, expected {want}")

print("\n3. Data quality tests (rows that break the rule)")
for block in re.split(r"^-- name: ", (HERE / "sql" / "04_tests.sql").read_text(encoding="utf-8"), flags=re.M)[1:]:
    title, sql = block.split("\n", 1)
    title, want = title.split(" | expect ")
    got = len(con.execute(sql).fetchall())
    print(f"   {'PASS' if got == int(want) else 'FAIL'}  {got:>4} (expected {want.strip()})  {title}")
    if got != int(want):
        problems.append(f"{title}: {got} rows, expected {want.strip()}")

# 4. Metric definitions in SQL: (top number, bottom number, multiplier). Each side is (table, column, fixed rule).
AD, WEB, PLAN, SOCIAL = "marts.fact_ad_daily", "marts.fact_web_daily", "marts.fact_media_plan", "marts.fact_social_post"
GOAL = "objective = 'Conversion'"
COMMERCIAL = GOAL + " and client_type = 'Commercial'"
METRICS = {
    "media_spend": ((AD, "spend", "true"), None, 1),
    "budget_pacing": ((AD, "spend", "true"), (PLAN, "planned_spend", "true"), 1),
    "impressions": ((AD, "impressions", "true"), None, 1),
    "cpm": ((AD, "spend", "true"), (AD, "impressions", "true"), 1000),
    "clicks": ((AD, "clicks", "true"), None, 1),
    "ctr": ((AD, "clicks", "true"), (AD, "impressions", "true"), 1),
    "cpc": ((AD, "spend", "true"), (AD, "clicks", "true"), 1),
    "conversions": ((WEB, "conversions", "is_paid"), None, 1),
    "conversion_rate": ((WEB, "conversions", "is_paid"), (WEB, "sessions", "is_paid"), 1),
    "cost_per_conversion": ((AD, "spend", GOAL), (WEB, "conversions", "is_paid and " + GOAL), 1),
    "roas": ((WEB, "conversion_value", "is_paid and " + COMMERCIAL), (AD, "spend", COMMERCIAL), 1),
    "web_sessions": ((WEB, "sessions", "true"), None, 1),
    "web_engagement_rate": ((WEB, "engaged_sessions", "true"), (WEB, "sessions", "true"), 1),
    "social_engagement_rate": ((SOCIAL, "engagements", "true"), (SOCIAL, "impressions", "true"), 1),
    "video_completion_rate": ((AD, "video_completions", "true"), (AD, "video_starts", "true"), 1),
}


def total(side, first, last, flt):
    table, column, rule = side
    sql, args = f"select sum({column}) from {table} where {rule} and month between ? and ?", [first, last]
    for col, val in (flt or {}).items():
        if not re.fullmatch(r"[a-z_]+", col):
            raise ValueError(f"bad filter column {col}")
        sql, args = sql + f" and {col} = ?", args + [val]
    v = con.execute(sql, args).fetchone()[0]
    return None if v is None else float(v)


def metric(mid, first, last, flt=None):
    """Divide totals, never average rates. No bottom number means a blank answer, not zero."""
    top, bottom, scale = METRICS[mid]
    t = total(top, first, last, flt)
    if bottom is None:
        return t
    b = total(bottom, first, last, flt)
    return None if t is None or not b else t / b * scale


print("\n4. Figures computed from the marts")
figures = []
for f in EXPECTED["figures"]:
    v = metric(f["metric"], f["firstMonth"], f["lastMonth"], f["filter"])
    figures.append({"label": f["label"], "period": f["period"], "filter": f["filter"], "value": round(v, 4)})
    # compare-totals.js allows a gap of 1 on small dollar figures and ratios, so check to 4 decimals here as well.
    if abs(round(v, 4) - f["value"]) > 0.00011:
        problems.append(f"{f['label']}: {v:.4f}, expected {f['value']}")
    print(f"   {f['label']:36} {f['period']:18} {', '.join((f['filter'] or {}).values()):14} {v:>18,.4f}")

blank = metric("roas", "2025-10", "2026-09", {"client_type": "Government"})
print(f"   {'PASS' if blank is None else 'FAIL'}  return on ad spend is blank for government clients")
if blank is not None:
    problems.append("roas is not blank for government clients")

(HERE / "actuals.json").write_text(
    json.dumps({"source": "DuckDB marts, examples/marketing-analyst-pilot/build/build.py", "figures": figures}, indent=2) + "\n", encoding="utf-8")
con.close()
if problems:
    sys.exit("\nPROBLEMS\n  " + "\n  ".join(problems))
print("\nAll checks passed. Wrote actuals.json. Next: node tools/compare-totals.js")
