# Worked example: Data Platform Engineer, all eight capability modules

A complete test kit for an engineering role, built from the sample job description
[`job-description/examples/data-platform-engineer-retail.md`](../../job-description/examples/data-platform-engineer-retail.md).
That job description switches on all eight capability modules (see [`modules/README.md`](../../modules/README.md)), so this
folder shows every module end to end: the planted problem, the preview page, the working build and the proof.

**Brightline Outfitters and every figure here are invented.** The business is the same fictional retailer as the analytics
engineer demo in `preview-template/`, seen from the platform team's side.

- **Role:** Data Platform Engineer (role family: data engineer).
- **Stack in the job:** Fivetran, Snowflake, dbt Core, Airflow, GitHub Actions, Tableau.
- **Stack actually run:** the free local route. DuckDB (a database in one file), Python, Node.js and the GitHub Actions file
  run by hand. The Snowflake versions of each step are written in the module guides but were **not run**.
- **Data:** October 2024 to September 2026, as of 30 September 2026. Seed 20260930.

## Start here

1. Open `preview-standalone.html` in any browser (double-click it; no internet needed).
2. Press **Guided tour** (15 steps). It walks the platform pages: feeds, data quality, layers, releases, access, tuning.
3. Read [06-reference-build.md](06-reference-build.md), then run the build yourself (below).
4. Practise with [08-practice-questions.md](08-practice-questions.md).

## Run it

From the repository folder:

```
node tools/export-kit.js examples/data-engineer-demo/preview
pip install duckdb
python examples/data-engineer-demo/build/build.py --env test
python examples/data-engineer-demo/build/promote.py
```

To see a bad change blocked: `python examples/data-engineer-demo/build/build.py --env test --change PR-47`, then
`promote.py` again. The build fails the answer-key check and promotion is refused. Rebuild without `--change` afterwards.

## Result when this kit was built (24 December 2026)

- Practice data: all 14 integrity checks pass. The planted problems are present: 1 short file, 25 re-sent returns,
  1 renamed column, a region-only access policy that would leak $1,097,067 of online sales.
- Build (test environment): **28 of 28 checks pass**, including **20 of 20 answer-key figures** matching the preview.
- Change PR-47 (refunds by sale month): the answer-key check fails (net revenue $6,415,637.19 instead of
  $6,386,953.14), 27 of 28 checks pass, and promotion to production is refused.
- Preview: 20 of 20 pages pass the page check; the 15-step tour finds every highlight.
- The GitHub Actions workflow in `build/ci/` was **not run on GitHub**. Its steps were run locally and pass.

## What is in this folder

| Part | File | Use it to |
|---|---|---|
| Job profile | [00-job-profile.md](00-job-profile.md) | See the duties and which words switched each module on |
| 2 Role playbook | [02-role-playbook.md](02-role-playbook.md) | See the platform routines: nightly run, on-call, releases, access reviews |
| 4 Practice data | [04-practice-data.md](04-practice-data.md) | Understand the incoming files and the problems planted in them |
| 5 Preview | [05-preview-plan.md](05-preview-plan.md) | See how the 20 preview pages map to the duties |
| 6 Reference build | [06-reference-build.md](06-reference-build.md) | Rebuild everything and read each module's proof |
| 7 Verification checklist | [07-verification-checklist.md](07-verification-checklist.md) | Check the numbers yourself, then sign |
| Practice questions | [08-practice-questions.md](08-practice-questions.md) | Rehearse questions an engineering manager would ask |
| Layers | [build/LAYERS.md](build/LAYERS.md) | What bronze, silver and gold each promise |
| Progress | [PROGRESS.md](PROGRESS.md) | Stage log and decisions |
| Preview source | `preview/` | The generator, kit and learning content |
| Build | `build/` | SQL, Python, the data contract and the CI workflow |

Parts 1 (business primer) and 3 (metric dictionary) are not repeated as files here. The same content is in the preview's
**How the platform works** page (sections "How the money moves" and "Who uses your data") and its **Metric dictionary**
page, and it is the same business as the `preview-template/` demo.

## Files a run creates (not saved to Git)

- `data/`: the CSV files and the incoming returns files (`data/incoming/`), made by `export-kit`.
- `build/warehouse/`: one database per environment (`dev`, `test`, `prod`), the analyst database and the Parquet copy.
- `build/out/<env>/`: `checks.json` (every proof), `actuals.json`, `alerts.md`, `monitor.json`, `profile.json`, `build.json`.
- `build/out/releases.json`: every promotion attempt, refused or promoted.
