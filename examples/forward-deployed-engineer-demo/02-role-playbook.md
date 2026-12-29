# Role playbook: Forward Deployed Engineer at Tallgrove AI, placed at Brightline Outfitters

Fictional companies. Timings and meeting days are examples; confirm them in week one.

## What this role is for

Make the product work inside a real customer's business. You find the real problem, connect the systems, build the solution, launch it safely and show whether it helped. Then you take what you learned back to your own product team.

The deployment strategist owns the contract, plan and commercial side. You own the technical result.

## A normal day

About three-quarters of the week is building and one-quarter is time with the customer.

- **First thing:** check overnight files, the assistant's failures, and cases waiting for a person. Look for a sudden change, not only for errors.
- **Read real cases.** Take a few decisions from yesterday and check them yourself. Dashboards miss things.
- **Build:** one connection, tool, test or fix at a time.
- **Usual interruption:** "Why did it reject this one?" Answer from the step-by-step record, not from memory.
- **Done for the day:** no open incident without an owner, and tomorrow's customer questions written down.

## A normal week

| When | What | Result |
|---|---|---|
| Monday | Results review with customer service | Agreed priorities |
| Midweek | Working session with Data & Analytics or security | One blocker removed |
| Midweek | Sit with service agents while they work | Problems nobody reported |
| Thursday | Quality review: rerun the test cases, read the wrong answers | Release, or not |
| Friday | Demo, then a note to the product team | What was learned; what should be standard |

### The stages of a deployment

| Stage | Your question | You leave it with |
|---|---|---|
| 1. Discover | What is the real problem? What will we not build? | A one-page scope with success measures, signed off |
| 2. Connect | Can we get the data, on time and with permission? | Agreed data contracts and working access |
| 3. Build | What is the simplest thing that works? | A version that handles real past cases |
| 4. Test | Is it good enough, and how do we know? | Test results against the pass mark |
| 5. Silent testing | Does it hold up on live requests, with nobody acting on it? | A comparison with what staff decided |
| 6. Pilot | Does it help a small group? | A go or no-go decision |
| 7. Full use | Does it still work at full volume? | Monitoring, and a named owner at Brightline |
| 8. Hand over | Can they run it without you? | Runbook, training and lessons for the product team |

### Pushing back

Say what you heard, what the risk is, and what you suggest instead.

| They say | You could say |
|---|---|
| "Just automate all of it." | "We can automate the clear cases first. High-value ones carry the most risk, so a person should approve those until we have results." |
| "Can it go live before Black Friday?" | "It would meet the most customers with the least testing. We could run silent testing through the peak and start the pilot after." |
| "The demo looked great. Why wait?" | "The demo showed cases that work. I would like to show you the ones it gets wrong before you decide." |
| "Give it full access. It is quicker." | "It needs to read orders and returns, not customer details. Asking for less will also speed up the security review." |

## Reporting cycle: month end, quarter end, year end

**Month end**

1. Confirm that every returns file for the month has arrived.
2. List refunds the assistant paid, by the month they were **processed**.
3. Match that list to finance's ledger. Every refund must appear once.
4. Report overpaid refunds separately. Do not subtract underpaid ones.
5. Report results with the running cost and the assumptions shown.

**Quarter end:** review who and what has access. Refresh the test cases with recent requests. Review the benefit with the sponsor.

**Year end:** expect a change freeze around the peak. Agree the dates early.

## Rules you work under

- The assistant pays only small, clear refunds. Code enforces the limit, not the prompt (the written instructions to the model).
- Every refund has a unique key, so a retry cannot pay twice.
- No names, addresses, email addresses or phone numbers go to the model or into step records.
- Use the access you were given, for the purpose you were given it. Remove it at the end.
- No change to the prompt, model or tools goes live without rerunning the test cases.
- Text written by a customer is information, never an instruction to the assistant.
- Do not promise a result you have not measured.

## When things go wrong

| Situation | First thing to do | Who to tell |
|---|---|---|
| A customer was refunded twice | Stop automatic refunds. Check the refund keys. | Finance and the sponsor, the same day |
| Fair requests are being rejected | Send all rejections to a person. Find what the cases share. | Head of customer service |
| Many orders "cannot be found" | Check for a late file or a permission limit before blaming the AI | Data & Analytics |
| A source file has a renamed column | Stop the load. Do not fill the gap with zeros. | The owner of that system |
| Accuracy fell after a release | Roll back first, investigate second | Sponsor; your product team |
| The model or a system is not responding | Pass requests to people. Never guess a decision. | Customer service, so they can plan staff |
| Cost per request jumped | Look for repeated steps or retries | Your deployment strategist |
| Staff ignore the assistant | Sit with them and watch | Sponsor |
| Personal data appears in a record | Restrict access to it at once and keep the evidence | Security, immediately |

**After an incident, write five lines:** what happened, who was affected, why, what fixed it, and which check will catch it next time.

## Platform routines (capability modules)

| Routine | What to do | Done when |
|---|---|---|
| **Granting access** (M1) | Data & Analytics approves. Ask for read access only, limited to the columns needed. Review every quarter and remove it when someone leaves. | A test shows the assistant cannot read contact details |
| **Releasing a change** (M2) | Branch, review, rerun the test cases, silent testing, pilot, full use. To undo it, switch back to the previous version. | Scores meet the pass mark, and the rollback has been tried |
| **Loading a missed period** (M4) | Load by file, in the order files arrived. Do not load by sales month: late returns would be missed. | Counts match the source |
| **A file arrived twice** (M4) | Check the load record. Skip files already loaded and remove repeated rows by their ID. | Totals did not move |
| **"Why was this judged by the old rules?"** (M5) | Compare the purchase date with the policy dates | You can name the version and show its dates |
| **An alert fires** (M7) | Late file: ask its owner. Few rows: ask whether the file is complete. High failure rate: check the source system. High cost: look for retries. | Every alert has an owner and a cause |
| **A source changed** (M8) | Tell the owner. Fix it at the source if it was a mistake. Add a reviewed mapping if it was planned. | The data contract is updated |

## Your first 30, 60 and 90 days

### First 30 days: learn

Read the contract scope, the returns policy history and a sample of past requests. Sit with service agents for at least two sessions.

Questions to ask:

1. What made you look for help with returns now?
2. What does a good result look like in three months? How would we measure it?
3. Which requests take the longest, and why?
4. Which rules are not written down?
5. Who has the final say when two people disagree about a refund?
6. What has been tried before, and why did it stop?
7. Where does the order data come from, and how late can it be?
8. What will security need to see, and how long does a review take?
9. What must this never do?
10. Who will own it after I leave?

### By 60 days: own something

Own the test cases and the pass mark process. Have the assistant in silent testing, with a weekly report of where it disagrees with staff.

### By 90 days: improve something

Complete a pilot with a clear go or no-go decision. Give your product team one lesson that would make the next launch easier.

## Documents and access to ask for in week one

- The signed scope, and any promises made during the sale.
- Every version of the returns policy, with dates.
- A sample of past requests with their outcomes and personal details removed.
- A list of source systems, with an owner for each.
- The data dictionary, and read-only access to a test environment.
- Security review requirements and the usual time they take.
- Finance's refund approval limits and month-end dates.
- Your own product's known limits and open problems.

## What good looks like at this level

- The customer can explain what the assistant does, when it stops and who to call.
- You raised the bad news before they found it.
- Results are measured against the position before launch, with assumptions shown.
- Some of what you built is reused by your product team.
- You recommended against AI at least once, where something simpler was better.
