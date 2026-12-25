# Project brief (draft)

<!-- Stage 1 of BUILD-KIT.md, prompt mode. Written from job-description/PROJECT_PROMPT.md.
     DRAFT FIRST: fill every section now, without asking the student anything beforehand. Where the prompt is silent,
     choose the most common professional answer and record it in "What I assumed". Then ask the key questions at the end.
     Later stages read this file the same way as a job profile: "Features" play the part of duties (D1, D2, ...).
     Keep every heading. Replace each guidance comment with content. -->

**Status:** <!-- DRAFT v1, waiting for the student | AGREED on <date> -->
**Mode:** prompt

## The ask

> <!-- the student's prompt, word for word, plus their "Must have" and "My notes" lines -->

**What will be built, in one paragraph:** <!-- the deliverable, who uses it, what decisions it supports -->

**What "production-grade" means here:** <!-- only if the prompt says production, enterprise or similar. Spell out what
     that adds for this tool, e.g. for Power BI: a star-schema semantic model, measures in one place with descriptions,
     row-level security, incremental or scheduled refresh, a deployment pipeline (dev, test, prod), data quality checks
     before refresh, documentation, accessibility (colour contrast, alt text). Each item becomes a feature below or goes in
     "Out of scope" with a reason. -->

## Who would build and own this

**Role family:** <!-- the role that would own this deliverable: data-analyst | bi-developer | analytics-engineer | data-engineer | data-scientist | ml-engineer -->
**Secondary family (if any):** <!-- e.g. a dashboard on a new warehouse also needs analytics-engineer work -->
**Seniority assumed:** <!-- default mid; senior if the prompt asks for design decisions, governance or production -->

## The organisation

**Sector:** <!-- commercial | public (government) | non-profit -->
**Industry or service area:** <!-- from the prompt -->
**Operating model in one sentence:**

**Fictional organisation for this kit:**
- Name: <!-- invented; never a real company or agency -->
- Size: <!-- revenue or budget, staff, customers or people served, sites. Believable together -->
- What it sells or delivers, to whom, through which channels or programmes:
- How success is judged:
- Who asked for this deliverable and who will use it:

## Features

<!-- Everything the deliverable will do, numbered D1, D2, ... so later stages can map them to preview pages and the
     reference build. Mark each one: "asked" (in the prompt or Must have) or "assumed" (your default). Aim for 6 to 12.
     For a dashboard: one feature per report page or major view, plus the model, security, refresh and quality features. -->

| # | Feature | Asked or assumed | Covered by |
|---|---|---|---|
| D1 | | | preview page / reference build / playbook only / out of scope |

## Stack

| Layer | Tool | Asked or assumed | Kit guide | Local fallback |
|---|---|---|---|---|
| Ingestion | | | | CSV export from the generator |
| Warehouse or storage | | | | DuckDB |
| Transformation | | | | dbt-duckdb or plain SQL |
| Orchestration | | | | Python script run in order |
| Dashboards | | | | The interactive preview |
| Data science | | | | Python notebook |
| Cloud platform | | | | none |
| Version control | | | | Git and GitHub |

<!-- Kit guide: "yes" if stacks/ has a guide for this tool. Otherwise "no: new untested guide", and follow "When the job asks for something the kit does not cover" in BUILD-KIT.md. -->

**Why assumed tools were chosen:** <!-- one line each; prefer the tool's usual companions (Power BI with Fabric or SQL
     Server; Tableau with Snowflake; Looker with BigQuery) and the free local route when nothing points elsewhere -->

## Business entities

<!-- The things the data is about, one line each. -->

## Candidate metrics

| Id | Metric | Why it matters | Asked or assumed |
|---|---|---|---|

## Capability modules

<!-- See modules/README.md. One row per module M1 to M8. "On" only if the job (or prompt) calls for it; quote the words that
     triggered it, or write "assumed" with the reason. -->

| Module | On or off | Triggered by |
|---|---|---|
| M1 Access control | | |
| M2 CI/CD and environments | | |
| M3 Medallion architecture | | |
| M4 Incremental loading and refresh | | |
| M5 History tracking (SCD type 2) | | |
| M6 Query tuning | | |
| M7 Monitoring and alerts | | |
| M8 Source changes (schema drift) | | |

## What I assumed

<!-- Every decision the prompt did not settle, in one table, most important first. The student reads this first. -->

| # | Decision | What I assumed | Why | Change it by |
|---|---|---|---|---|
| A1 | | | | editing section "..." or answering Q1 |

## Out of scope

<!-- What this kit will not build, and why. -->

## Key questions (3 to 5)

<!-- Only questions whose answer would change what gets built: the tool, the audience, the main subject area, the role
     family, security or the scale. Never ask what you can sensibly assume. Each question has a default, and the draft
     above already uses that default, so "use the defaults" is always a valid reply. -->

1. **Q1:** <!-- question --> **Default used in the draft:** <!-- answer -->
2. **Q2:** **Default used in the draft:**
3. **Q3:** **Default used in the draft:**

**How to reply:** answer any of the questions by number, edit this file directly, or say "use the defaults".
