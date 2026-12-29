# Reference build

**What this is:** a working copy of the returns assistant project, built from the practice files. It works out every decision and every figure again, without using the console's code.

**Route per layer:** local for all of them. Files, DuckDB (a database in one file), Python and SQL. No account, no network, no real AI model.

## What was built

| Component | Tool | Location | Built by |
|---|---|---|---|
| Load the files, once each | Python, DuckDB | [build.py](build/build.py), [feeds.py](build/feeds.py) | AI assistant |
| File contract for orders | JSON | [contracts/orders.json](build/contracts/orders.json) | AI assistant |
| Raw, clean and reporting tables | SQL | [sql/](build/sql/) | AI assistant |
| The returns assistant | Python | [assistant/](build/assistant/) | AI assistant |
| Refund payment code | Python | [assistant/refunds.py](build/assistant/refunds.py) | AI assistant |
| Test cases and pass marks | Python | [testing.py](build/testing.py), [config.json](build/config.json) | AI assistant |
| Access by role | JSON | [security/roles.md](build/security/roles.md) | AI assistant |
| Release and undo | Python | [release.py](build/release.py) | AI assistant |
| Alerts and what to do | Python, document | [runbook.md](build/runbook.md) | AI assistant |
| Automatic checks | GitHub Actions file | [ci/assistant-checks.yml](build/ci/assistant-checks.yml) | AI assistant. Not run on GitHub. |

## Architecture

```
Export files and daily order files
   > raw tables        every file loaded once and logged; a changed column stops that file
   > clean tables      right types; contact details removed
   > assistant file    four read-only tables: orders, refund history, policy, messages
   > the assistant     1 read the message  2 find the order  3 find the policy
                       4 check earlier refunds  5 propose  6 apply the limits in code
   > reporting tables  decisions, agreed answers, correct refunds
   > figures           compared with the answer key
```

**Where a real model would go:** one function, `read_message` in [reader.py](build/assistant/reader.py). Here it is simulated: the practice data says what each version would notice. The lookups, rules, limits and records around it are real code.

**Two rules worth remembering**

- The AI proposes. Code decides whether it may act, and separate code pays.
- When a system does not answer, the request goes to a person. The assistant never guesses.

## How to run it from scratch

From the repository folder, with the virtual environment active (see [SETUP-STACK.md](SETUP-STACK.md)):

```
node tools/export-kit.js examples/forward-deployed-engineer-demo/preview
python examples/forward-deployed-engineer-demo/build/build.py
node tools/compare-totals.js examples/forward-deployed-engineer-demo/expected-totals.json examples/forward-deployed-engineer-demo/build/out/dev/actuals.json
```

Expected: `46 of 46 checks passed`, then `17 of 17 figures match`. The build takes about 30 seconds.

**Practise a release:**

```
cd examples/forward-deployed-engineer-demo/build
python build.py --env test --candidate v1.3
python release.py promote        goes live
python build.py --env test --candidate v1.4
python release.py promote        goes live
python build.py --env test --candidate v1.5
python release.py promote        refused: wrong approvals 19.1%, pass mark 3%
python release.py rollback       v1.3 is live again
```

"Production" here is only a folder. Nothing leaves your computer.

## Checks along the way

| Step | Check | Expected | Result |
|---|---|---|---|
| Load | Row count for every table | As in `expected-totals.json` | Pass |
| Replay | Requests the assistant decided again | 1,506, none different from the history | Pass |
| Replay | Agreed answers worked out again, all 8,337 requests | None different | Pass |
| Test cases | 240 cases through six versions, 1,440 answers | None different from the console | Pass |
| Refunds | Payment calls repeated | 165 paid once, none twice | Pass |
| Data tests | Planted issues only | 9 refunds with shipping; 6 worn items paid | Pass |
| Output | `compare-totals.js` | All figures match | 17 of 17 |

## Answer key comparison

All periods are October 2025 to September 2026 unless shown.

| Figure | Answer key | This build |
|---|---|---|
| Return requests | 4,451 | 4,451 |
| Return requests, Sep 2026 | 273 | 273 |
| Resolved without a person | 29.37% | 29.37% |
| Passed to a person | 70.63% | 70.63% |
| Override rate | 5.24% | 5.24% |
| Refunds overpaid | $803.15 | $803.15 |
| Staff minutes per request, Sep 2026 | 5.02 | 5.02 |
| Staff minutes per request, Sep 2025 | 11.80 | 11.80 |
| Running cost per request | $0.0411 | $0.0411 |
| Response time, 95th percentile | 18.7 seconds | 18.7 seconds |
| System lookup failure rate | 2.88% | 2.88% |
| Decision accuracy, v1.4 | 90.0% | 90.0% |
| Wrong approval rate, v1.4 | 0.91% | 0.91% |
| Wrong rejection rate, v1.4 | 0.77% | 0.77% |
| Net benefit (estimate) | $2,314.60 | $2,314.60 |
| Net sales | $7,041,886.42 | $7,041,886.42 |
| Refunds processed | $654,933.28 | $654,933.28 |

**Follow one figure:** each return in `fact_return.csv` becomes a row in the clean table. `04_marts.sql` works out the correct refund from the order and the policy. The overpaid amount is the refund paid less the correct refund, never below zero. Added up, it is $803.15.

## Capability modules

Results are from `build/out/dev/checks.json`. All ran on the local route.

| Module | What was built | Proof | Expected | Actual | Pass |
|---|---|---|---|---|---|
| M1 Access | One read-only file per role | Reading customers, changing an order or paying a refund | Refused | Refused | Yes |
| M1 Access | Store orders hidden from the assistant | Store order lines it can see, of 35,925 | 0 | 0 | Yes |
| M2 Release | Test, then production | v1.5 | Refused | Refused | Yes |
| M2 Release | Test, then production | v1.3 and v1.4 | Released | Released | Yes |
| M2 Release | Old test results are not trusted | Release after the code changed | Refused | Refused | Yes |
| M4 Late files | Load by file, in order of arrival | Rows lost by a loader that goes by date | 627 | 627 | Yes |
| M4 Late files | Same result as one full load | Rows; net sales | 8,199; $1,109,506.87 | 8,199; $1,109,506.87 | Yes |
| M4 Late files | Safe to run twice | Rows added by a second run | 0 | 0 | Yes |
| M5 Policy history | Policy on the purchase date | Requests past the window, policy as it was | 339 | 339 | Yes |
| M5 Policy history | The same, with today's policy | Requests past the window, policy as it is now | 671 | 671 | Yes |
| M7 Monitoring | Late, odd size, repeated, changed and failing | Alerts raised | 7, 0, 1, 1 and 3 | 7, 0, 1, 1 and 3 | Yes |
| M8 Changed column | Contract check before loading | Files stopped; loaded after the agreed rename | 1; 93 of 93 | 1; 93 of 93 | Yes |

**Which policy view to use:** decisions and "correct refund" use the policy as it was on the purchase date. Use today's policy only to ask "what if". Mixing them up doubles the refusals, from 339 to 671.

## Decisions and differences from the preview

- **Half cents round up.** The first run gave $803.22 overpaid, not $803.15. Twelve refunds across the two years land on exactly half a cent, and the database rounded them down. The build now works in whole cents.
- **Release settings.** The console shows six past releases. The build lets you run three of them yourself.
- **Access.** The console shows Snowflake grants as an example. The build uses separate files, because DuckDB has no users.
- **New columns stop a file too.** The kit suggests letting harmless new columns through. This build stops, so a person looks first.
- **The size alert has no planted case.** No practice file is short, so it is proved on a made-up row count.

## Cloud resources created

None.

## Untested or incomplete

- **No real AI model was called.** Matching the history proves the code follows the agreed rules. It does not show how well a real model would read messages.
- The rules here and in the console come from the same written policy. If the policy is wrong, both are wrong.
- Snowflake, OpenTelemetry (a standard for step records) and the real shop systems are not connected.
- The automatic checks file has not run on GitHub. Its commands pass on a Windows computer.
- Nothing runs on a timer. On the job, the build would run each morning.
- Alerts go to a file. No email or chat message is sent.
- There is no live "stop" switch for the assistant. See the [runbook](build/runbook.md).
