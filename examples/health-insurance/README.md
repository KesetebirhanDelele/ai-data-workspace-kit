# Worked example: health insurance (Claims360 Health)

The reference project this kit was designed from. One person with AI assistants built it in October and November 2026 for a fictional regional health plan, **Harborview Health Plan**. All data is synthetic.

It is bigger and older than the kit's template: it was built by hand-guided sessions, not by `BUILD-KIT.md`. Use it to see what a mature kit can grow into.

## How it maps to the seven parts

| Part | Where it is | Notes |
|---|---|---|
| 1 Business primer | `console-health/claims360-health-field-guide.html` (business and role tabs) and the console's Learn pages | Combined with parts 2 and 3 in one field guide |
| 2 Role playbook | Field guide: 13 role use cases, day-to-day duties by role, "when I'm confused" | |
| 3 Metric dictionary | Field guide glossary (about 140 terms) and `powerbi/README.md` ("Basis for paid and incurred") | Includes the paid vs incurred trap |
| 4 Practice data | `console-health/js/data.js` and `ops.js` (seeded generator, seed 20260930) | About 19,500 members and 249,000 claims |
| 5 Interactive preview | `console-health/index.html` (51 pages) and `claims360-health-standalone.html` | Pipeline monitor, 24 data quality rules, lineage, 16 audit controls, close pack, loss ratio, drill-down analytics, guided tours |
| 6 Reference build | `powerbi/` (Power BI project: 22 tables, 22 relationships, 10 measures, 3 report pages) | Later deployed to a Microsoft Fabric trial workspace with a daily refresh (see below) |
| 7 Verification | `powerbi/export-csv.js` (13 checks against the console's own figures) and the expected totals in `powerbi/README.md` | |

## Try it

```
cd examples/health-insurance
node powerbi/export-csv.js
```

Writes `powerbi/data/*.csv` (about 51 MB, git-ignored) and prints 13 checks. All must PASS. Then open `console-health/index.html` in a browser.

To open the Power BI project, change the model's `DataFolder` parameter first: it holds a placeholder OneLake address. Point it at your local `powerbi/data` folder, or at your own Lakehouse `Files/data` folder.

## The prompts behind it

- `prompts/claims360-health-console.md`: a prompt that recreates the console. It was reconstructed afterwards from the finished code, because the original was not saved; it is labelled as such.
- `prompts/power-bi-engineering-agent.md`: the prompt that guided the first Power BI build (GitHub Copilot agent mode with the Power BI Modeling MCP server).

Both show students what a build prompt for a project of this size looks like.

## The lesson worth teaching

The first AI-built version showed **paid claims higher than incurred claims in 12 of 24 months**, which cannot happen. It looked right until a person checked the numbers. Paid was measured by payment date and incurred by service date: two different bases. The fix put both on the same basis and added checks that run on every rebuild. This is why every kit has a verification checklist and an answer key.

## How it was deployed to Fabric (summary)

- Azure CLI sign-in in the browser with two-factor authentication; no secrets in commands or files.
- A Lakehouse created in a Fabric trial workspace; the CSV files uploaded to its `Files/data` folder (member names removed before upload).
- The semantic model's data source switched from local files to the OneLake folder, then deployed to the workspace through the Power BI Modeling MCP server.
- The report published through the Fabric REST API; a daily refresh scheduled.

The original deployment log, with workspace identifiers, stays in the source project and is not part of this kit.
