# Job profile

**Source:** [`job-description/examples/forward-deployed-engineer-retail.md`](../../job-description/examples/forward-deployed-engineer-retail.md) (fictional).
**Mode:** job description.
**Status:** AGREED 2026-12-29 (v2).

**Job title:** Forward Deployed Engineer (FDE)
**Role family:** `ml-engineer` is the closest of the kit's six families. The kit has no FDE family.
**Secondary family:** `data-engineer`, for the connections to customer systems.
**Seniority:** mid. Leads the technical side of one deployment, while a deployment strategist owns the contract and project plan.

## What this role is, and is not

A Forward Deployed Engineer (FDE) solves a customer's problem with the employer's product, inside the customer's environment. **It is not always an AI role.** What an FDE builds depends on what the employer sells: data pipelines, business software integrations, monitoring or AI agents.

This example uses an AI agent because the fictional employer sells them. It gives equal weight to the integration work, which appears in all three postings read for it (a small sample, all from AI companies):
- The assistant needs orders, returns, policy and help desk data before it can decide anything.
- Some of its failures come from late or bad data, not from the AI.
- For each part of the problem, the first question is **"Does this need AI?"** A process fix, a simple rule or a report may be better.

## The organisation

This role has two organisations: the employer and the customer.

**Sector:** commercial.
**Industry:** AI software for retailers (employer); outdoor clothing retail (customer).
**Operating model in one sentence:** Tallgrove AI is paid by retailers to put working AI agents into their daily operations.

**Fictional employer:**
- Name: Tallgrove AI.
- What it sells: software agents for retailers, deployed with the help of an engineer inside the customer's team.
- How success is judged: the customer reaches the agreed result, keeps using the product, and the next deployment needs less custom work.
- Reports to: head of deployment (assumed).

**Fictional customer:**
- Name: Brightline Outfitters, the same retailer as the kit's retail and data engineer examples.
- Size: online across the US and six stores, with a four-person Data & Analytics team. Sales and return figures will come from the generator in stage 4.
- What it wants: faster return decisions, without more wrong refunds or unhappy customers.

**People the FDE works with at Brightline (assumed):** head of customer service (sponsor), service agents (daily users), finance (refund accuracy), Data & Analytics (data access), security (approval to go live).

## Duties

"New" means the kit has no page type for it today. The page list is a proposal and is settled in stage 5.

| # | Duty (from the job description) | Covered by |
|---|---|---|
| D1 | Turn a broad request into a scoped problem | **New** preview page: Discovery room, including the "Does this need AI?" exercise; playbook |
| D2 | Find hidden blockers and push back | **New** preview page: Discovery room (choices and consequences); playbook |
| D3 | Connect the agent to customer systems; handle late files and source changes | Preview pages: Integrations (`lineage`), Data feeds (`feeds`), Pipeline (`pipeline`); data-caused failures in the Agent workbench; reference build |
| D4 | Design and build the returns assistant | **New** preview page: Agent workbench (each step for a chosen return); reference build |
| D5 | Build in safety: human approval, refund limits, no double payment, safe failure | Agent workbench; reference build tests |
| D6 | Test quality before launch and after every change | **New** preview page: Quality lab (versions, wrong answers, threshold); reference build |
| D7 | Access control, audit logs, personal data | Preview page: Access (`access`); reference build |
| D8 | Roll out in steps, with go or no-go and rollback | Preview page: Releases (`release`), plus a **new** go or no-go decision |
| D9 | Monitor the live agent; investigate incidents | Preview page: Live operations (`dashboard`); incident exercise in the Agent workbench |
| D10 | Measure and report the result | Preview page: Business value (`dashboard`) |
| D11 | Bring lessons back to the product team | Preview page: Field notes (`learn`); playbook |

## Stack

| Layer | Tool | Named or inferred | Kit guide | Local fallback |
|---|---|---|---|---|
| Ingestion | Shopify, store point of sale, warehouse system, help desk | Named | [Written, untested](stacks/customer-systems.md) | CSV files from the generator |
| Warehouse or storage | Snowflake | Named | Yes, untested | DuckDB |
| Transformation | SQL | Inferred | Yes (`local-duckdb.md`) | Plain SQL |
| Orchestration | Python | Named as the language | No separate guide needed | Python script run in order |
| AI model | Hosted large language model | Named, no vendor given | [Written, untested](stacks/hosted-llm.md) | Fixed decision rules and simulated answers |
| Agent tracing | OpenTelemetry | Named | [Written, untested](stacks/opentelemetry.md) | One JSON record per step |
| Dashboards | None named | Inferred | n/a | The interactive preview |
| CI/CD | GitHub Actions | Named | Yes, commands tested, not run on GitHub | Same checks run locally |
| Cloud platform | None named | n/a | n/a | None |
| Version control | Git and GitHub | Named | Setup guide | Git |

**Why inferred tools were chosen:** SQL is a listed skill and is enough for the volumes here. The preview stands in for dashboards because no tool is named.

## Business entities

- **Return request:** a customer asks to send an item back. New data.
- **Order line and return:** already in the Brightline practice data.
- **Returns policy version:** the rules, with the dates they applied. New data.
- **Agent run:** one request handled by the assistant, with its steps, decision, cost and time. New data.
- **Test case:** a past request with the correct decision agreed by a person. New data.
- **Agent version:** a specific combination of prompt, model and tools. New data.
- **Human review:** a case passed to a person, and what they decided. New data.

## Candidate metrics

| Id | Metric | Why it matters |
|---|---|---|
| `return_requests` | Return requests | The size of the workload |
| `auto_resolution_rate` | Share resolved without a person | The headline the sponsor will ask for |
| `decision_accuracy` | Share of decisions matching the agreed answer | The pass mark for going live |
| `wrong_approval_rate` | Requests approved that should not have been | Money lost |
| `wrong_rejection_rate` | Requests rejected that should have been approved | Customers treated unfairly |
| `escalation_rate` | Share passed to a person | Too high saves nothing; too low is unsafe |
| `override_rate` | Reviewed cases where staff changed the suggestion | Shows whether staff trust it |
| `refund_overpaid` | Refund dollars above the correct amount | Finance's main concern |
| `handling_minutes` | Average minutes to resolve a request | The time-saving claim |
| `cost_per_request` | Agent running cost per request | Shows whether it is worth running |
| `p95_latency` | Time within which 95% of requests finish | Slow answers are not used |
| `tool_failure_rate` | Share of system lookups that fail | Early warning of an incident |
| `net_benefit` | Value of time saved less running cost | The business case, based on labelled assumptions |

**Main trap:** a high share resolved without a person can hide wrong decisions. Always show it beside accuracy and wrong rejections.

## Capability modules

| Module | On or off | Triggered by |
|---|---|---|
| M1 Access control | On | "access control, audit logs and keeping personal data out of the agent" |
| M2 CI/CD and environments | On | "a repeat of the tests for every change"; "rollback plan"; GitHub Actions |
| M3 Medallion architecture | Off | The customer already runs its own warehouse |
| M4 Incremental loading and refresh | On | "Handle late files" |
| M5 History tracking (SCD type 2) | On | "the policy that applied on the date of purchase" |
| M6 Query tuning | Off | Not mentioned |
| M7 Monitoring and alerts | On | "Monitor the live agent for quality, cost, speed and failures" |
| M8 Source changes (schema drift) | On | "changes to source systems" |

## Gaps in the kit

| Gap | Kind | Proposed handling |
|---|---|---|
| Forward deployed engineer | No role family | Lead with `ml-engineer`; add the integration work from `data-engineer` |
| Discovery room, Agent workbench, Quality lab | No page type | Add them only inside this example's own copy of the preview. The shared template stays unchanged. **This departs from the usual "do not edit the engine" rule. Approved for this example only.** |
| Hosted large language model | No guide in the kit | Simulated in the preview. An untested guide covers connecting a real one. |
| OpenTelemetry, help desk, Shopify, store and warehouse systems | No guide in the kit | Simulated with files; untested guides written |

## Out of scope

- **Live AI answers.** The preview works offline and replays simulated results. A live model needs a paid account and a server to protect its key.
- **Real customer systems and real refunds.** Everything runs on synthetic data.
- **Proof of real savings.** Benefit figures will rest on assumptions shown on the page.
- **Real customer meetings.** The preview offers scenario practice only.
- **Travel and contract work.** Covered briefly in the playbook.

## Questions for the student

Answered on 2026-12-29:

1. **Lead with AI engineering or data engineering?** AI engineering first, with integration work given equal weight in the scenarios.
2. **May the assistant issue refunds itself?** Only low-value, clear cases. A person approves the rest. The dollar limit is set in stage 4.
3. **May this example have its own new page types?** Yes, in its own copy only.

## Confirm with your manager

Written from general knowledge or a small sample of job postings:

- How duties are split between the engineer and the deployment strategist. This varies by company.
- The amount of travel and customer time.
- Who at the customer must approve an AI agent before it goes live.
