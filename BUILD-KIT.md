# BUILD-KIT: turn a job description or a short prompt into a seven-part kit

**For the AI assistant.** The student has typed "Follow BUILD-KIT.md". Read this whole file, and `AGENTS.md`, before doing anything. Then work through the stages below **one at a time**. At the end of every stage: show the student what you produced, record it in `my-kit/PROGRESS.md`, suggest a Git commit, and **stop and wait** for the student to say "continue" (or to ask for changes). Never start the next stage in the same turn.

**For the student.** You do not need to read this file to use it. Read the "Student" box in each stage: it tells you what to check before you say "continue". You are the reviewer; the kit is not finished until you can explain every number in it.

---

## Ground rules for every stage

1. **Output folder.** Everything you write goes under `my-kit/`. Do not change `templates/`, `stacks/`, `preview-template/` or `examples/`.
2. **Templates are required.** Each part has a template in `templates/`. Keep every heading; fill every section; delete only the guidance comments.
3. **One source of numbers.** Every figure comes from the generator in `my-kit/preview/js/kit/generator.js`, through the metric definitions in `kit.js`. In documents, quote figures only after `tools/export-kit.js` has run, and copy them from `my-kit/expected-totals.json`. In preview pages, use `{{metric:...}}` placeholders. Never type a figure from memory.
4. **Fictional organisation, real sector.** Invent an organisation name and keep its size believable (revenue or budget, staff, data volumes, team size must fit together). It may be a company, a government agency or a non-profit: match the job description. For a public body, describe how it is funded and how success is judged (outcomes, service levels, compliance), not profit. If the job description names the employer, describe its sector, not the employer; never present a real agency as the kit organisation.
5. **Label uncertainty.** Business facts from general knowledge get a "Confirm with your manager" list at the end of the document. Tool steps not run successfully in this session are marked **untested**.
6. **Secrets.** Never ask for, print or store passwords, keys or tokens. Sign-ins happen in the tool's own browser window or CLI. Credentials live only in a local `.env` (already ignored by Git) or the tool's own config.
7. **Two ways in, one build.** The kit starts from a job description (`job-description/JOB_DESCRIPTION.md`, written to `my-kit/00-job-profile.md`) or from a short prompt (`job-description/PROJECT_PROMPT.md`, written to `my-kit/00-project-brief.md`). From stage 2 on, "the profile" means whichever of the two files stage 1 wrote, and a project brief's features count as duties `D1`, `D2`, ...
8. **Resuming.** If `my-kit/PROGRESS.md` exists, read it first and continue from the first stage not marked done. Do not redo finished stages unless the student asks.
9. **Gaps are normal.** No kit can list every tool or duty. When the job asks for something real that the kit has no guide, page type or module for, follow "When the job asks for something the kit does not cover" below. Never drop it silently, and never present it as tested.

`my-kit/PROGRESS.md` format:

```
# Kit progress
| Stage | Status | Date | Notes |
|---|---|---|---|
| 1 Starting point | done | 2026-12-24 | Mode: job description. Role: analytics engineer. Stack: Snowflake, dbt, Airflow, Tableau. |
...
## Decisions
- ...
## Open items
- ...
```

## When the job asks for something the kit does not cover

Job descriptions name tools and duties this kit has never seen, and unusual pairings of the two. A gap is not a reason to drop
a requirement or to stop. Handle it the same way every time:

1. **Name the gap in stage 1.** In the profile's stack table write the tool with "named, no kit guide" (or the duty with
   "no page type or module"). The student must see every gap before saying "continue".
2. **Sort it by kind, and use the nearest thing the kit already has:**

   | Kind of gap | Example | What to do |
   |---|---|---|
   | A tool with no guide | Amazon Redshift, Databricks, Looker, SSIS | Find its layer (warehouse, transformation, orchestration, dashboards, data science). Write `my-kit/stacks/<tool>.md` from the vendor's official documentation with `stacks/_TEMPLATE.md`, marked **untested**. Offer the cloud route if the student has an account; otherwise use that layer's local fallback (`stacks/README.md`). |
   | A duty with no page type or module | "Build a feature store", "Run A/B test readouts", "Manage a data catalogue" | Use the closest existing page type (`dashboard`, `explorer`, `lineage`, `model`, `checks`, `learn`) and, if a capability module is close, its pattern. If nothing fits, cover the duty in the playbook and the reference build only, and say so in the preview plan. Do not change `preview-template/`; note the missing page type under Open items in `PROGRESS.md` for the course owner. |
   | An unusual pairing | A data scientist whose data lives in Redshift | The role family decides **what** is built; the tool only decides **where the data lives and how it is reached**. Keep the role family's normal build and change only the affected layer. |
   | Something that cannot be practised safely or for free | Production deployment on a paid service, real customer data, an on-premises system | Build everything up to that point on the local route, write the remaining steps as an untested runbook, and list the item under **Out of scope** with the reason and what to ask the employer. |

3. **Keep it portable.** Write code so the missing tool can be swapped in later with the fewest changes: plain SQL in one
   folder, the connection in one place, no vendor-only features unless the job asks for them. List the dialect or feature
   differences in `06-reference-build.md` under "Decisions and differences".
4. **Label it everywhere.** The guide, the build steps and the checklist line say **untested** until a step has actually run
   in this session. The answer key still has to match on whichever route was used.
5. **Leave it better for the next student.** If a new guide worked, tell the student it can be copied into `stacks/` for
   the course (`stacks/README.md` lists the tools still without a guide).

**Worked example: a data scientist role that needs Amazon Redshift.** The job says "build churn models on customer data in
Amazon Redshift and deploy them with SageMaker".

- **Role family:** `data-scientist`, as normal: notebook, `model` preview page, model card, and the answer key for the
  features and scores.
- **Redshift (no guide):** layer = warehouse. Write `my-kit/stacks/redshift.md` from AWS's documentation, marked untested,
  including the connection test. Check the current free trial terms on AWS's own pages, and let the student create the
  account and sign in. Without an account, use the local route: the same tables in DuckDB. The notebook reads its data with
  SQL through one connection setting, so moving to Redshift later changes only that setting. Note any SQL that differs.
- **SageMaker deployment (no guide, no module):** closest family is `ml-engineer`. The reference build saves the trained
  model and a scoring script that runs locally. The deployment steps go in an untested runbook. The playbook explains who
  deploys and how models are monitored. Deployment itself is listed under Out of scope unless the student has an account.
- **The profile** shows both gaps, the route chosen for each, and what is tested and what is not.

---

## Stage 1. Starting point: job profile or project brief

**Do:**
1. Run `node tools/check-workspace.js`. Stop if any line is FAIL and help the student fix it.
2. Choose the mode:
   - Text below the line in `job-description/JOB_DESCRIPTION.md` only: **job description mode** (step 3).
   - Text below the line in `job-description/PROJECT_PROMPT.md` only: **prompt mode** (step 4).
   - Both: ask the student which one to use, and stop until they answer.
   - Neither: stop and ask the student to fill in one of the two (setup step 9).
   Record the mode in `PROGRESS.md`.
3. **Job description mode.** Read `job-description/JOB_DESCRIPTION.md` (text below the paste line, plus "My notes"). Fill `templates/00-job-profile.md` into `my-kit/00-job-profile.md`:
   - **Role family**: one of `data-analyst`, `bi-developer` (includes BI officer, reporting analyst), `analytics-engineer`, `data-engineer`, `data-scientist`, `ml-engineer`. If the job mixes two, name the primary and the secondary and **ask the student which to lead with**.
   - **Seniority** and what it implies (junior: executes and checks; senior: designs, owns, mentors).
   - **Sector** (commercial, public or non-profit), **industry or service area and operating model**, and the fictional organisation (name, size, what it sells or delivers, to whom, how success is judged).
   - **Duties**: every responsibility in the job description as a numbered line `D1`, `D2`, ... These numbers drive the preview pages and the reference build.
   - **Stack table**, one row per layer: ingestion, storage or warehouse, transformation, orchestration, dashboards, data science, cloud platform, version control. For each: the tool, whether it was **named** in the job description or **inferred**, whether `stacks/` has a guide for it (if not, see "When the job asks for something the kit does not cover"), and the local fallback (see `stacks/README.md`).
   - **Business entities** (orders, claims, shipments, patients, ...) and **candidate metrics** (8 to 15).
   - **Out of scope**: duties the kit will not cover, and why.
   - **Capability modules** (`modules/README.md`): for each of M1 to M8, switch it on if the job description or prompt uses one of its trigger words, and record the words that triggered it. A data-engineer or analytics-engineer kit with "production" in the job usually needs M2, M3 and M7 even if they are not named; say so as an assumption. List the modules in the profile's "Capability modules" table; the student can add or remove any.

4. **Prompt mode: draft first.** Read `job-description/PROJECT_PROMPT.md` (the prompt, "Must have" and "My notes"). Do **not** interview the student first. Fill `templates/00-project-brief.md` into `my-kit/00-project-brief.md` straight away, complete, marked `DRAFT v1`:
   - Wherever the prompt is silent, pick the most common professional answer and record it in **What I assumed**. Mark every feature, tool and metric as **asked** or **assumed**.
   - Turn words like "production-grade" into concrete features for that tool (for example a semantic model, row-level security, scheduled refresh, a deployment pipeline, data quality checks, documentation).
   - Choose the role family of the person who would own the deliverable (a Power BI dashboard: `bi-developer`; a pipeline: `data-engineer` or `analytics-engineer`; a model: `data-scientist`).
   - End with **3 to 5 key questions**, only where the answer would change what gets built (tool, audience, main subject, security, scale). Each has a default that the draft already uses.
   - Show the student the assumptions table and the questions, and stop. When they answer or edit, update the brief (`DRAFT v2`, ...). When they say "use the defaults" or "continue", mark it `AGREED` with the date.

**Student:** Is the role family right? Is any tool wrong or missing (add it under "My notes" if you know better)? Are the duties (or, in prompt mode, the features) complete? In prompt mode, read "What I assumed" first and answer the key questions or say "use the defaults". Say "continue" only when the profile or brief matches what you want.

---

## Stage 2. Set up the stack

**Do:**
1. For every tool in the stack table, open its guide in `stacks/` (index: `stacks/README.md`). If there is no guide, write one into `my-kit/stacks/<tool>.md` from the vendor's official documentation using `stacks/_TEMPLATE.md`, and mark it **untested**.
2. Write `my-kit/SETUP-STACK.md`: one section per tool, in install order, copied and adapted from the guides. For each tool: account to create (free tier or trial, and what it costs after), what to install, how to connect the AI assistant (MCP server or CLI), and a **read-only connection test**.
3. Ask the student which route they will take for each layer:
   - **Cloud route**: they create the accounts themselves. You walk them through the steps; they do the sign-ins.
   - **Local route**: the free local fallback in `stacks/local-duckdb.md` (DuckDB for the warehouse, dbt-duckdb for transformation, the preview as the dashboard look). Always available; use it when there is no account, a trial has expired, or the student just wants to start.
4. Run each connection test the student has set up. Record PASS or FAIL in `PROGRESS.md`. A FAIL is not a blocker: switch that layer to the local route and note it.

**Student:** Did every connection test pass, or is the local route recorded for that layer? Have you noted any trial end dates?

---

## Stage 3. Parts 1 to 3: business primer, role playbook, metric dictionary

**Do:** Fill these templates into `my-kit/`:
- `templates/01-business-primer.md` → `my-kit/01-business-primer.md`
- `templates/02-role-playbook.md` → `my-kit/02-role-playbook.md`
- `templates/03-metric-dictionary.md` → `my-kit/03-metric-dictionary.md`

Rules:
- For every capability module switched on in stage 1, add its playbook entry (see "In the playbook" in each `modules/M*.md`).
- Write for this role family and seniority. An engineer's playbook covers failed loads, on-call and cost; an analyst's covers stakeholder questions and month-end reporting; a data scientist's covers model monitoring and experiment reviews.
- Each metric gets an **id** in `snake_case` (for example `net_revenue`). The same id is used in the generator, the preview and the reference build. Every metric has a definition, formula, **basis** (which date, which population) and at least one **trap** where one exists.
- Leave figures out for now (write "see the preview" or `[figure after stage 4]`). They are added in stage 7 from the answer key.
- End parts 1 and 3 with "Confirm with your manager": the claims that came from general knowledge.

**Student:** Read the primer and the dictionary as if it were your first day. Is anything unclear or suspicious? Do the metric definitions match how the job description (or your prompt) talks about them?

---

## Stage 4. Part 4: practice data

**Do:**
1. Fill `templates/04-practice-data.md` into `my-kit/04-practice-data.md`: the data specification. Tables with grain and keys; columns; row volumes; date range (24 months ending at an as-of date); seasonality and growth; distributions; **planted issues** (2 to 4 realistic data quality problems, each with its exact expected count); **realism ranges** for key metrics (for example "gross margin between 35% and 60% for apparel").
2. **Stop and show the specification** before writing code. It is easier to fix a spec than a generator.
3. After the student agrees: copy `preview-template/` to `my-kit/preview/` (all files). Then rewrite **only** `my-kit/preview/js/kit/generator.js` and the `meta`, `dims`, `metrics`, `rules`, `checks`, `answerKey` and `tables` sections of `my-kit/preview/js/kit/kit.js`, following the contract in `preview-template/README.md`. Keep the engine (`js/engine/`) unchanged.
   - Use only `ENGINE.rng(seed)` for randomness; never `Math.random()` or today's date.
   - Every fact row has `month` (`YYYY-MM`). Dimension columns shared across facts use the same names so filters work.
   - Keep volumes browser-friendly: up to about 250,000 rows in the largest table.
   - Checks must include: identities (parts add to totals), referential integrity, date logic, and the realism ranges.
   - **Capability modules:** plant each module's problem (see "Planted problem" in `modules/M*.md`) and add a check that proves it is there with its exact size. M3, M4, M7 and M8 share one feed of incoming files: return them from `KIT.build()` as `feeds` so `tools/export-kit.js` writes them to `my-kit/data/incoming/`, and describe them in `ops.feeds` for the preview. Add answer-key figures that only a working module reproduces (for example a total that is wrong if late rows are missed, a figure "as was" and "as is" for M5, what a restricted user sees for M1).
4. Run `node tools/export-kit.js`. Every check must PASS and the planted issues must show exactly their expected counts. If not, fix the generator (not the checks) and run again.

**Student:** Open `my-kit/data/` and look at a few rows of each CSV file. Do they look like the business? Are the key figures in `my-kit/expected-totals.json` believable for an organisation of this size?

---

## Stage 5. Part 5: the interactive preview

**Do:**
1. Plan the pages in `my-kit/05-preview-plan.md` using `templates/05-preview-plan.md`:
   - **Always:** overview, metric dictionary, data explorer, verification, learning pages (how the organisation works, role, "when numbers disagree"), glossary, quiz.
   - **Semantic model page** whenever the kit has a warehouse, marts or a dashboard: the tables (facts and dimensions), relationships and every measure with its formula in the stack's language (DAX for Power BI and Fabric, SQL or dbt metrics for Snowflake, BigQuery and DuckDB, LookML for Looker, calculated fields for Tableau), each with a plain description. Fill `KIT.semantic`.
   - **Capability modules:** one page or section per module switched on: `access` (M1), `release` (M2), `feeds` (M3, M4, M7, M8), `tuning` (M6), and a note or learn section for M5. Name the lineage layers Bronze, Silver and Gold when M3 is on.
   - **Guided tour:** fill `KIT.tour` with 10 to 20 steps that walk through the system once, in the order a new hire would meet it, and end at the reading pages and quiz.
   - **By role family** (see the table in `templates/05-preview-plan.md`): for example pipeline monitor, data quality and lineage for engineers; dashboards for analysts and BI; model pages for data scientists.
   - **One page or page group per duty** `D1`, `D2`, ... that the preview can show. Map every duty to a page or mark it "not in the preview" with the reason.
   - **Size follows the job description.** Build in **waves**: wave 1 is the overview, the main pages for the most important duties, verification and learning, about 10 to 16 pages. Later waves add up to about 8 pages each.
2. Write wave 1: the `pages` section of `my-kit/preview/js/kit/kit.js`, `my-kit/preview/js/kit/learn.js` (sections, glossary of 25 to 40 terms, quiz of 6 to 10 questions), and any `ops` the pages need in the generator (pipeline stages and runs, lineage nodes and edges, model scores). Use only the page types in `preview-template/README.md`. In learning text, every figure is a `{{metric:...}}` placeholder.
3. Make it look like the real tools: name pipeline stages, lineage nodes and SQL snippets in the student's stack (for example BigQuery and Dataform, not Snowflake and dbt, if that is the job). Set each dashboard's `look` to the dashboard tool from the profile.
4. Run `node tools/export-kit.js` (checks must still pass), then `node tools/check-preview.js` (every page must PASS).
5. Tell the student how to open it: `my-kit/preview-standalone.html` in any browser. **Ask** whether they want it published as a Claude artifact; publish only after a yes, and say it is private until they share it.
6. For later waves: when the student says "add wave 2" (or names duties), repeat steps 2 to 5 for the next pages and update the plan.

**Student:** Press "Guided tour" and follow it to the end. Then read the reading pages and glossary, and take the quiz. Click through every page. Press "Run pipeline" if there is one. Open the semantic model and check that every measure has a formula and a description. Does it look and behave like the real job? Is any duty missing?

---

## Stage 6. Part 6: the reference build

**Do:** Build the real thing in the student's stack (or the local route), so it reproduces the answer key. Write code under `my-kit/build/` and document it in `my-kit/06-reference-build.md` using `templates/06-reference-build.md`.

**Before writing any code, make sure Git will save `my-kit/build/`.** The repository's `.gitignore` has a general `build/` rule (meant for Python packaging), which hides this folder. Run `git check-ignore -v my-kit/build/build.py`; if it prints a rule, ask the student, then add these lines to the end of `.gitignore` so the code is saved but what a run produces is not:

```
!my-kit/build/
my-kit/build/out/
my-kit/build/warehouse/
my-kit/build/*.xlsx
my-kit/build/*.log
```

Run the same check again: it must print nothing. Record the change in `my-kit/PROGRESS.md` under Decisions.

What to build, by role family (build the primary family's column; add the secondary family's core item if there is one):

| Role family | Must build | Proves |
|---|---|---|
| data-engineer | Load the CSV files into the warehouse (raw layer); staging and mart models; orchestration (a DAG or a scheduled job that runs the layers in order); data quality tests; a run log | The pipeline loads, transforms and tests the data, and the marts reproduce the answer key |
| analytics-engineer | Staging and mart models with tests and documentation (dbt, Dataform or SQL); metric definitions in one place; a short "how to add a model" note | The marts and metrics reproduce the answer key; the tests find the planted issues |
| data-analyst | Load the data; the analysis queries; a short findings memo with charts | The analysis reproduces the answer key and answers 5 stakeholder questions |
| bi-developer | A semantic model (tables, relationships, measures) and the report pages from the preview, in the dashboard tool | Every measure reproduces the answer key |
| data-scientist | A notebook: load, explore, features, a baseline model, evaluation on a properly held-out set; a model card | The data checks pass; the model beats a simple baseline; the evaluation avoids leakage |
| ml-engineer | The data scientist's model as a scheduled scoring job with input checks, saved model versions and monitoring | Scores are reproducible and monitored |

**Capability modules:** for every module switched on, also build its "Build requirement" and record its "Proof" (see `modules/M*.md`), in the student's stack where the guide is tested and on the local route otherwise. Write every proof to `my-kit/build/checks.json` (`[{ "module": "M4", "check": "...", "expected": ..., "actual": ..., "pass": true }]`) and summarise it in `my-kit/06-reference-build.md`. A complete worked example with all eight modules is `examples/data-engineer-demo/build/`.

Rules:
- Load the CSV files from `my-kit/data/`. Do not regenerate data in the warehouse.
- Follow each tool's guide in `stacks/`. Ask before creating anything in the cloud, each time.
- Work in small steps, each with a check the student runs (row counts after loading, test results after transforming, figures after modelling).
- Finish by writing `my-kit/build/actuals.json` (format at the top of `tools/compare-totals.js`) from the build's own outputs, and run `node tools/compare-totals.js`. All figures must match. A worked local example: `examples/retail-demo/local-build/`.

**Student:** Run each check yourself. Can you explain how one answer-key figure flows from a CSV file to your final output?

---

## Stage 7. Part 7: the verification checklist

**Do:** Fill `templates/07-verification-checklist.md` into `my-kit/07-verification-checklist.md`:
- The answer-key comparison (paste the `compare-totals.js` result).
- Tie-outs: totals that must agree between layers or reports, and the result of each.
- The planted issues: how each was found in the build, and what should be done about it.
- One line per capability module: its proof from `my-kit/build/checks.json`, and what the student checked by hand.
- The "before anyone else sees this" checklist, specific to this role and stack.
- Then go back to parts 1 to 3 and replace every `[figure after stage 4]` with the value from `my-kit/expected-totals.json`.

**Student:** Tick each line yourself. Sign the checklist only when you could defend each tick in front of a manager.

---

## Stage 8. Wrap up

**Do:**
1. Write `my-kit/README.md`: what the kit is, the role and stack, how to open the preview, how to rerun the build and checks, and the open items.
2. Write `my-kit/08-practice-questions.md`: 10 questions a stakeholder would ask in the first month, each with where in the kit the answer is. (These are for a mock stakeholder meeting.)
3. Mark all stages done in `PROGRESS.md` and suggest a final commit.

**Student:** Practise answering the 10 questions without the AI assistant. That is the skill the kit is for.
