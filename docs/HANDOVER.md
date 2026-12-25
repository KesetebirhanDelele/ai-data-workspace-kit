# Handover: AI Data Workspace Kit, version 1

**For:** the course owner reviewing the kit for the school. **Date:** 24 December 2026.

## In one paragraph

A student brings a job description for any data role, in a company, a government agency or a non-profit. Instead, they can bring a short prompt for one deliverable, such as "a production-grade Power BI dashboard for insurance claims"; the assistant then writes a complete draft brief first, lists what it assumed and asks 3 to 5 questions. They set up an AI workspace by following a step-by-step guide, then tell the AI assistant to follow one build file. The assistant reads the job description, works out the industry, the role and the employer's tools, and builds seven things for that job: a business primer, a role playbook, a metric dictionary with traps, practice data, an interactive preview of the finished product, the real build in the employer's tools (or a free local version), and a verification checklist. The student approves each stage and must be able to explain every number. It is the practical companion to the course outline "AI workspace addendum for data analytics".

## What to look at first (about 30 minutes)

1. **The interactive preview demo:** open `preview-template/preview-standalone.html` in a browser. It is the kind of product every student kit includes: a 17-page console for a fictional retailer, with pipeline monitor, data quality, lineage, a semantic model tab (every measure with its formula and description), dashboards, a data science page, reading pages, a glossary and a quiz. Press "Guided tour" for a 16-step walk-through, then "Run pipeline" and try the quiz.
2. **The student journey:** `README.md`, then `setup/SETUP.md` (10 steps, each with a check).
3. **The build file:** `BUILD-KIT.md` (8 stages, each with "what the student checks").
4. **The mature example:** `examples/health-insurance/console-health/index.html` (51 pages, the project the kit was designed from).
5. **For engineering roles:** `examples/data-engineer-demo/README.md`. A data platform engineer kit with all eight capability modules (access control, CI/CD and environments, layers, incremental loading, history, tuning, monitoring, source changes), each with a proof.
6. **A finished student-style kit:** `examples/marketing-analyst-pilot/README.md`. The first full run of the build file on a real job posting (anonymised): a marketing and communications data analyst kit with a 19-page preview, a findings memo, a lead model, an Excel tie-out and a Power BI report.

## What is proven

- The demo's practice data passes all 9 integrity checks, and its planted data issues appear exactly as designed.
- All 17 demo pages render without errors in an automated browser check; the interactive parts, including the full guided tour, worked in automated runs.
- **The answer-key idea works.** A separate SQL warehouse, built only from the exported CSV files, reproduced all 13 answer-key figures exactly. This is what lets a student check their own build.
- The Power BI and Fabric route worked on the health insurance example (November 2026).
- **A full run on a new job description worked.** A marketing and communications data analyst kit went through all 8 stages: a 19-page preview, and 15 of 15 answer-key figures matched in the database, in Excel and in Power BI. Its checklist is waiting for the student's signature. It is kept in `examples/marketing-analyst-pilot/` and still passes from there (rerun 24 December 2026).
- **Engineering modules work on the local route.** The data platform engineer test kit passes 28 of 28 build checks with 20 of 20 figures matching; a deliberately wrong change is caught by the checks and refused for production.

## What is not proven yet

- **Only the kit's author has run the build file from start to finish** (the marketing pilot). A run by a student or instructor who did not write it is the next test.
- The CI workflow has not run on GitHub itself, and no module has been run on a cloud stack (Snowflake, Fabric, BigQuery).
- **Prompt mode** (starting from a short prompt instead of a job description) is written but has not been run by a student yet.
- The Snowflake, BigQuery, Tableau, dbt and notebook guides follow vendor documentation but are marked **untested**.
- Not tried on macOS or with GitHub Copilot.
- Tool prices and trial terms were not checked; each guide says to confirm them.

## Decisions for the course owner

| Decision | Recommendation |
|---|---|
| Pilot or full launch | A small pilot cohort, each student with their own job description, measured on finishing all seven parts and on a mock stakeholder meeting |
| Which AI assistant students use | One per cohort for support (the kit is written for Claude Code; Copilot should work but is untested) |
| Cloud accounts | Students start on the local route; cloud trials only when the course reaches the reference build, so trials do not expire mid-course |
| Who maintains the tool guides | One instructor reviews `stacks/` each term and promotes guides from "untested" to "tested" after a student run |

## Risks

| Risk | How the kit handles it |
|---|---|
| Students trust AI output without checking | Answer key, comparison script, planted issues, signed checklist; the student approves every stage |
| AI-written industry content is plausible but wrong | Every primer and dictionary ends with "Confirm with your manager"; figures come only from the generator |
| Tools and trials change | Free local route for every layer; guides marked tested or untested with links to vendor pages |
| Privacy | Synthetic data only, fictional organisations (never a real company or agency), no secrets in chat or files (enforced in the assistant's rules and the Git ignore file) |

## Recommended next steps

1. Review the demo preview and the build file.
2. Run one pilot kit from a real job description and one from a short prompt (instructor or a strong student), and fix the build file where the AI stumbles.
3. Decide the four questions above.
4. Pilot with a small cohort.
