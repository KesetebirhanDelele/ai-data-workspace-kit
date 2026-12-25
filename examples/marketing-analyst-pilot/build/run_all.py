"""Run the whole reference build with one command and keep a log.

    .venv/Scripts/python examples/marketing-analyst-pilot/build/run_all.py

Order: build the database, then compare with the answer key, then the memo, the notebook and the Excel file.
The last three do not depend on each other, so they run at the same time. If a step fails, later steps do not run.
"""
import os
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PY = sys.executable
# JUPYTER_NO_CONFIG: ignore personal Jupyter settings, which may name add-ons that are not installed here.
ENV = {**os.environ, "PYTHONIOENCODING": "utf-8", "JUPYTER_NO_CONFIG": "1"}
STAGES = [
    [("Build and test the database", [PY, HERE / "build.py"])],
    [("Compare with the answer key", ["node", ROOT / "tools" / "compare-totals.js", HERE.parent / "expected-totals.json", HERE / "actuals.json"])],
    [("Findings memo and charts", [PY, HERE / "findings.py"]),
     ("Lead model notebook", [PY, "-m", "nbconvert", "--to", "notebook", "--execute", "--inplace", HERE / "lead_model.ipynb"]),
     ("Excel tie-out", [PY, HERE / "excel_tieout.py"])],
]


def run(step):
    name, cmd = step
    start = time.time()
    p = subprocess.run([str(c) for c in cmd], cwd=ROOT, env=ENV, capture_output=True, text=True, encoding="utf-8", errors="replace")
    return name, p.returncode, time.time() - start, (p.stdout + p.stderr).strip()


log, failed = [f"Run started {datetime.now():%Y-%m-%d %H:%M:%S}"], False
for stage in STAGES:
    with ThreadPoolExecutor() as pool:
        for name, code, seconds, output in pool.map(run, stage):
            line = f"{'PASS' if code == 0 else 'FAIL'}  {name}  ({seconds:.1f} s)"
            print(line)
            log.append(f"\n==== {line}\n{output}")
            if code:
                failed = True
                print(output[-1500:])
    if failed:
        break
log.append("\nResult: " + ("FAILED" if failed else "all steps passed"))
(HERE / "run.log").write_text("\n".join(log) + "\n", encoding="utf-8")
print(("\nStopped at a failure. " if failed else "\nAll steps passed. ") + "Details: examples/marketing-analyst-pilot/build/run.log")
sys.exit(failed)
