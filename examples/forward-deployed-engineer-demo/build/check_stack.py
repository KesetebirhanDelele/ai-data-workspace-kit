"""Stage 2 connection tests for the Forward Deployed Engineer example (free local route).

    python examples/forward-deployed-engineer-demo/build/check_stack.py

Uses a temporary folder only: no account, no network, nothing left behind. The rows below are tiny test
fixtures, not practice data. Exit code 1 if any test fails.
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

try:
    import duckdb
except ImportError:
    sys.exit("DuckDB is not installed. Run: pip install duckdb")

ROOT = Path(__file__).resolve().parents[3]
ORIGINALS = ["preview-template", "examples/data-engineer-demo", "examples/health-insurance",
             "examples/marketing-analyst-pilot", "examples/retail-demo"]
BROWSERS = ["C:/Program Files/Google/Chrome/Application/chrome.exe",
            "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
            "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
            "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/usr/bin/google-chrome", "/usr/bin/chromium"]


def run(*cmd):
    return subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=90)


def warehouse(tmp):
    got = duckdb.sql("select 42").fetchall()[0][0]
    return got == 42, f"DuckDB {duckdb.__version__} answered {got}"


def csv_types(tmp):
    f = tmp / "orders.csv"
    f.write_text("order_id,month\n000123,2026-09\n", encoding="utf-8")
    row = duckdb.execute("select order_id, month from read_csv(?, header=true, all_varchar=true)", [str(f)]).fetchone()
    return row == ("000123", "2026-09"), f"IDs and months stay as text: {row}"


def policy_as_of(tmp):
    c = duckdb.connect()
    c.execute("create table policy(v varchar, from_d date, to_d date)")
    c.execute("insert into policy values ('v1','2025-01-01','2026-03-01'),('v2','2026-03-01','9999-12-31')")
    got = [c.execute("select v from policy where ?::date >= from_d and ?::date < to_d", [d, d]).fetchall()
           for d in ("2026-02-28", "2026-03-01")]
    c.close()
    return got == [[("v1",)], [("v2",)]], f"day before the change and day of the change: {got}"


def pays_once(tmp):
    c = duckdb.connect()
    c.execute("create table refund(idempotency_key varchar primary key, amount decimal(10,2))")
    for _ in range(3):  # the same request, retried
        c.execute("insert into refund values ('req-1', 25.00) on conflict do nothing")
    n, total = c.execute("select count(*), sum(amount) from refund").fetchone()
    c.close()
    return n == 1 and float(total) == 25.0, f"3 attempts, {n} refund recorded"


def traces(tmp):
    spans = [{"run_id": "r1", "gen_ai.operation.name": "execute_tool", "gen_ai.tool.name": "get_order", "error.type": e}
             for e in (None, None, "timeout", None)]
    f = tmp / "spans.jsonl"
    f.write_text("\n".join(json.dumps(s) for s in spans), encoding="utf-8")
    calls, failed = duckdb.execute(
        'select count(*), count("error.type") from read_json(?, format=\'newline_delimited\')', [str(f)]).fetchone()
    return (calls, failed) == (4, 1), f"{calls} tool calls read, {failed} failure found"


def read_only(tmp):
    db = str(tmp / "w.duckdb")
    c = duckdb.connect(db); c.execute("create table t(x int)"); c.close()
    c = duckdb.connect(db, read_only=True)
    try:
        c.execute("insert into t values (1)")
        return False, "a read-only connection was able to write"
    except duckdb.Error:
        return True, "write refused on a read-only connection"
    finally:
        c.close()


def generator(tmp):
    js = ("require('./preview-template/js/engine/core.js');const a=ENGINE.rng(7),b=ENGINE.rng(7);"
          "const x=[a(),a(),a()],y=[b(),b(),b()];console.log(JSON.stringify(x)===JSON.stringify(y))")
    p = run("node", "-e", js)
    return p.stdout.strip() == "true", "same seed gives the same numbers" if p.returncode == 0 else p.stderr[-200:]


def browser(tmp):
    exe = next((b for b in BROWSERS if Path(b).exists()), None)
    if not exe:
        return False, "no Chrome or Edge found; pages must be checked by hand"
    page = tmp / "t.html"
    page.write_text("<p id=a></p><script>a.textContent='ren'+'dered'</script>", encoding="utf-8")
    p = run(exe, "--headless=new", "--disable-gpu", f"--user-data-dir={tmp / 'profile'}", "--dump-dom", page.as_uri())
    return "rendered" in p.stdout, f"{Path(exe).name} ran a test page"


def originals(tmp):
    changed = run("git", "diff", "--name-only", "main", "--", *ORIGINALS)
    new = run("git", "ls-files", "--others", "--exclude-standard", "--", *ORIGINALS)
    if changed.returncode or new.returncode:
        return False, "could not compare with main: " + (changed.stderr + new.stderr).strip()[-200:]
    files = (changed.stdout + new.stdout).split()
    return not files, "same as the main branch" if not files else "changed: " + ", ".join(files[:5])


TESTS = [("Warehouse answers", warehouse), ("CSV files load with the right types", csv_types),
         ("Policy found by purchase date", policy_as_of), ("A retried refund is recorded once", pays_once),
         ("Agent step records can be queried", traces), ("Read-only access cannot write", read_only),
         ("Data generator is repeatable", generator), ("Browser can render pages", browser),
         ("Original examples unchanged", originals)]

fails = 0
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
    for name, fn in TESTS:
        try:
            ok, detail = fn(Path(t))
        except Exception as e:  # a crash is a failed test, reported with its reason
            ok, detail = False, f"{type(e).__name__}: {e}"
        fails += not ok
        print(f"{'PASS' if ok else 'FAIL'}  {name.ljust(38)} {detail}")
print(f"\n{len(TESTS) - fails} of {len(TESTS)} passed.")
sys.exit(1 if fails else 0)
