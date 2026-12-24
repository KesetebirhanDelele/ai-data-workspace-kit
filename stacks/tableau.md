# Tableau

**Status:** Untested. Steps follow Tableau's documentation; check the links before relying on any detail.
**Used for:** dashboards.
**Official documentation:** [Tableau MCP](https://tableau.github.io/tableau-mcp/docs/intro) (GitHub: [tableau/tableau-mcp](https://github.com/tableau/tableau-mcp)) · [Tableau Public](https://public.tableau.com/) · [Tableau Desktop](https://www.tableau.com/products/desktop)

## Account and cost

- **Tableau Public:** free. Workbooks are saved **publicly** on the web. Fine for the kit's synthetic data; never for real data.
- **Tableau Desktop or Tableau Cloud:** trial, then paid. Check the current trial length.

## Install

Tableau Public desktop app, or Tableau Desktop (trial). Node.js 22 or later if you use the MCP server.

## Connect the AI assistant

**Important limit:** Tableau's official MCP server lets the assistant **read and query published data sources** (through Tableau's VizQL Data Service). It does **not** build workbooks or dashboards. So, unlike Power BI, the assistant cannot build the dashboard for you here:

- The assistant writes the **dashboard specification**: each sheet, its fields, filters and calculated fields (with exact formulas), taken from the preview's dashboard pages.
- You build the sheets in Tableau, following the specification. This is a realistic part of the job.
- With Tableau Cloud or Server and a published data source, the MCP server can then **check** the figures by querying the data source.

The MCP server can be self-hosted (npm package; Tableau's docs name it `@tableau/mcp-server`, while some directories list a different name, so check the official docs) or used as Tableau's hosted service with your own sign-in. Third-party servers with similar names are not Tableau's.

## Read-only connection test

- Without the MCP server: open `my-kit/data/fact_*.csv` in Tableau and check the row count matches `rowCounts` in `my-kit/expected-totals.json`.
- With the MCP server: ask the assistant to list your published data sources.

## Load the practice data

Connect to the CSV files in `my-kit/data/` (Text file connection). Relate fact and dimension tables on their keys in the data model view. Set field types explicitly (`month` as string or date on purpose).

## Build steps for the reference build

1. One calculated field per metric id (for example `SUM([net_sales])`); for ratios, compute numerator and denominator separately so they aggregate correctly.
2. Sheets and dashboards matching the preview's dashboard pages and filters.
3. Check each figure against the answer key with the period filter set, and record the values in `my-kit/build/actuals.json`.

## Known problems

| Problem | Fix |
|---|---|
| Ratios wrong at total level | Use `SUM(a)/SUM(b)`, not `AVG(a/b)`. |
| Two date bases (e.g. sale month and return month) | Use separate date fields; never relate both to one calendar without thinking. |
| Workbook saved publicly by accident | Tableau Public is always public. Synthetic data only. |

## Clean up

Delete workbooks from your Tableau Public profile or site.
