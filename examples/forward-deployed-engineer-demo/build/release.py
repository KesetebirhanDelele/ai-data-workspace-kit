"""Puts a tested build into production, or goes back to the one before.

    python build.py --env test --candidate v1.4     first: build and test it
    python release.py promote                       refuses if any check failed, or the code changed since the test
    python release.py rollback
    python release.py status

Local practice only. "Production" is the folder out/prod. Every attempt is written to out/releases.json.
"""
import json
import shutil
import sys
from datetime import datetime
from pathlib import Path

from build import source_hash

OUT = Path(__file__).resolve().parent / "out"
TEST, PROD, BEFORE, LOG = OUT / "test", OUT / "prod", OUT / "prod_before", OUT / "releases.json"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def live(folder=PROD):
    return read(folder / "build.json")["candidate"] if (folder / "build.json").exists() else None


def main(cmd):
    log, code, entry = read(LOG) if LOG.exists() else [], 0, None
    if cmd == "promote":
        if not (TEST / "build.json").exists():
            sys.exit("No finished test build. Run: python build.py --env test --candidate v1.4")
        b = read(TEST / "build.json")
        why = [f"{c['module']} {c['check']}: {c['actual']}" for c in read(TEST / "checks.json") if not c["pass"]]
        if b["source"] != source_hash():
            why.append("the build files changed after this test. Build again.")
        entry = {"action": "promote", "version": b["candidate"], "checks": f"{b['checks'] - b['failed']} of {b['checks']}", "result": "refused" if why else "live", "why": why}
        if why:
            print(f"REFUSED {b['candidate']}. {live() or 'Nothing'} stays live.\n  " + "\n  ".join(why))
            code = 1
        else:
            if BEFORE.exists():
                shutil.rmtree(BEFORE)
            if PROD.exists():
                PROD.rename(BEFORE)
            shutil.copytree(TEST, PROD)
            print(f"LIVE: {b['candidate']}. Before: {live(BEFORE) or 'nothing'}.")
    elif cmd == "rollback":
        if not BEFORE.exists():
            sys.exit("There is no earlier release to go back to.")
        old = live()
        shutil.rmtree(PROD)
        BEFORE.rename(PROD)
        entry = {"action": "rollback", "version": live(), "result": "live", "why": [f"undo {old}"]}
        print(f"ROLLED BACK: {live()} is live.")
    elif cmd == "status":
        print(f"Live: {live() or 'nothing'}. Before: {live(BEFORE) or 'nothing'}.")
    else:
        sys.exit(__doc__)
    if entry:
        log.append({"at": datetime.now().isoformat(timespec="seconds"), **entry})
        LOG.write_text(json.dumps(log, indent=2), encoding="utf-8")
    return code


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "status"))
