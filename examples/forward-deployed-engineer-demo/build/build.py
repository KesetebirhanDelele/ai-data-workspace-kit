"""Builds the returns assistant project from the exported files and proves it. Local route, no account, no network.

    node tools/export-kit.js examples/forward-deployed-engineer-demo/preview
    python examples/forward-deployed-engineer-demo/build/build.py                       (your own copy: dev)
    python examples/forward-deployed-engineer-demo/build/build.py --env test            (what release.py reads)
    python examples/forward-deployed-engineer-demo/build/build.py --env test --candidate v1.5

Order: raw files > daily order files > clean tables > the assistant's own database > replay every request >
marts > access > tests > pass marks > figures. Starts from nothing each time. Exit code 1 if any check fails.
Writes build/out/<env>/: one database per role, warehouse.duckdb, actuals.json, checks.json, alerts.md, monitor.json,
steps.jsonl, run_log.json and build.json. Production (out/prod) is only ever written by release.py.
"""
import argparse
import hashlib
import json
import re
import shutil
import sys
import time
from pathlib import Path

try:
    import duckdb
except ImportError:
    sys.exit("DuckDB is not installed. Run: pip install duckdb")

import feeds
import testing
from assistant.agent import handle
from assistant.refunds import RefundService
from assistant.tools import Tools

HERE = Path(__file__).resolve().parent
DATA = HERE.parent / "data"
ap = argparse.ArgumentParser()
ap.add_argument("--env", default="dev", choices=["dev", "test"])
ap.add_argument("--candidate", default="v1.4", help="the version you want to release")
ARGS = ap.parse_args() if __name__ == "__main__" else ap.parse_args([])
OUT = HERE / "out" / ARGS.env
CONFIG = json.loads((HERE / "config.json").read_text(encoding="utf-8"))
CONTRACT = json.loads((HERE / "contracts/orders.json").read_text(encoding="utf-8"))
EXPECTED = json.loads((HERE.parent / "expected-totals.json").read_text(encoding="utf-8"))
ROLES = json.loads((HERE / "security/roles.json").read_text(encoding="utf-8"))
LIMIT, VERSIONS, MARKS = CONFIG["refund_limit"], CONFIG["versions"], CONFIG["pass_marks"]
checks = []


def check(module, name, expected, actual, passed=None):
    ok = bool(expected == actual if passed is None else passed)
    checks.append({"module": module, "check": name, "expected": expected, "actual": actual, "pass": ok})
    print(f"  {'PASS' if ok else 'FAIL'}  {module.ljust(5)} {name}: {actual}" + ("" if ok else f"  (expected {expected})"))


def run_sql(db, name):
    db.execute((HERE / "sql" / name).read_text(encoding="utf-8").replace("{data}", DATA.as_posix()).replace("{limit}", str(LIMIT)))


def source_hash():
    """Changes when any build file changes, so release.py can tell that a test result is out of date."""
    files = sorted(p for p in HERE.rglob("*") if p.suffix in (".py", ".sql", ".json") and "out" not in p.relative_to(HERE).parts)
    return hashlib.sha256(b"".join(p.read_bytes().replace(b"\r\n", b"\n") for p in files)).hexdigest()


def role_db(db, role):
    """One read-only file per role, holding only what roles.json lists."""
    path = OUT / f"{role}.duckdb"
    db.execute(f"attach '{path.as_posix()}' as r")
    for name, sql in ROLES[role].items():
        db.execute(f"create table r.{name} as {sql}")
    db.execute("detach r")
    return path


def refused(fn):
    try:
        fn()
        return False
    except duckdb.Error:
        return True


def load(db):
    print("\n1. Load")
    run_sql(db, "01_raw.sql")
    wrong = [t for t, n in EXPECTED["rowCounts"].items() if db.execute(f"select count(*) from raw.{t}").fetchone()[0] != n]
    check("Load", "tables with the wrong row count", [], wrong)
    folder = DATA / "incoming"
    stopped = []
    for _, name in feeds.manifest(folder):
        try:
            feeds.match_columns(feeds.read(folder / name)[0], CONTRACT, use_renames=False)
        except feeds.ContractError as e:
            stopped.append(f"{name} ({e})")
    check("M8", "files stopped before the rename was approved", ["orders_2026-09-08.csv (missing: order_date; unknown: ordered_at)"], stopped)
    files = feeds.load(db, folder, CONTRACT)
    count = lambda: db.execute("select count(*) from raw.orders").fetchone()[0]
    first, received = count(), db.execute("select sum(file_rows)::int from raw.load_log").fetchone()[0]
    check("M8", "files loaded with the approved rename", 93, files)
    check("M4", "repeated rows received and not added", 91, received - first)
    check("M4", "second run adds files, rows", [0, 0], [feeds.load(db, folder, CONTRACT), count() - first])
    check("M4", "rows a date-based loader would have lost", 627, feeds.skipped_by_date_loader(folder))
    rebuild = db.execute(f"""select count(*), sum(net_sales::decimal(12,2)) from (select distinct line_id, coalesce(order_date, ordered_at) as d, net_sales
        from read_csv('{(folder / "orders_*.csv").as_posix()}', header = true, all_varchar = true, union_by_name = true))""").fetchone()
    daily = db.execute("select count(*), sum(net_sales::decimal(12,2)) from raw.orders").fetchone()
    check("M4", "rows and net sales, file by file against one full load", [rebuild[0], float(rebuild[1])], [daily[0], float(daily[1])])


def assistant_db(db):
    print("\n2. The assistant's own database")
    run_sql(db, "02_clean.sql")
    run_sql(db, "03_assistant_views.sql")
    path = role_db(db, "returns_assistant_read")
    c = duckdb.connect(str(path), read_only=True)
    tables = [r[0] for r in c.execute("select table_name from information_schema.tables order by 1").fetchall()]
    private = c.execute("select count(*) from information_schema.columns where regexp_matches(column_name, 'customer|email|phone|name|address|region')").fetchone()[0]
    check("M1", "tables the assistant can see", ["clean_message", "order_view", "policy_lookup", "refund_history"], tables)
    check("M1", "customer columns the assistant can see", 0, private)
    check("M1", "reading the customer table is refused", True, refused(lambda: c.execute("select * from dim_customer")))
    check("M1", "changing an order is refused", True, refused(lambda: c.execute("update order_view set amount_paid = 0")))
    check("M1", "paying a refund directly is refused", True, refused(lambda: c.execute("insert into paid_refund values ('x', 1)")))
    store = db.execute("select count(*) from clean.order_line where channel = 'Store'").fetchone()[0]
    seen = db.execute("select count(*) from clean.order_line where channel = 'Store' and line_id in (select line_id from assistant.order_view)").fetchone()[0]
    check("M1", "store order lines hidden, still visible", [store, 0], [store - seen, seen], store > 0 and seen == 0)
    c.close()
    return path


def replay(db, path):
    """Every request the assistant ever saw, decided again with the version used then and the data available on that day."""
    print("\n3. Replay the assistant")
    # Requests where every recorded attempt failed: repeat that failure and see that it stops safely.
    failed = {r[0]: r[1] for r in db.execute("""
        with bad as (select request_id from clean.agent_run group by 1 having count(*) filter (status = 'completed') = 0)
        select r.request_id, max(s.tool) filter (s.status = 'error') from bad join clean.agent_run r using (request_id) join clean.agent_step s using (run_id) group by 1""").fetchall()}
    tools = Tools(path)
    cur = tools.db.execute("select m.* from clean_message m order by request_id")
    names = [c[0] for c in cur.description]
    messages = [dict(zip(names, r)) for r in cur.fetchall()]
    version = dict(db.execute("select request_id, version from clean.request where version is not null").fetchall())
    rows, spans = [], []
    for m in messages:
        rid = m["request_id"]
        tools.down, tools.calls = ({failed[rid]} if rid in failed else set()), []
        d = handle(m, tools, VERSIONS[version[rid]])
        rows.append([rid, d.decision, d.suggestion, d.reason])
        for tool, status in tools.calls:
            spans.append({"gen_ai.operation.name": "execute_tool", "gen_ai.conversation.id": rid, "gen_ai.prompt.version": version[rid], "gen_ai.tool.name": tool, "result": status, **({"error.type": "timeout"} if status == "error" else {})})
    tools.close()
    db.execute("create table out_decision (request_id varchar, decision varchar, suggestion varchar, reason varchar)")
    db.executemany("insert into out_decision values (?,?,?,?)", rows)
    (OUT / "steps.jsonl").write_text("\n".join(json.dumps(s) for s in spans) + "\n", encoding="utf-8")
    run_sql(db, "04_marts.sql")
    one = lambda q: db.execute(q).fetchone()[0]
    check("Agent", "requests replayed", one("select count(*) from clean.request where version is not null"), len(rows))
    check("Agent", "decisions that differ from the history", 0, one("select count(*) from mart.request where version is not null and assistant_decision is distinct from recorded_decision"))
    check("Agent", "suggestions that differ from the history", 0, one("select count(*) from mart.request where version is not null and suggestion is distinct from recorded_suggestion"))
    check("Agent", "agreed answers that differ from the history", 0, one("select count(*) from mart.request where agreed_answer <> recorded_agreed_answer"))
    check("Agent", "system down: requests, all passed to a person", [len(failed)] * 2, [len(failed), one("select count(*) from out_decision where reason = 'System failure' and decision = 'person'")], len(failed) > 0 and one("select count(*) from out_decision where reason = 'System failure' and decision = 'person'") == len(failed))
    check("M4", "live requests hit by the late files", 24, one("select count(*) from mart.request where live = 'Yes' and why_person = 'Order not found' and line_id is not null"))
    wrong_policy = {r[0] for r in db.execute("""
        select request_id from mart.request r join clean.policy t on r.request_date >= t.valid_from and r.request_date < t.valid_to
        where r.version = 'v1.2' and live = 'Yes' and assistant_decision = 'reject' and final_decision = 'approve' and r.policy_version <> t.policy_version
          and r.request_date - r.order_date > case when reason = 'Defective' then t.defective_window_days else t.window_days end""").fetchall()}
    check("M5", "fair June requests refused under the wrong policy", 8, len(wrong_policy))
    fixed = Tools(path)
    again = [handle(m, fixed, VERSIONS["v1.3"]).decision for m in messages if m["request_id"] in wrong_policy]
    check("M5", "those requests decided again by v1.3, still refused", [8, 0], [len(again), again.count("reject")])
    fixed.close()
    check("M5", "policy versions that are current, that overlap", [1, 0], [one("select count(*) from clean.policy where is_current"),
          one("select count(*) from clean.policy a join clean.policy b on a.policy_version < b.policy_version and a.valid_from < b.valid_to and b.valid_from < a.valid_to")])
    # Expected values come from two columns in the export that this build does not otherwise use.
    days = {p[0]: p[1:] for p in db.execute("select policy_version, window_days, defective_window_days from raw.dim_policy").fetchall()}
    now = db.execute("select policy_version from raw.dim_policy where valid_to = '9999-12-31'").fetchone()[0]
    hist = db.execute("select days_since_purchase::int, policy_version, reason from raw.fact_return_request where policy_version <> '' and month between '2025-10' and '2026-09'").fetchall()
    late = lambda pick: sum(d > int(days[pick(p)][r == "Defective"]) for d, p, r in hist)
    check("M5", "requests past the window, Oct 2025 to Sep 2026: policy as was, policy as is", [late(lambda p: p), late(lambda p: now)],
          [one(f"select count(*) from mart.request_window where days > window_{v} and month between '2025-10' and '2026-09'") for v in ("as_was", "as_is")])


def access(db):
    print("\n4. What the other roles see")
    key = {f["metric"]: f["value"] for f in reversed(EXPECTED["figures"])}
    for role, sql, name, want in [
            ("fde_support", "select count(*) from request where month between '2025-10' and '2026-09'", "return requests, 12 months", key["return_requests"]),
            ("finance_read", "select sum(refund_amount) from refund where return_month between '2025-10' and '2026-09'", "refunds processed, 12 months", key["refunds_processed"])]:
        c = duckdb.connect(str(role_db(db, role)), read_only=True)
        check("M1", f"{role} sees {name}", want, float(c.execute(sql).fetchone()[0]))
        check("M1", f"{role} is refused messages and customers", True, refused(lambda: c.execute("select message from request")) and refused(lambda: c.execute("select * from dim_customer")))
        c.close()


def safety(db):
    print("\n5. Paying refunds")
    pay = duckdb.connect()
    service = RefundService(pay, LIMIT)
    calls = db.execute("select refund_key, amount::decimal(12,2) from raw.fact_refund_attempt order by attempt_id").fetchall()
    results = [service.pay(*c) for c in calls]
    keys = len({c[0] for c in calls if c[1] <= LIMIT})
    check("Safe", "refund keys, refunds paid", [keys, keys], [keys, results.count("paid")])
    check("Safe", "every call sent again: extra refunds paid", 0, [service.pay(*c) for c in calls].count("paid"))
    check("Safe", "a refund above the limit", "refused: above the limit", service.pay("test-over-limit", LIMIT + 1))
    pay.close()


def data_tests(db):
    print("\n6. Data tests")
    text = (HERE / "sql/05_tests.sql").read_text(encoding="utf-8").replace("{limit}", str(LIMIT))
    for name, expect, sql in re.findall(r"-- name: (.+?) \| expect: (\d+)\n(.+?);", text, re.S):
        check("Data", name, int(expect), len(db.execute(sql).fetchall()))


def pass_marks(db):
    print("\n7. Test cases and pass marks")
    theirs = {(v, c): d for v, c, d in db.execute("select version, case_id, decision from raw.test_result").fetchall()}
    differ, result = 0, {}
    for v, cfg in VERSIONS.items():
        rows = testing.run_cases(db, cfg)
        differ += sum(theirs[(v, c)] != d for c, d, _ in rows)
        result[v] = testing.score(rows)
        print(f"        {v}  accuracy {result[v]['accuracy']:.1%}, wrong approvals {result[v]['wrong_approval']:.1%}, wrong rejections {result[v]['wrong_rejection']:.1%}  {'passes' if not testing.misses(result[v], MARKS) else 'fails'}")
    check("Test", "answers that differ from the console, all six versions", 0, differ)
    check("M2", f"pass marks missed by {ARGS.candidate}, the version to release", [], testing.misses(result[ARGS.candidate], MARKS))
    check("M5", "v1.2 passes test set A, passes all cases", [True, False], [not testing.misses(testing.score(testing.run_cases(db, VERSIONS["v1.2"], "A")), MARKS), not testing.misses(result["v1.2"], MARKS)])
    return result["v1.4"]


def monitors(db):
    print("\n8. Monitors")
    alerts = feeds.monitor(db, DATA / "incoming", CONTRACT)
    who = {"Late file": "Ask the owner of the export job. Tell service agents.", "Odd size": "Ask whether the file is complete.", "Repeated file": "Nothing to fix. Check totals did not move.",
           "Changed column": "Ask the owner if it was planned, then review a mapping.", "System failing": "Call the owner of that system. Requests go to people."}
    (OUT / "alerts.md").write_text("# Alerts\n\n| Day | Alert | Detail | First step |\n|---|---|---|---|\n" + "".join(f"| {d} | {k} | {m} | {who[k]} |\n" for d, k, m in alerts), encoding="utf-8")
    files = [{"file": n, "arrived": str(a), "status": "pass"} for a, n in feeds.manifest(DATA / "incoming")]
    late = {m[11:21] for _, k, m in alerts if k == "Late file"}
    for f in files:
        kind = next((k for _, k, m in alerts if k != "Late file" and m.startswith(f["file"])), "Late file" if f["file"][7:17] in late and "resend" not in f["file"] else None)
        if kind:
            f.update(status="fail" if kind == "Changed column" else "warn", why=kind)
    (OUT / "monitor.json").write_text(json.dumps(files, indent=2), encoding="utf-8")
    check("M7", "files by status", {"pass": 84, "warn": 8, "fail": 1}, {k: sum(f["status"] == k for f in files) for k in ("pass", "warn", "fail")})
    normal = [r[0] for r in db.execute("select file_rows from raw.load_log where source_file not like '%resend%' order by source_file limit 14").fetchall()]
    check("M7", "size check: a normal file passes, one cut to a tenth is caught", [True, False], [feeds.size_ok(normal[-1], normal), feeds.size_ok(normal[-1] // 10, normal)])
    kinds = {k: sum(a[1] == k for a in alerts) for k in who}
    check("M7", "alerts by type", {"Late file": 7, "Odd size": 0, "Repeated file": 1, "Changed column": 1, "System failing": 3}, kinds)
    check("M7", "failing system and days", ["2026-09-14", "2026-09-15", "2026-09-16"], [a[0] for a in alerts if a[1] == "System failing" and a[2].startswith("Refund history")])


def figures(db, test):
    print("\n9. Figures")
    one = lambda q: float(db.execute(q).fetchone()[0])
    year = "between '2025-10' and '2026-09'"
    minutes = lambda m: one(f"select sum(staff_minutes) / count(*) from mart.request where completed_month = '{m}'")
    benefit = 0
    for m in CONFIG["full_use_months"]:
        before = minutes(f"{int(m[:4]) - 1}{m[4:]}")
        benefit += (before - minutes(m)) * one(f"select count(*) from mart.request where completed_month = '{m}'") * CONFIG["staff_cost_per_minute"]
        benefit -= one(f"select sum(cost_cents) / 100 from clean.agent_run where live = 'Yes' and month = '{m}'")
    # Same order as the answer key.
    values = [
        one(f"select count(distinct request_id) from mart.request where month {year}"),
        one("select count(distinct request_id) from mart.request where month = '2026-09'"),
        one(f"select avg((decided_by = 'Assistant')::int) from mart.request where live = 'Yes' and month {year}"),
        one(f"select avg((decided_by = 'Person')::int) from mart.request where live = 'Yes' and month {year}"),
        one(f"select avg((final_decision <> suggestion)::int) from mart.request where live = 'Yes' and decided_by = 'Person' and suggestion is not null and completed_month {year}"),
        one(f"select sum(greatest(refund_amount - correct_refund, 0)) from mart.refund where return_month {year}"),
        minutes("2026-09"), minutes("2025-09"),
        one(f"select sum(cost_cents) / 100 / count(distinct request_id) from clean.agent_run where live = 'Yes' and month {year}"),
        one(f"select quantile_disc(seconds, 0.95) from clean.agent_run where month {year}"),
        one(f"select avg((status = 'error')::int) from clean.agent_step where kind = 'tool' and month {year}"),
        test["accuracy"], test["wrong_approval"], test["wrong_rejection"], benefit,
        one(f"select sum(net_sales) from clean.order_line where month {year}"),
        one(f"select sum(refund_amount) from clean.returned_line where return_month {year}"),
    ]
    keys = EXPECTED["figures"]
    out = [{"label": k["label"], "period": k["period"], "filter": k["filter"], "value": round(v, 4)} for k, v in zip(keys, values)]
    (OUT / "actuals.json").write_text(json.dumps({"source": f"Local build, {ARGS.env}, DuckDB {duckdb.__version__}", "figures": out}, indent=2), encoding="utf-8")
    check("Key", "figures within 0.0002 of the answer key", len(keys), sum(abs(k["value"] - v) < 2e-4 for k, v in zip(keys, values)), len(keys) == len(values) == sum(abs(k["value"] - v) < 2e-4 for k, v in zip(keys, values)))


def main():
    if not (DATA / "fact_return_request.csv").exists():
        sys.exit("No data yet. Run: node tools/export-kit.js examples/forward-deployed-engineer-demo/preview")
    if ARGS.candidate not in VERSIONS:
        sys.exit(f"Unknown version {ARGS.candidate}. Choose one of: {', '.join(VERSIONS)}")
    t0, log, state = time.time(), [], {}
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    db = duckdb.connect(str(OUT / "warehouse.duckdb"))
    print(f"Environment: {ARGS.env}. Version to release: {ARGS.candidate}.")
    steps = [("load", lambda: load(db)), ("assistant database", lambda: state.update(path=assistant_db(db))), ("replay", lambda: replay(db, state["path"])),
             ("access", lambda: access(db)), ("refund safety", lambda: safety(db)), ("data tests", lambda: data_tests(db)),
             ("pass marks", lambda: state.update(test=pass_marks(db))), ("monitors", lambda: monitors(db)), ("figures", lambda: figures(db, state["test"]))]
    for name, step in steps:
        start = time.time()
        step()
        log.append({"step": name, "seconds": round(time.time() - start, 1), "failed_checks": sum(not c["pass"] for c in checks)})
    db.close()
    bad = sum(not c["pass"] for c in checks)
    for name, data in (("checks", checks), ("run_log", log), ("build", {"env": ARGS.env, "candidate": ARGS.candidate, "checks": len(checks), "failed": bad, "source": source_hash()})):
        (OUT / f"{name}.json").write_text(json.dumps(data, indent=2), encoding="utf-8")
    print(f"\n{len(checks) - bad} of {len(checks)} checks passed in {time.time() - t0:.0f} seconds.")
    return 1 if bad else 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except feeds.ContractError as stop:
        sys.exit(str(stop))
