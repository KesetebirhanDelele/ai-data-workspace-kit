# Power BI

**Status:** Tested November 2026 on the health insurance example: a 22-table model with 22 relationships and 10 measures, built with GitHub Copilot agent mode through the Power BI Modeling MCP server, each measure checked against known totals; three report pages saved in the PBIP format. In Claude Code the same server once timed out on start (30 seconds) and needed a reconnect.
**Used for:** semantic models (tables, relationships, DAX measures) and report pages.
**Official documentation:** [Power BI Desktop](https://learn.microsoft.com/en-us/power-bi/fundamentals/desktop-what-is-desktop) · [Power BI projects (PBIP)](https://learn.microsoft.com/en-us/power-bi/developer/projects/projects-overview) · Power BI Modeling MCP server: npm package `@microsoft/powerbi-modeling-mcp`

## Account and cost

Power BI Desktop is free (Windows only). Publishing and sharing online needs a Power BI or Fabric licence or trial; see [fabric.md](fabric.md). On a Mac, use the local route for the model and the preview for the dashboard, or a Windows virtual machine.

## Install

- Power BI Desktop from the Microsoft Store or Microsoft's download page.
- Node.js 22 or later (setup step 3).
- In Power BI Desktop, turn on saving as a **Power BI project (.pbip)** in preview features, so the model is saved as text files the assistant can read and Git can track.

## Connect the AI assistant

The Power BI Modeling MCP server runs on your computer and talks to the open Power BI Desktop file.

- Claude Code: add an MCP server that runs `npx -y @microsoft/powerbi-modeling-mcp@latest --start`, or install Microsoft's Power BI authoring plugin if your Claude Code offers it.
- VS Code with GitHub Copilot: add the same command as a server in `.vscode/mcp.json`.

The first start downloads the package and can be slow. If the assistant reports a timeout, run the command once in a terminal, then reconnect (`/mcp` in Claude Code).

## Read-only connection test

With a Power BI Desktop file open, ask the assistant: "List the tables and measures in the open Power BI model." Expected: the table names from your file, and no changes made.

## Load the practice data

In Power BI Desktop: **Get data > Text/CSV**, one query per file in `my-kit/data/` (or a folder query with a parameter for the folder path, as in the health insurance example). Set column types explicitly in Power Query; keep `month` as text or convert it to a date on purpose.

## Build steps for the reference build

1. Tables and types; check row counts against `rowCounts` in `my-kit/expected-totals.json`.
2. Relationships: one-to-many, single direction. Avoid many-to-many and two-way filters. Where two date paths conflict, make one inactive and use `USERELATIONSHIP`.
3. Measures: one per metric id in the dictionary, in a display folder. Do not name a measure the same as a column.
4. Test each measure against the answer key (a table visual with the measure and the period filter), and record the results in `my-kit/build/actuals.json`.
5. Report pages that match the preview's dashboard pages. The MCP server builds models, not pages: pages are made in Power BI Desktop, or written as PBIR files and opened in Desktop to check.

## Known problems

| Problem | Fix |
|---|---|
| MCP server timed out | Run the start command in a terminal once, then reconnect. |
| Measure name clashes with a column | Rename the measure (e.g. "Gross Premium" not "Premium"). |
| Two date relationships to one table rejected | Make one inactive; use `USERELATIONSHIP` in the measures that need it. |
| Paid shows higher than incurred (or any impossible comparison) | Measures are on different date bases. Put both on the same basis. This exact bug happened in the health insurance example. |

## Clean up

Nothing to remove locally beyond the files. Delete published items as described in fabric.md.
