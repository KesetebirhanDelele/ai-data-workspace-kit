"""Step 1: read the customer's message.

This is the ONLY place where a real language model would go. Here it is simulated: the practice data says what a
version would notice. To use a real model, replace read_message() and keep its output the same. Nothing else changes.
See ../stacks/hosted-llm.md (untested).
"""
from dataclasses import dataclass


@dataclass
class Reading:
    reason: str        # why the customer wants to return it
    says_used: bool    # the message says the item was worn or used
    confidence: float  # how clear the message is, 0 to 1
    misread: bool      # simulation only: this version gets this message wrong


def read_message(msg, version):
    draw = msg["sim_draw"] / 1000
    worn = msg["sim_worn"] == "Yes"
    defective = msg["sim_reason"] == "Defective" and draw >= version["sim_defect_missed"]
    return Reading(reason="Defective" if defective else "Other",
                   says_used=worn and draw >= version["sim_worn_missed"],
                   confidence=msg["sim_clarity"],
                   misread=not worn and draw < version["sim_slip"])
