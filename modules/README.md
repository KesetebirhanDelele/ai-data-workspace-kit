# Capability modules

A module adds one platform-engineering capability to a kit: something a data engineer, analytics engineer or BI developer is expected to do beyond loading and modelling data. Modules are **switched on by the job description or prompt**, so an analyst's kit stays small and a platform engineer's kit covers the work the job actually asks for.

Every module follows the same pattern, so every kit can be graded the same way:

| Piece | Where it goes |
|---|---|
| **Planted problem** in the practice data, so the student has something real to catch | `my-kit/preview/js/kit/generator.js` (stage 4) |
| **Preview page or section** that shows the capability working | `my-kit/preview/js/kit/kit.js` (stage 5) |
| **Build requirement** in the student's stack, or the free local route | `my-kit/build/` (stage 6) |
| **Proof**: a check that passes only if the capability works and catches the planted problem | `my-kit/build/checks.json`, `my-kit/06-reference-build.md`, `my-kit/07-verification-checklist.md` |
| **Playbook entry**: how the role runs it day to day | `my-kit/02-role-playbook.md` (stage 3) |

## The modules

| Id | Module | Switch it on when the job mentions | Preview page type | Local route tested |
|---|---|---|---|---|
| M1 | [Access control](M1-access-control.md) | access, permissions, roles, security, row-level security, governance, least privilege | `access` | Yes (DuckDB secure views) |
| M2 | [CI/CD and environments](M2-ci-cd.md) | CI/CD, deployment, release, pipelines (deployment), environments, dev/test/prod, DevOps, GitHub Actions, Azure DevOps | `release` | Yes, except the GitHub run itself |
| M3 | [Medallion architecture](M3-medallion.md) | medallion, bronze/silver/gold, lakehouse, layered architecture, data modelling standards | `feeds` (rows by layer), `lineage` | Yes |
| M4 | [Incremental loading and refresh](M4-incremental.md) | incremental, CDC, upsert, merge, late-arriving data, backfill, incremental refresh, large volumes | `feeds` | Yes |
| M5 | [History tracking (slowly changing dimensions)](M5-scd2.md) | SCD, slowly changing, history, snapshots, point-in-time, as-was reporting | `learn` or `dashboard` note | Yes |
| M6 | [Query tuning](M6-query-tuning.md) | performance, optimisation, tuning, query plans, partitioning, clustering, cost | `tuning` | Yes |
| M7 | [Monitoring and alerts](M7-monitoring.md) | monitoring, observability, alerting, SLAs, freshness, on-call, incident, reliability | `feeds`, `pipeline` | Yes |
| M8 | [Source changes (schema drift and data contracts)](M8-schema-drift.md) | schema changes, data contracts, schema evolution, upstream changes, source system changes | `feeds` | Yes |

## How the build file uses them

- **Stage 1** lists the modules the job calls for in the profile or brief, with the words that triggered each one. The student can add or remove modules.
- **Stage 3** adds a playbook entry per module.
- **Stage 4** plants each module's problem in the generator and adds checks that the planted problem is there.
- **Stage 5** adds each module's page or section to the preview.
- **Stage 6** builds each module and records its proof.
- **Stage 7** adds one checklist line per module.

M3, M4, M7 and M8 share one design: a feed of **incoming files** (`my-kit/data/incoming/`), written by `tools/export-kit.js` from the generator's `feeds`. Plan them together.

## Worked example

`examples/data-engineer-demo/` is a complete kit with all eight modules switched on, built by following `BUILD-KIT.md` from `job-description/examples/data-platform-engineer-retail.md`. Its `build/` folder runs every module on the free local route (DuckDB) and proves each one.
