# Role playbook: Data Platform Engineer at Brightline Outfitters

Fictional company. A shorter playbook than a full kit: it covers what is different for a platform engineer. The business
side (how the money moves, who uses the data) is in the preview's **How the platform works** page.

## What this role is for

Make sure the numbers finance, merchandising and store managers read each morning are on time, correct and seen only by the
people allowed to see them, and that every change to the platform is tested before it reaches them.

## A normal day

- **Every morning:** check the 06:00 run finished and the tests passed (Pipeline monitor and Data quality pages). If it
  failed, fix it or warn the trading meeting owner before 08:30.
- Read any alert raised overnight (`alerts.md`): late or short files, contract stops, failed tests.
- Review pull requests from analytics engineers: does CI pass, does the answer key still match, is the change documented?
- Afternoon: project work (moving a load to incremental, tuning a slow dashboard, adding a test).

## A normal week

- Monday: the trading meeting uses the Trading dashboard. Be available for "why is this number different?" questions.
- When changes are approved: merge them, build test, promote to production only if every check passes.
- Friday: look at the slowest queries of the week and the warehouse cost trend.

## Reporting cycle: month end, quarter end, year end

- **Month end:** the returns file for the month arrives at 23:00 on the last day. Day 2: the month-end pack runs and net
  revenue must tie to finance's ledger. Day 3: finance signs off. A late file (like June's re-send on 3 July) changes a
  month that may already be closed, so tell finance before it is loaded.
- **Quarter end:** access review. Every store manager's scope is re-confirmed with retail operations.
- **Year end:** no platform freezes in this kit; ask your manager whether there is a change freeze around the year-end close.

## Rules you work under

- No change reaches production without a pull request, a reviewer and a passing CI build (M2).
- Refunds are booked in the month they are **processed**, not the month of the sale. A change that alters that is blocked.
- Analysts read gold only. Store managers read their own stores only. Customer data is held by ID, never by name.
- A source file that breaks its contract is stopped, not loaded with empty columns.

## When things go wrong

| Symptom | First check | Usual fix |
|---|---|---|
| A file is late | Freshness monitor (2-hour grace) | Ask the source owner; rerun once it lands. The load log stops it loading twice. |
| A file is short | Volume monitor (0.6 to 1.4 times the last 3 months) | Ask whether the extract was complete; load the re-send. Duplicates are removed in silver. |
| A file is stopped by its contract | `alerts.md` names the missing and unknown columns | Confirm the change with the source owner; add an approved rename to the contract in a pull request. |
| A dashboard total changed overnight | Releases page: what was promoted? | Compare with the answer key; roll back by promoting the previous test build. |
| A store manager sees too much | Access tests | Fix the policy on the store, never on the sale's region. |

## Platform routines (capability modules)

| Routine | When | Module | What "done" looks like |
|---|---|---|---|
| Check the nightly run and alerts | Daily | M7 | No open alert without an owner |
| Load new returns files | Nightly, automatic | M4, M8 | Each file loaded once, in arrival order, after its contract check |
| Keep bronze, silver and gold separate | Every change | M3 | Gold reads silver only; silver removes re-sent rows |
| Keep store history | When a store changes region | M5 | Old version closed, new one opened; one current row per store |
| Review and release changes | Every pull request | M2 | CI green, answer key matches, promoted from test |
| Review access | Quarterly, and on every new manager | M1 | Access tests pass for every user |
| Tune the slowest queries | Weekly | M6 | Same result, far fewer rows read |

## Your first 30, 60 and 90 days

### First 30 days: learn
Run the build from scratch. Read the data contract and the load log. Walk through one alert from file to fix.

### By 60 days: own something
Own the returns feed: its contract, monitors and runbook. Be the reviewer on platform pull requests.

### By 90 days: improve something
Move one more full reload to incremental loading, or partition the largest table, and show the before and after.

## Documents and access to ask for in week one

- The data contract for each source, and who owns each source system.
- The on-call rota and runbook. Who is paged, and when.
- Read access to the test environment; production write access only through the deployment process.
- The access policy and the last access review.

## What good looks like at this level

Problems are caught by a check before a person notices them. Every change can be traced to a pull request. Anyone on the
team can rebuild the platform from the written instructions.
