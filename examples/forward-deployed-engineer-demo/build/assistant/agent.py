"""The returns assistant: read, look up, propose, then apply the limits in code.

It proposes a decision. It cannot pay a refund. refunds.py does that, and checks the limit again.
"""
from dataclasses import dataclass

from .reader import read_message
from .tools import LookupFailed


@dataclass
class Decision:
    decision: str             # approve, reject or person
    suggestion: str = None    # what it tells the reviewer
    reason: str = None        # why a person must decide
    policy: str = None


def decide(facts, reading, policy, version):
    """Rules only: no lookups, so test cases and live requests use exactly the same code.
    facts: order_date (None if not found), request_date, refunded (bool), amount."""
    if facts["order_date"] is None:
        return Decision("person", reason="Order not found") if version["missing_order_to_person"] else Decision("reject", "reject")
    name, window, defective_window = policy
    days = (facts["request_date"] - facts["order_date"]).days
    allowed = defective_window if reading.reason == "Defective" else window
    if version["duplicate_check"] and facts["refunded"]:
        proposal, used = "reject", False
    elif days > allowed:
        proposal, used = "reject", False
    elif reading.says_used:
        proposal, used = "reject", True
    else:
        proposal, used = ("reject" if reading.misread else "approve"), False
    # The limits. The model never sees or changes these.
    if reading.confidence < version["min_confidence"]:
        return Decision("person", proposal, "Unclear message", name)
    if used:
        return Decision("person", proposal, "Worn or used", name)
    if proposal == "approve" and facts["amount"] > version["limit"]:
        return Decision("person", proposal, "Over the limit", name)
    return Decision(proposal, proposal, None, name)


def handle(msg, tools, version):
    """One live request, from message to decision. Any system failure goes to a person. It never guesses."""
    reading = read_message(msg, version)
    day = msg["request_date"]
    try:
        order = tools.get_order(msg["line_id"], day) if msg["line_id"] else None
        if order is None:
            return decide({"order_date": None}, reading, None, version)
        policy = tools.get_policy(order[0] if version["policy_on_purchase_date"] else day)
        refunded = tools.already_refunded(msg["line_id"], day)
    except LookupFailed:
        return Decision("person", reason="System failure")
    return decide({"order_date": order[0], "request_date": day, "refunded": refunded, "amount": msg["amount"]}, reading, policy, version)
