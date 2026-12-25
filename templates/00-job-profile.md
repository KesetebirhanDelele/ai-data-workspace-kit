# Job profile

<!-- Stage 1 of BUILD-KIT.md. Keep every heading. Replace each <!-- guidance --> comment with content. -->

**Job title:** <!-- as written in the job description -->
**Role family:** <!-- data-analyst | bi-developer | analytics-engineer | data-engineer | data-scientist | ml-engineer -->
**Secondary family (if any):** <!-- or "none" -->
**Seniority:** <!-- junior | mid | senior | lead, and one sentence on what that means for this job -->

## The organisation

**Sector:** <!-- commercial | public (government) | non-profit -->
**Industry or service area:** <!-- e.g. "regional trucking", "state unemployment insurance", "public health surveillance", "community hospital" -->
**Operating model in one sentence:** <!-- commercial: who pays whom, for what. Public or non-profit: who funds it, who it serves, what it delivers -->

**Fictional organisation for this kit:**
- Name: <!-- invented; never the real employer or a real agency -->
- Size: <!-- revenue or budget, staff, customers or people served, sites. Keep these believable together -->
- What it sells or delivers, to whom, through which channels or programmes:
- How success is judged: <!-- profit and growth, or outcomes, service levels, compliance, value for money -->
- Data team size and who the role reports to:

## Duties

<!-- Every responsibility from the job description, one per line, numbered. These numbers drive the preview pages and the reference build. -->

| # | Duty (from the job description) | Covered by |
|---|---|---|
| D1 | | preview page / reference build / playbook only / out of scope |
| D2 | | |

## Stack

| Layer | Tool | Named or inferred | Kit guide | Local fallback |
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

<!-- "Named" = the job description says it. "Inferred" = you chose it because the job description implies it; say why in one line below. -->

**Why inferred tools were chosen:**

## Business entities

<!-- The things the data is about: orders, shipments, claims, patients, policies, accounts... with one line each. -->

## Candidate metrics

<!-- 8 to 15. snake_case id, plain name, one line on why leadership watches it. These become the metric dictionary (part 3). -->

| Id | Metric | Why it matters |
|---|---|---|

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

## Out of scope

<!-- Duties or tools the kit will not cover, and why (e.g. "real-time streaming: shown in the preview, not built locally"). -->

## Questions for the student

<!-- Anything you had to guess. The student answers these before saying "continue". -->
