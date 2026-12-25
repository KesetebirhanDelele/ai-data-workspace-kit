"""Reference build for the Data Platform Engineer test kit: all eight capability modules on the free local route (DuckDB).

Run from the repository folder, after exporting the practice data:
    node tools/export-kit.js examples/data-engineer-demo/preview
    pip install duckdb
    python examples/data-engineer-demo/build/build.py --env test
    python examples/data-engineer-demo/build/promote.py            # test -> production, only if every check passed

Options:
    --env dev|test|prod   which environment to build (M2). Each is its own database file under build/warehouse/.
    --change PR-47        apply the rejected change (refunds by sale month) to show the answer-key check blocking it.
    --no-compare          skip tools/compare-totals.js (it needs Node.js).

What it does, in order:
  1. Bronze (M3): loads order lines and reference tables whole; loads the returns files incrementally (M4), one file at a
     time in arrival order, replaying each night. Every file is checked against its data contract first (M8) and judged by
     the freshness and volume monitors after loading (M7). The load log is the watermark: a loaded file is never loaded again.
  2. Silver (M3): types fixed, re-sent rows removed on return_id, bad rows quarantined.
  3. Gold (M3, M5): star schema, store history (type 2), the monthly sales table, and a month-partitioned copy (M6).
  4. Access (M1): secure view for store managers, an analyst database with gold only, and access tests.
  5. Tests, tuning measurements (M6), module proofs, and every answer-key figure -> build/out/<env>/.
It reads expected-totals.json only to learn WHICH figures to compute, never their values.
"""
import argparse
import csv
import json
import re
import subprocess
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

try:
    import duckdb
except ImportError:
    sys.exit("DuckDB is not installed. Run: pip install duckdb")

ap = argparse.ArgumentParser()
ap.add_argument("--env", default="dev", choices=["dev", "test", "prod"])
ap.add_argument("--change", default=None, help="apply a proposed change, e.g. PR-47")
ap.add_argument("--no-compare", action="store_true")
args = ap.parse_args()

HERE = Path(__file__).resolve().parent
KIT = HERE.parent
ROOT = HERE.parents[2]
DATA, INC = KIT / "data", KIT / "data" / "incoming"
EXPECTED = KIT / "expected-totals.json"
WH = HERE / "warehouse"
OUT = HERE / "out" / args.env
if not (INC / "_manifest.csv").exists():
    sys.exit("No practice data. Run: node tools/export-kit.js examples/data-engineer-demo/preview")
WH.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)

checks, monitor, alerts = [], [], []


def record(module, name, expected, actual, ok):
    checks.append({"module": module, "check": name, "expected": expected, "actual": actual, "pass": bool(ok)})
    print(f"  {'PASS' if ok else 'FAIL'}  {module:3} {name}  (expected {expected}; got {actual})")


# ---------- a fresh database for this environment ----------
DB = WH / f"{args.env}.duckdb"
for p in [DB, Path(str(DB) + ".wal")]:
    if p.exists():
        p.unlink()
con = duckdb.connect(str(DB))
print(f"Building environment '{args.env}' into {DB.relative_to(ROOT)}" + (f" with change {args.change}" if args.change else ""))


def run_sql(name, **subs):
    sql = (HERE / "sql" / name).read_text(encoding="utf-8")
    for k, v in subs.items():
        sql = sql.replace("{" + k + "}", v)
    con.execute(sql)


def one(sql, params=None):
    v = con.execute(sql, params or []).fetchone()[0]
    return float(v) if v is not None else 0.0


# ---------- 1. bronze, with the incremental returns load ----------
run_sql("bronze.sql", data=DATA.as_posix())
contract = json.loads((HERE / "contracts" / "wms_returns.json").read_text(encoding="utf-8"))
manifest = list(csv.DictReader(open(INC / "_manifest.csv", encoding="utf-8")))
arrived = {m["file"]: datetime.strptime(m["arrived"], "%Y-%m-%d %H:%M") for m in manifest}
files = sorted(arrived, key=lambda f: arrived[f])
approvals = {date.fromisoformat(r["approved_on"]) for r in contract["approved_renames"]}
run_dates = sorted({a.date() for a in arrived.values()} | approvals)
month_of = lambda f: (re.search(r"(\d{4}-\d{2})", f) or [None, None])[1]


def validate(cols, run_date):
    """M8: compare a file's columns with the contract, using only renames approved by this run date."""
    renames = {r["from"]: r["to"] for r in contract["approved_renames"] if date.fromisoformat(r["approved_on"]) <= run_date}
    mapped = [renames.get(c, c) for c in cols]
    missing = [c for c in contract["columns"] if c not in mapped]
    unknown = [c for c, m in zip(cols, mapped) if m not in contract["columns"]]
    return mapped, missing, unknown, {c: renames[c] for c in cols if c in renames}


def count_month(m):
    return int(one("select count(distinct return_id) from bronze.wms_returns where strftime(return_date::date, '%Y-%m') = ?", [m]))


def load(file, run_date):
    """Load one returns file into bronze if it is not in the load log yet. Returns loaded, stopped or skipped."""
    if one("select count(*) from bronze._load_log where file = ? and status = 'loaded'", [file]):
        return "skipped"
    path = INC / file
    with open(path, encoding="utf-8") as fh:
        cols = next(csv.reader(fh))
    mapped, missing, unknown, used = validate(cols, run_date)
    if missing or unknown:
        msg = f"Contract stopped {file}: missing column(s) {', '.join(missing) or 'none'}; unknown column(s) {', '.join(unknown) or 'none'}."
        con.execute("insert or replace into bronze._load_log values (?, ?, ?, 'stopped', null, ?)", [file, arrived[file], run_date, msg])
        alerts.append((str(run_date), "Contract", msg))
        print(f"  {run_date}  STOP  {msg}")
        return "stopped"
    src = {m: c for c, m in zip(cols, mapped)}
    select = ", ".join(f'"{src[c]}"' for c in contract["columns"])
    loaded_at = max(arrived[file], datetime.combine(run_date, datetime.min.time()) + timedelta(hours=6))
    con.execute(f"insert into bronze.wms_returns select {select}, ?, ? from read_csv('{path.as_posix()}', header = true, all_varchar = true)", [file, loaded_at])
    n = int(one(f"select count(*) from read_csv('{path.as_posix()}', header = true, all_varchar = true)"))
    note = f"renamed {', '.join(f'{a} -> {b}' for a, b in used.items())} (approved in the contract)" if used else ""
    con.execute("insert or replace into bronze._load_log values (?, ?, ?, 'loaded', ?, ?)", [file, arrived[file], run_date, n, note])
    # M7 monitors: freshness on the first file of a month, volume on the month's running total
    m = month_of(file)
    entry = {"file": file, "run_date": str(run_date), "rows": n, "freshness": "pass", "volume": "pass", "expected": None, "month_total": None}
    if m:
        y, mo = map(int, m.split("-"))
        due = datetime(y + (mo == 12), mo % 12 + 1, 1) - timedelta(hours=1) + timedelta(hours=contract["freshness"]["grace_hours"])
        if not file.endswith("_late.csv") and arrived[file] > due:
            entry["freshness"] = "warn"
            alerts.append((str(run_date), "Freshness", f"{file} arrived {arrived[file]}, due by {due}."))
        prev = [count_month(f"{(y * 12 + mo - 1 - k) // 12}-{(y * 12 + mo - 1 - k) % 12 + 1:02d}") for k in (1, 2, 3)]
        avg = sum(prev) / 3
        lo, hi = round(avg * contract["volume"]["min_ratio"]), round(avg * contract["volume"]["max_ratio"])
        total = count_month(m)
        entry.update(expected=[lo, hi], month_total=total)
        if not lo <= total <= hi:
            entry["volume"] = "warn"
            alerts.append((str(run_date), "Volume", f"{m}: {total} returns after {file}, expected {lo} to {hi}. Ask the warehouse team whether the extract was complete."))
    monitor.append(entry)
    print(f"  {run_date}  load  {file:28} {n:>6} rows  volume {entry['volume']}{'  ' + note if note else ''}")
    return "loaded"


print("\n1. Bronze: nightly replay of the returns files")
outcomes = {}
for rd in run_dates:
    for f in files:
        if arrived[f].date() <= rd and outcomes.get(f) != "loaded":
            r = load(f, rd)
            outcomes.setdefault(f + "#runs", []).append((str(rd), r))
            outcomes[f] = r
load_order = [r[0] for r in con.execute("select file from bronze._load_log where status = 'loaded' order by run_date, arrived").fetchall()]
bronze_rows = int(one("select count(*) from bronze.wms_returns"))
again = load("returns_2026-05.csv", run_dates[-1])   # M4: a rerun of a loaded file must change nothing

# ---------- 2-3. silver and gold ----------
print("\n2-3. Silver and gold")
run_sql("silver.sql")
refund_col = "sale_month" if args.change == "PR-47" else "return_month"
run_sql("gold.sql", refund_month_col=refund_col)
(WH / f"{args.env}_parquet").mkdir(exist_ok=True)
pq = (WH / f"{args.env}_parquet" / "fact_order_line").as_posix()
con.execute(f"copy (select * from gold.fact_order_line) to '{pq}' (format parquet, partition_by (month), overwrite true)")
for t in ["bronze.wms_returns", "silver.returns", "silver.quarantine", "gold.fact_return", "gold.fact_order_line", "gold.monthly_sales"]:
    print(f"  {t:24} {int(one(f'select count(*) from {t}')):>9,} rows")

# ---------- 4. access ----------
run_sql("security.sql")
ANALYST = WH / f"{args.env}_analyst.duckdb"
if ANALYST.exists():
    ANALYST.unlink()
con.execute(f"attach '{ANALYST.as_posix()}' as analyst_db")
con.execute("create schema analyst_db.gold")
for (t,) in con.execute("select table_name from information_schema.tables where table_schema = 'gold' and table_type = 'BASE TABLE'").fetchall():
    con.execute(f"create table analyst_db.gold.{t} as select * from gold.{t}")
con.execute("detach analyst_db")

# ---------- 5a. data quality tests ----------
print("\nData quality tests (failing rows)")
for block in re.split(r"^-- name: ", (HERE / "sql" / "tests.sql").read_text(encoding="utf-8"), flags=re.M)[1:]:
    title, sql = block.split("\n", 1)
    name, exp = [x.strip() for x in title.split("| expect:")]
    n = len(con.execute(sql).fetchall())
    record("DQ" if name.startswith("DQ") else name[:2], name, int(exp), n, n == int(exp))

# ---------- 5b. module proofs ----------
print("\nCapability module proofs")
full = con.execute(f"select count(*), sum(refund_amount::decimal(12,2)) from read_csv('{(DATA / 'fact_return.csv').as_posix()}', header = true, all_varchar = true)").fetchone()
silver = con.execute("select count(*), sum(refund_amount) from silver.returns").fetchone()
record("M3", "bronze keeps every row received; silver removes re-sent rows", "bronze - silver = 25", f"{bronze_rows} - {silver[0]} = {bronze_rows - silver[0]}", bronze_rows - silver[0] == 25)
gold_sql = (HERE / "sql" / "gold.sql").read_text(encoding="utf-8")
record("M3", "gold reads silver only, never bronze", "0 references to bronze", len(re.findall(r"\bbronze\.", re.sub(r"--.*", "", gold_sql))), not re.search(r"\bbronze\.", re.sub(r"--.*", "", gold_sql)))
record("M4", "incremental result equals a full rebuild (rows)", int(full[0]), int(silver[0]), int(full[0]) == int(silver[0]))
record("M4", "incremental result equals a full rebuild (refunds)", float(full[1]), float(silver[1]), abs(float(full[1]) - float(silver[1])) < 0.01)
record("M4", "rerunning a loaded file changes nothing", "skipped", again, again == "skipped" and int(one("select count(*) from bronze.wms_returns")) == bronze_rows)
# naive incremental: keep a row only if its sale month is at or after the latest sale month loaded so far
sale_month = dict(con.execute("select line_id, month from bronze.order_lines").fetchall())
naive_max, missed_rows, missed_amt = "0000-00", 0, 0.0
for i, f in enumerate(load_order):
    with open(INC / f, encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            sm = sale_month[row["line_id"]]
            if i == 0 or sm >= naive_max:
                naive_max = max(naive_max, sm)
            else:
                missed_rows += 1
                missed_amt += float(row.get("refund_amount") or row.get("refund_amt"))
record("M4", "a naive sale-month filter would miss late returns", "more than 0 rows", f"{missed_rows} rows, ${missed_amt:,.2f}", missed_rows > 0)
june = [e for e in monitor if e["file"].startswith("returns_2026-06")]
record("M7", "short June file raises a volume warning", "warn", june[0]["volume"] if june else None, bool(june) and june[0]["volume"] == "warn")
record("M7", "June is inside the expected range after the late file", "pass", june[-1]["volume"] if june else None, len(june) == 2 and june[-1]["volume"] == "pass")
record("M7", "every other file passes freshness and volume", 0, sum(1 for e in monitor if not e["file"].startswith("returns_2026-06") and (e["volume"] != "pass" or e["freshness"] != "pass")), all(e["volume"] == "pass" and e["freshness"] == "pass" for e in monitor if not e["file"].startswith("returns_2026-06")))
aug_runs = outcomes.get("returns_2026-08.csv#runs", [])
record("M8", "renamed column stops the August file on its first run", "stopped, naming refund_amt", aug_runs[0][1] if aug_runs else None, bool(aug_runs) and aug_runs[0][1] == "stopped" and any("refund_amt" in a[2] for a in alerts))
record("M8", "after the approved rename it loads", "loaded on 2026-09-01", f"{aug_runs[-1][1]} on {aug_runs[-1][0]}" if aug_runs else None, bool(aug_runs) and aug_runs[-1] == ("2026-09-01", "loaded"))

# M1 access tests
L12 = ("2025-10", "2026-09")
con.execute("set variable app_user = 'mgr_mountain'")
mtn_secure = one("select sum(net_sales) from gold.v_store_sales_secure where month between ? and ?", list(L12))
mtn_naive = one("select sum(net_sales) from security.v_sales_region_only_rejected where month between ? and ?", list(L12))
record("M1", "region-only policy leaks online sales (why it was rejected)", "more than the secure view", f"${mtn_naive - mtn_secure:,.0f} more", mtn_naive > mtn_secure)
con.execute("set variable app_user = 'mgr_west'")
wrong = int(one("select count(*) from gold.v_store_sales_secure v join gold.dim_store s using (store_id) where s.region <> 'West' or v.channel <> 'Store'"))
record("M1", "West manager sees only West store sales", 0, wrong, wrong == 0 and one("select count(*) from gold.v_store_sales_secure") > 0)
con.execute("set variable app_user = 'nobody'")
record("M1", "an unknown user sees nothing", 0, int(one("select count(*) from gold.v_store_sales_secure")), one("select count(*) from gold.v_store_sales_secure") == 0)
acon = duckdb.connect(str(ANALYST), read_only=True)
try:
    acon.execute("select count(*) from silver.returns").fetchone()
    refused = "allowed"
except duckdb.Error:
    refused = "refused"
gold_ok = acon.execute("select count(*) from gold.fact_return").fetchone()[0] > 0
acon.close()
record("M1", "analyst database: gold readable, silver refused", "refused", refused, refused == "refused" and gold_ok)

# M6 query tuning: rows read, measured by the DuckDB profiler
def scanned(sql):
    prof = OUT / "profile.json"
    con.execute("pragma enable_profiling = 'json'")
    con.execute(f"pragma profiling_output = '{prof.as_posix()}'")
    res = con.execute(sql).fetchall()
    con.execute("pragma disable_profiling")
    return res, json.loads(prof.read_text(encoding="utf-8"))["query"]["total_rows_scanned"]

tuning = []
r1, s1 = scanned("select sum(net_sales) from gold.fact_order_line where strftime(order_date, '%Y-%m') = '2026-09'")
r2, s2 = scanned(f"select sum(net_sales) from read_parquet('{pq}/*/*.parquet', hive_partitioning = true) where month = '2026-09'")
tuning.append({"case": "prune", "before_rows_read": s1, "after_rows_read": s2, "same_result": r1 == r2})
record("M6", "one month: partitioned query reads under a tenth of the rows, same result", "ratio >= 10, same result", f"{s1:,} -> {s2:,}, same={r1 == r2}", r1 == r2 and s1 >= 10 * s2)
r3, s3 = scanned("select month, channel, sum(net_sales) from gold.fact_order_line group by all order by all")
r4, s4 = scanned("select month, channel, sum(net_sales) from gold.monthly_sales group by all order by all")
same = len(r3) == len(r4) and all(a[:2] == b[:2] and abs(float(a[2]) - float(b[2])) < 0.005 for a, b in zip(r3, r4))
tuning.append({"case": "preagg", "before_rows_read": s3, "after_rows_read": s4, "same_result": same})
record("M6", "trend from the monthly table: same result, fewer rows", "same result, fewer rows", f"{s3:,} -> {s4:,}, same={same}", same and s4 < s3)

# ---------- 5c. answer-key figures ----------
def where(first, last, flt, month_col):
    parts = [f"{month_col} between '{first}' and '{last}'"]
    for col, val in (flt or {}).items():
        if not re.fullmatch(r"[a-z_]+", col):
            raise ValueError(f"bad filter column {col}")
        parts.append(f"{col} = '{str(val).replace(chr(39), '')}'")
    return " and ".join(parts)


def metric(mid, label, first, last, flt):
    L = f"from gold.fact_order_line where {where(first, last, flt, 'month')}"
    R_fin = f"from gold.fact_return where {where(first, last, flt, 'return_month')}"
    R_coh = f"from gold.fact_return where {where(first, last, flt, 'sale_month')}"
    MS = f"from gold.monthly_sales where {where(first, last, flt, 'month')}"   # what the dashboards read
    net_sales = lambda: one(f"select sum(net_sales) {L}")
    net_rev = lambda: one(f"select sum(net_revenue) {MS}")
    cogs_net = lambda: one(f"select sum(cogs_net) {MS}")
    calc = {
        "net_sales": net_sales,
        "refunds_processed": lambda: one(f"select sum(refund_amount) {R_fin}"),
        "net_revenue": net_rev,
        "gross_margin": lambda: net_rev() - cogs_net(),
        "gm_pct": lambda: (net_rev() - cogs_net()) / net_rev(),
        "orders": lambda: one(f"select count(distinct order_id) {L}"),
        "units": lambda: one(f"select sum(qty) {L}"),
        "aov": lambda: net_sales() / one(f"select count(distinct order_id) {L}"),
        "return_rate": lambda: one(f"select sum(refund_amount) {R_coh}") / net_sales(),
        "customers": lambda: one(f"select count(distinct customer_id) {L}"),
        "store_sales_mountain_as_was": lambda: one(f"select sum(l.net_sales) from gold.fact_order_line l join gold.dim_store_history h on h.store_id = l.store_id and l.order_date between h.valid_from and h.valid_to where h.region = 'Mountain' and l.channel = 'Store' and l.month between '{first}' and '{last}'"),
        "store_sales_mountain_as_is": lambda: one(f"select sum(l.net_sales) from gold.fact_order_line l join gold.dim_store s using (store_id) where s.region = 'Mountain' and l.channel = 'Store' and l.month between '{first}' and '{last}'"),
        "refunds_missed_naive": lambda: round(missed_amt, 2),
    }
    if label == "What the Mountain store manager sees":   # M1: measured through the secure view, signed in as the manager
        con.execute("set variable app_user = 'mgr_mountain'")
        return one(f"select sum(net_sales) from gold.v_store_sales_secure where month between '{first}' and '{last}'")
    if mid not in calc:
        raise KeyError(f"No SQL written for metric '{mid}' yet")
    return calc[mid]()


expected = json.loads(EXPECTED.read_text(encoding="utf-8"))
figures = []
for f in expected["figures"]:
    v = metric(f["metric"], f["label"], f["firstMonth"], f["lastMonth"], f.get("filter"))
    figures.append({"label": f["label"], "period": f["period"], "filter": f.get("filter"), "value": round(v, 4)})
actuals = OUT / "actuals.json"
actuals.write_text(json.dumps({"source": f"DuckDB local build, environment {args.env}" + (f", change {args.change}" if args.change else ""), "figures": figures}, indent=2) + "\n", encoding="utf-8")

# M2: the answer-key comparison is the gate for promotion
if not args.no_compare:
    print("\nAnswer key comparison (tools/compare-totals.js)")
    res = subprocess.run(["node", str(ROOT / "tools" / "compare-totals.js"), str(EXPECTED), str(actuals)], capture_output=True, text=True)
    out_lines = res.stdout.strip().splitlines() or ["no output"]
    last = next((ln for ln in out_lines if "figures match" in ln), out_lines[-1])
    for line in res.stdout.splitlines():
        if line.startswith("FAIL"):
            print("  " + line)
    record("M2", "answer key matches (compare-totals)", "all figures match", last, res.returncode == 0)

con.close()
(OUT / "checks.json").write_text(json.dumps(checks, indent=2) + "\n", encoding="utf-8")
(OUT / "build.json").write_text(json.dumps({"env": args.env, "change": args.change, "built_at": datetime.now().isoformat(timespec="seconds"), "passed": all(c["pass"] for c in checks)}, indent=2) + "\n", encoding="utf-8")
(OUT / "monitor.json").write_text(json.dumps({"files": monitor, "tuning": tuning, "naive_incremental": {"rows": missed_rows, "refund": round(missed_amt, 2)}}, indent=2) + "\n", encoding="utf-8")
(OUT / "alerts.md").write_text("# Alerts raised during the replay\n\n| Run date | Monitor | Message |\n|---|---|---|\n" + "".join(f"| {a} | {b} | {c} |\n" for a, b, c in alerts), encoding="utf-8")
fails = [c for c in checks if not c["pass"]]
print(f"\n{len(checks) - len(fails)} of {len(checks)} checks pass. Results in {OUT.relative_to(ROOT)}/ (checks.json, actuals.json, monitor.json, alerts.md)")
sys.exit(1 if fails else 0)
