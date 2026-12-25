# Design decisions

Why the kit is shaped the way it is. Written December 2026 for version 1.

## Purpose

An addendum to a data analytics course (SQL, Power BI or Tableau, SSIS or Fabric). Two goals:

1. **Juniors catch up fast on the business.** New hires arrive with tools but not with the industry, its vocabulary, its calendar or the numbers leadership watches. Most employers have no onboarding document.
2. **Prototypes in days, not months.** An AI workspace (an assistant with MCP servers, skills and saved instructions) can build a working warehouse, model or dashboard quickly. A person must still verify it.

## Decisions

| # | Decision | Why |
|---|---|---|
| 1 | **The default input is a job description** (a short prompt is the second way in, see 13), for any data role (analyst, BI developer or officer, analytics engineer, data engineer, data scientist, ML engineer) | Students prepare for a specific job; the job description names the industry, the duties and the tools |
| 2 | **Seven parts per kit**: business primer, role playbook, metric dictionary with traps, practice data, interactive preview, reference build, verification checklist | Parts 1 to 3 answer "how does this business work"; 4 to 6 answer "what does finished work look like"; 7 answers "is it right" |
| 3 | **One build file** (`BUILD-KIT.md`) that the AI assistant follows in 8 stages, stopping after each for the student | The student stays the reviewer; long work survives across sessions via `my-kit/PROGRESS.md` |
| 4 | **The stack follows the job description**, layer by layer, with a free local fallback for every layer | Students target different stacks (Snowflake, BigQuery, Fabric, Tableau...). Nobody is blocked by a missing account or an expired trial |
| 5 | **One seeded generator feeds the preview, the CSV files and the answer key** | The preview becomes the answer key for the real build. Same seed, same numbers, every time. Proven on the demo: a separate SQL build reproduced all 13 figures |
| 6 | **The preview is a Claude artifact or a plain web page**, never only an artifact | Works for students without a Claude account, for Copilot users, offline, and for sharing with an employer |
| 7 | **The preview uses a fixed engine with page types; the AI writes only content** (company, metrics, pages, generator, learning text) | Consistent quality across students, fewer AI mistakes, and kits can be graded the same way. The engine came from the Claims360 Health console |
| 8 | **Preview size follows the job description, built in waves** (about 10 to 16 pages first, up to about 8 per later wave) | Claims360 reached 51 pages over weeks with a person checking. One huge AI pass risks errors and cannot be checked in a course week |
| 9 | **The reference build is real files in the student's own tools**, not an artifact | Employers judge builds they can rerun; an artifact cannot run in Snowflake or Power BI |
| 10 | **Verification is built in**: integrity checks, planted data issues with exact counts, realism ranges, an answer key, a comparison script, a signed checklist | The most useful lesson from the reference project was a bug (paid higher than incurred) that looked right until a person checked |
| 11 | **Fictional organisation (company, agency or non-profit), real sector, synthetic data only, no secrets in chat** | Privacy and safety; also avoids claiming knowledge of a real employer's figures |
| 12 | **Tool guides are labelled tested or untested** | Tools change every few months; students must know which steps were proven |
| 13 | **Two ways in: a job description (default) or a short prompt.** Prompt mode drafts a complete brief first, lists every assumption, and asks only 3 to 5 questions that change the build; both feed the same stages | A job description ties the kit to a real job; a prompt suits a student or instructor who wants one deliverable quickly. Students react better to a draft than to a blank questionnaire, and the assumptions table keeps the AI's guesses visible |
| 14 | **Engineering skills come as eight optional capability modules** (`modules/M1` to `M8`), switched on by words in the job description. Each module has a planted problem in the practice data, a preview page, a build requirement per tool, and a proof written to `build/checks.json` | Platform work (access control, CI/CD, layers, incremental loads, history, tuning, monitoring, schema changes) is what engineering jobs ask for, but it only shows when something goes wrong. Planting the problem makes the build prove it handles it; optional modules keep analyst kits small |

## What was tested for version 1

| Item | How | Result |
|---|---|---|
| Demo generator and checks | `node tools/export-kit.js preview-template` | 9 of 9 checks pass; planted issues 9 and 2 as designed; CSV round trip matches |
| Demo preview, 16 pages | `node tools/check-preview.js preview-template` (headless Chrome) | All pages render |
| Demo interactions | Headless runs of drawers, filters, model threshold, explorer tabs, Run pipeline, quiz | All worked |
| Local reference build | `examples/retail-demo/local-build/build.py` (DuckDB 2.0.1) + `compare-totals.js` | 13 of 13 figures match |
| Health insurance example | `node powerbi/export-csv.js` in the kit | 13 checks pass |
| Workspace check | `node tools/check-workspace.js` | Runs; see handover note |
| Full student-style run (marketing analyst pilot, `examples/marketing-analyst-pilot/`) | All 8 stages of `BUILD-KIT.md` on a new job description (December 2026) | 19-page preview; 15 of 15 figures match in DuckDB, Excel and Power BI; checklist waiting for the student's signature |
| Capability modules M1 to M8 | `examples/data-engineer-demo` (DuckDB 2.0.1): export, build, promote, page check, tour | 14 of 14 data checks; 28 of 28 build checks; 20 of 20 figures; a bad change blocked; 20 pages and 15 tour steps pass |

## Not yet tested

- A full run of `BUILD-KIT.md` by a student other than the kit's author, and a run in prompt mode.
- The CI workflow on GitHub itself (its commands were run locally), and every module on a cloud stack.
- Snowflake, BigQuery, Tableau, dbt and notebook guides (no accounts used).
- macOS.
- GitHub Copilot following `AGENTS.md` (Claude Code reads it through `CLAUDE.md`).

## Possible next versions

- A planted-error exercise kit (week 5 of the course outline) generated from any kit: copy the reference build and seed known bugs.
- More tool guides from real student runs (Databricks, Redshift, Looker, Airflow, SSIS).
- A second complete worked example in another industry.
