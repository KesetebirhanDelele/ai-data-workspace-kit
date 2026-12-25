# AI Data Workspace Kit

Turn a job description, or a short prompt such as "a production-grade Power BI dashboard for insurance claims", into a working onboarding kit and prototype, built by an AI workspace and checked by you.

You bring a job description for any data role: data analyst, BI developer, BI officer, analytics engineer, data engineer or data scientist. The kit's build file reads it, works out the industry, the role and the tools the employer uses (Snowflake, BigQuery, Fabric, Databricks, Power BI, Tableau, Looker, dbt and so on), and builds seven things for that job:

| # | Part | What it answers |
|---|---|---|
| 1 | **Business primer** | What does this organisation exist to do, where does its money come from and go, and how is success judged (profit for a company; outcomes and service levels for a government agency or non-profit)? Who are the stakeholders and what do they worry about? |
| 2 | **Role playbook** | What will my days, weeks and month-ends look like? What do I ask in my first 30, 60 and 90 days? |
| 3 | **Metric dictionary with traps** | What are the numbers leadership watches, how is each calculated, and how does each go wrong? |
| 4 | **Practice data** | Synthetic data with a fixed seed, so it produces the same known totals every time. |
| 5 | **Interactive preview** | What does the finished product look like? A web page (a Claude artifact, or a file you open in any browser) that looks and behaves like the real pipeline, dashboard or model, plus pages to learn from. |
| 6 | **Reference build** | The real thing, in your own tools: warehouse code, pipeline, semantic model, dashboard or notebook. |
| 7 | **Verification checklist** | What must I check before anyone else sees this? Expected totals, tie-outs and checks that run on every rebuild. |

Parts 4, 5 and 6 share one data generator. The preview therefore shows the same numbers your real build must produce, so it doubles as the answer key.

**See it first:** open [preview-template/preview-standalone.html](preview-template/preview-standalone.html) in your browser. It is a demo of part 5 for a fictional outdoor clothing retailer, built from the sample analytics engineer job description.

## How to use it

1. **Set up your AI workspace.** Follow [setup/SETUP.md](setup/SETUP.md) step by step. It ends with a check that proves the workspace works.
2. **Choose your starting point** (fill in one):
   - **A job description** (best for preparing for a specific job): paste it into [job-description/JOB_DESCRIPTION.md](job-description/JOB_DESCRIPTION.md).
   - **A short prompt** (best for building one specific thing): write it in [job-description/PROJECT_PROMPT.md](job-description/PROJECT_PROMPT.md). The assistant writes a complete draft brief first, lists what it assumed, and asks you 3 to 5 questions; you change what you do not like.

   Samples of both are in [job-description/examples/](job-description/examples/).
3. **Run the build file.** In your AI assistant, type:

   > Follow BUILD-KIT.md

   The assistant works in stages and stops after each one for you to confirm. Your kit is written to the `my-kit/` folder.
4. **Verify.** Nothing in your kit is finished until the verification checklist passes and you can explain every number in it.

You can work through it with Claude Code (recommended) or another AI assistant that reads a project instruction file (for example GitHub Copilot agent mode). Without a Claude account, the preview opens as a normal web page in your browser.

## What is in this repository

| Folder or file | Purpose |
|---|---|
| [setup/](setup/) | Step-by-step workspace setup |
| [job-description/](job-description/) | Your starting point: a job description or a short prompt, plus samples of both |
| [BUILD-KIT.md](BUILD-KIT.md) | The build file: the step-by-step instructions the AI assistant follows |
| [templates/](templates/) | The required shape of each of the seven parts, so every kit can be reviewed and graded the same way |
| [stacks/](stacks/) | One guide per tool: how to install it, connect the AI assistant to it, load data and test the connection |
| [preview-template/](preview-template/) | The engine for the interactive preview, with a small working demo |
| [tools/](tools/) | Scripts: `check-workspace.js` (is my workspace ready), `export-kit.js` (practice data, checks, answer key), `check-preview.js` (every preview page renders), `bundle-preview.js` (one-file preview), `compare-totals.js` (does my build match the answer key) |
| [examples/health-insurance/](examples/health-insurance/) | A complete worked example (a fictional health plan): a 51-page preview console, Power BI model and report |
| [examples/retail-demo/](examples/retail-demo/) | The local reference build for the demo preview: SQL warehouse in DuckDB that reproduces the answer key |
| [modules/](modules/) | Capability modules for engineering roles (access control, CI/CD and environments, bronze/silver/gold layers, incremental loading, history tracking, query tuning, monitoring, source changes). Switched on by the job description |
| [examples/data-engineer-demo/](examples/data-engineer-demo/) | A complete test kit for a data platform engineer with all eight modules: preview, warehouse build, CI workflow, and a proof for each module |
| [AGENTS.md](AGENTS.md) and [CLAUDE.md](CLAUDE.md) | Rules the AI assistant follows in this workspace |
| [docs/](docs/) | Design decisions and the handover note for course owners |

## Ground rules

- **Synthetic data only.** Never put real organisation data, real people or customer, patient or resident records into this workspace.
- **No secrets in prompts or files.** Passwords, keys and tokens stay in your tools' own sign-in or in a local `.env` file that is never committed.
- **You sign off, not the AI.** The AI writes; you check. The verification checklist is the gate.
- **AI-written business content can sound right and be wrong.** Each primer and dictionary ends with a list of things to confirm with a real manager.

## Status

Version 1, December 2026. The Power BI and Microsoft Fabric route was proven on the health insurance example. The other tool guides follow each vendor's published documentation and are marked **untested** until a full student run passes on that tool. See [docs/DESIGN.md](docs/DESIGN.md).
