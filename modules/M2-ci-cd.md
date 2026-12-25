# M2. CI/CD and environments

**What it is:** every change goes through a pull request, automatic checks run on it (**continuous integration**), and it is released through separate environments, usually development, test and production (**continuous delivery**). Nobody edits production by hand.

## Planted problem

A plausible change that breaks a figure. In the worked example, a pull request "switches the trading dashboard to subtract refunds by sale month". The SQL is valid and the dashboard still renders, but net revenue no longer ties to finance. The answer-key comparison catches it and the change is blocked before it reaches production.

## Build requirement

1. **Three environments** that cannot touch each other: for example three database files (local), three schemas or databases (Snowflake), three datasets (BigQuery), or three workspaces in a deployment pipeline (Fabric).
2. **One build command with an environment switch**, for example `python build.py --env test`.
3. **A CI workflow** that runs on every pull request: install, export the practice data, build into the test environment, run the data tests, the access tests (M1) and `tools/compare-totals.js`. Any failure fails the pull request.
4. **Promotion**: production is only built from a change whose test build passed. A promote script refuses otherwise.
5. Demonstrate the planted change: run it, show the failure, and record it.

| Stack | Environments | CI runner | Status |
|---|---|---|---|
| Local route + GitHub | `build/warehouse/dev.duckdb`, `test.duckdb`, `prod.duckdb` | GitHub Actions workflow (`ci/kit-checks.yml`, copied to `.github/workflows/`) | **Commands tested locally**; the GitHub run itself needs a push, so it is untested until the student pushes |
| Fabric / Power BI | Three workspaces linked by a **deployment pipeline** (development, test, production stages), with deployment rules for data sources | GitHub Actions or Azure DevOps calling the Fabric REST API, or Fabric Git integration | Untested in this kit |
| dbt (any warehouse) | `targets` in `profiles.yml` (dev, test, prod) | `dbt build --target test` in GitHub Actions; "slim CI" with `--select state:modified+` | Untested |
| Snowflake | One database per environment, or zero-copy clones of production for test | GitHub Actions with the Snowflake CLI | Untested |
| BigQuery | One dataset or project per environment | GitHub Actions with workload identity federation (no key files) | Untested |

Secrets: CI uses the platform's secret store (GitHub Actions secrets, Azure DevOps variable groups). Never commit keys or put them in the workflow file.

## Proof

- The CI workflow file is in the repository and its commands pass locally, one by one.
- The planted change fails the answer-key check, and the promote script refuses to release it.
- A good change passes and is promoted; `build/releases.json` records both.

## In the preview

Page type `release` (`ops.releases`): what is in each environment, every change with its checks, the blocked one, and the workflow file.

## In the playbook

"Releasing a change": branch, pull request, review, checks, promotion, and how to roll back.
