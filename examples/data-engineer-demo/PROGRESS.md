# Kit progress

| Stage | Status | Date | Notes |
|---|---|---|---|
| 1 Starting point | done | 2026-12-24 | Mode: job description (sample). Role: Data Platform Engineer. All eight capability modules on. |
| 2 Set up the stack | done (local route) | 2026-12-24 | DuckDB 2.0.1, Python 3.14, Node.js 20. Snowflake, dbt, Airflow and Tableau not installed. |
| 3 Primer, playbook, metric dictionary | done | 2026-12-24 | Playbook written as a file; primer and metric dictionary are in the preview (same business as `preview-template/`). |
| 4 Practice data | done | 2026-12-24 | All 14 checks pass. Module problems planted in the returns files, store history and access. |
| 5 Interactive preview | done | 2026-12-24 | 20 pages, 15-step tour. Page check 20 of 20. Not published. |
| 6 Reference build | done | 2026-12-24 | 28 of 28 checks; 20 of 20 figures match. PR-47 blocked and promotion refused. |
| 7 Verification checklist | evidence done; not signed | 2026-12-24 | This is a worked example: nobody signs it. A student building their own kit signs theirs. |
| 8 Wrap-up | done | 2026-12-24 | `README.md` and `08-practice-questions.md` written. |

## Decisions

- 2026-12-24: built in `examples/` rather than `my-kit/`, so it does not mix with a student's own kit.
- 2026-12-24: the repository's `.gitignore` keeps `examples/*/build/` code but ignores `build/out/` and `build/warehouse/`.
- 2026-12-24: the CI workflow lives in `build/ci/` and is not switched on for this repository, so the kit repository does not
  run a build on every push. Copy it to `.github/workflows/` to switch it on.

## Open items

- Run the workflow on GitHub once (needs a push to a repository where it is switched on).
- Try the Snowflake sections of the module guides on a real account.
