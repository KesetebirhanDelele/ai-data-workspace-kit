"""Promote the test environment to production (M2), only if every check in the test build passed.

    python examples/data-engineer-demo/build/promote.py

Reads build/out/test/checks.json and build/out/test/build.json. If any check failed, it refuses and exits with code 1,
so a CI job or a person cannot release a broken build by accident. Every attempt is recorded in build/out/releases.json.
"""
import json
import shutil
import sys
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
WH, OUT = HERE / "warehouse", HERE / "out"
test_dir = OUT / "test"
if not (test_dir / "checks.json").exists():
    sys.exit("No test build found. Run: python examples/data-engineer-demo/build/build.py --env test")

checks = json.loads((test_dir / "checks.json").read_text(encoding="utf-8"))
meta = json.loads((test_dir / "build.json").read_text(encoding="utf-8"))
failed = [c for c in checks if not c["pass"]]
log_path = OUT / "releases.json"
log = json.loads(log_path.read_text(encoding="utf-8")) if log_path.exists() else []
entry = {"at": datetime.now().isoformat(timespec="seconds"), "from": "test", "to": "prod", "change": meta.get("change"),
         "test_built_at": meta.get("built_at"), "checks": f"{len(checks) - len(failed)} of {len(checks)} pass"}

if failed:
    entry["result"] = "refused"
    entry["failed"] = [f"{c['module']} {c['check']}" for c in failed]
    log.append(entry)
    log_path.write_text(json.dumps(log, indent=2) + "\n", encoding="utf-8")
    print(f"REFUSED: {len(failed)} check(s) failed in test, so production is unchanged.")
    for c in failed:
        print(f"  FAIL  {c['module']} {c['check']}  (expected {c['expected']}; got {c['actual']})")
    sys.exit(1)

for name in ["test.duckdb", "test_analyst.duckdb"]:
    shutil.copyfile(WH / name, WH / name.replace("test", "prod"))
entry["result"] = "promoted"
log.append(entry)
log_path.write_text(json.dumps(log, indent=2) + "\n", encoding="utf-8")
print(f"PROMOTED: test build of {meta.get('built_at')} ({entry['checks']}) is now production.")
