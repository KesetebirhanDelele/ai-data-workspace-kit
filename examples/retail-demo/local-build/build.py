"""Local reference build for the Brightline demo kit: DuckDB, no cloud account needed.

Run from the repository folder, after exporting the practice data:
    node tools/export-kit.js preview-template
    pip install duckdb
    python examples/retail-demo/local-build/build.py
    node tools/compare-totals.js preview-template/expected-totals.json examples/retail-demo/local-build/actuals.json

What it does:
  1. Loads the CSV files into a local DuckDB warehouse (RAW), cleans them (STAGING) and builds MARTS.
  2. Runs the data quality tests in sql/04_tests.sql.
  3. Computes every figure the answer key asks for, using SQL on the marts only, and writes actuals.json.
It reads expected-totals.json only to learn WHICH figures to compute (label, months, filter), never their values.
"""
import json
import re
import sys
from pathlib import Path

try:
    import duckdb
except ImportError:
    sys.exit("DuckDB is not installed. Run: pip install duckdb")

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
DATA = ROOT / "preview-template" / "data"
EXPECTED = ROOT / "preview-template" / "expected-totals.json"
if not (DATA / "fact_order_line.csv").exists():
    sys.exit("No CSV files found. Run: node tools/export-kit.js preview-template")

con = duckdb.connect(str(HERE / "warehouse.duckdb"))

# 1. Build the layers
for name in ["01_raw.sql", "02_staging.sql", "03_marts.sql"]:
    sql = (HERE / "sql" / name).read_text(encoding="utf-8").replace("{data}", DATA.as_posix())
    con.execute(sql)
    print(f"built  {name}")
for t in ["raw.fact_order_line", "marts.fact_order_line", "marts.fact_return", "marts.monthly_sales"]:
    print(f"       {t:26} {con.execute(f'select count(*) from {t}').fetchone()[0]:>9,} rows")

# 2. Data quality tests
print("\nData quality tests (failing rows)")
tests = (HERE / "sql" / "04_tests.sql").read_text(encoding="utf-8")
for block in re.split(r"^-- name: ", tests, flags=re.M)[1:]:
    title, sql = block.split("\n", 1)
    n = len(con.execute(sql).fetchall())
    print(f"  {n:>5}  {title.strip()}")

# 3. Answer-key figures, computed from the marts with SQL
def where(first, last, flt, month_col):
    parts = [f"{month_col} between '{first}' and '{last}'"]
    for col, val in (flt or {}).items():
        if not re.fullmatch(r"[a-z_]+", col):
            raise ValueError(f"bad filter column {col}")
        parts.append(f"{col} = '{str(val).replace(chr(39), '')}'")
    return " and ".join(parts)

def one(sql):
    v = con.execute(sql).fetchone()[0]
    return float(v) if v is not None else 0.0

def metric(mid, first, last, flt):
    L = f"from marts.fact_order_line where {where(first, last, flt, 'order_month')}"
    R_fin = f"from marts.fact_return where {where(first, last, flt, 'return_month')}"   # finance basis
    R_coh = f"from marts.fact_return where {where(first, last, flt, 'sale_month')}"     # cohort basis
    net_sales = lambda: one(f"select sum(net_sales) {L}")
    refunds = lambda: one(f"select sum(refund_amount) {R_fin}")
    net_rev = lambda: net_sales() - refunds()
    cogs_net = lambda: one(f"select sum(cogs) {L}") - one(f"select sum(cogs_returned) {R_fin}")
    calc = {
        "gross_sales": lambda: one(f"select sum(gross_sales) {L}"),
        "discounts": lambda: one(f"select sum(discount) {L}"),
        "net_sales": net_sales,
        "refunds_processed": refunds,
        "refunds_by_sale_month": lambda: one(f"select sum(refund_amount) {R_coh}"),
        "net_revenue": net_rev,
        "cogs_net": cogs_net,
        "gross_margin": lambda: net_rev() - cogs_net(),
        "gm_pct": lambda: (net_rev() - cogs_net()) / net_rev(),
        "orders": lambda: one(f"select count(distinct order_id) {L}"),
        "units": lambda: one(f"select sum(qty) {L}"),
        "aov": lambda: net_sales() / one(f"select count(distinct order_id) {L}"),
        "return_rate": lambda: one(f"select sum(refund_amount) {R_coh}") / net_sales(),
        "discount_rate": lambda: one(f"select sum(discount) {L}") / one(f"select sum(gross_sales) {L}"),
        "customers": lambda: one(f"select count(distinct customer_id) {L}"),
    }
    if mid not in calc:
        raise KeyError(f"No SQL written for metric '{mid}' yet")
    return calc[mid]()

expected = json.loads(EXPECTED.read_text(encoding="utf-8"))
figures = []
print("\nFigures computed from the marts")
for f in expected["figures"]:
    v = metric(f["metric"], f["firstMonth"], f["lastMonth"], f.get("filter"))
    figures.append({"label": f["label"], "period": f["period"], "filter": f.get("filter"), "value": round(v, 4)})
    print(f"  {f['label']:34} {f['period']:22} {json.dumps(f.get('filter')) if f.get('filter') else '':24} {v:,.4f}")

out = HERE / "actuals.json"
out.write_text(json.dumps({"source": "DuckDB local build (examples/retail-demo/local-build)", "figures": figures}, indent=2) + "\n", encoding="utf-8")
print(f"\nWrote {out.relative_to(ROOT)}. Now run: node tools/compare-totals.js preview-template/expected-totals.json {out.relative_to(ROOT).as_posix()}")
