"""Test cases and pass marks. Used by build.py and by release.py, so both judge a version the same way."""
from assistant.agent import decide
from assistant.reader import read_message


def run_cases(db, version, test_set=None):
    """Every test case through one version. Returns [(case_id, decision, agreed_answer)]."""
    policies = db.execute("select valid_from, valid_to, policy_version, window_days, defective_window_days from clean.policy").fetchall()
    cur = db.execute("select * from clean.test_case order by case_id")
    names, out = [c[0] for c in cur.description], []
    for row in cur.fetchall():
        c = dict(zip(names, row))
        if test_set and c["test_set"] != test_set:
            continue
        reading = read_message({"sim_draw": c["sim_draw"], "sim_worn": c["worn"], "sim_reason": c["reason"], "sim_clarity": c["clarity"]}, version)
        day = c["order_date"] if version["policy_on_purchase_date"] else c["request_date"]
        policy = next(p[2:] for p in policies if p[0] <= day < p[1]) if day else None
        facts = {"order_date": c["order_date"], "request_date": c["request_date"], "refunded": c["duplicate"] == "Yes", "amount": c["amount"]}
        out.append((c["case_id"], decide(facts, reading, policy, version).decision, c["agreed_answer"]))
    return out


def score(rows):
    no = [r for r in rows if r[2] != "approve"]
    yes = [r for r in rows if r[2] == "approve"]
    return {"cases": len(rows),
            "accuracy": sum(r[1] == r[2] for r in rows) / len(rows),
            "wrong_approval": sum(r[1] == "approve" for r in no) / len(no) if no else None,
            "wrong_rejection": sum(r[1] == "reject" for r in yes) / len(yes) if yes else None}


def misses(s, marks):
    """The pass marks this score fails, in words. Empty means it passes."""
    out = []
    if s["accuracy"] < marks["accuracy_min"]:
        out.append(f"accuracy {s['accuracy']:.1%} is below {marks['accuracy_min']:.0%}")
    if s["wrong_approval"] > marks["wrong_approval_max"]:
        out.append(f"wrong approvals {s['wrong_approval']:.1%} are above {marks['wrong_approval_max']:.0%}")
    if s["wrong_rejection"] > marks["wrong_rejection_max"]:
        out.append(f"wrong rejections {s['wrong_rejection']:.1%} are above {marks['wrong_rejection_max']:.0%}")
    return out
