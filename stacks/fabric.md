# Microsoft Fabric

**Status:** Tested November 2026 on the health insurance example: Lakehouse created, CSV files uploaded to OneLake, semantic model deployed through the Power BI Modeling MCP server, report published, daily refresh scheduled. dbt on Fabric was **not** tested.
**Used for:** lakehouse and warehouse, cloud semantic models, published Power BI reports, scheduled refresh.
**Official documentation:** [Fabric trial](https://learn.microsoft.com/en-us/fabric/fundamentals/fabric-trial) · [Fabric REST APIs](https://learn.microsoft.com/en-us/rest/api/fabric/) · [dbt-fabric adapter](https://learn.microsoft.com/en-us/fabric/data-warehouse/tutorial-setup-dbt)

## Account and cost

- The Fabric trial gives free access for **60 days** (Microsoft's trial page). It needs a work or school account; personal email accounts may not be accepted.
- Storage in OneLake may be charged separately from the trial capacity. Check billing before loading large data. The kit's data is small.
- Some features (for example the Fabric data agent) need a paid F2 or higher capacity.

## Install

- Sign in at [app.fabric.microsoft.com](https://app.fabric.microsoft.com) and start the trial. Create a workspace on the trial capacity.
- [Azure CLI](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli), then sign in with the browser and two-factor authentication: `az login --allow-no-subscriptions`.
- Power BI Desktop and the Power BI Modeling MCP server: see [power-bi.md](power-bi.md).

## Connect the AI assistant

- **Power BI Modeling MCP server** (local, runs next to Power BI Desktop): builds and tests the model, and can deploy it to a Fabric workspace. This is what worked in the example.
- **Azure CLI REST calls** (`az rest`) for everything else: creating the Lakehouse, uploading files, publishing the report, setting the refresh schedule.
- Microsoft also publishes cloud MCP servers and skills for Fabric. They are a different thing from the local modeling server, with similar names. Check which one a step needs.

## Read-only connection test

```
az rest --method get --url "https://api.fabric.microsoft.com/v1/workspaces" --resource "https://api.fabric.microsoft.com"
```

Expected: a JSON list that includes your workspace.

## Load the practice data

Create a Lakehouse in the workspace and upload `my-kit/data/*.csv` to its `Files/data` folder (in the browser, or with `az storage fs` against the OneLake endpoint for your region). Point the semantic model's data folder parameter at that location. The health insurance example's `powerbi/` folder shows a model that reads CSV files from OneLake.

## Build steps for the reference build

- BI developer: build the model locally (see power-bi.md), deploy it to the workspace, publish the report, set a scheduled refresh, and check the cloud report shows the answer-key figures.
- Data or analytics engineer: **dbt on Fabric needs a Fabric Warehouse, not a Lakehouse.** Create a Warehouse item, load the CSV files into it, then use `dbt-fabric`. (Untested in this kit.)

## Known problems

| Problem | Fix |
|---|---|
| dbt cannot connect to the Lakehouse | dbt-fabric targets a Warehouse. Create a Warehouse item. |
| Upload fails with the wrong endpoint | OneLake endpoints are regional (e.g. `northeurope-onelake...`). Use your workspace's region. |
| Trial expired mid-course | Start the trial no earlier than needed; keep the local route ready for every exercise. |

## Clean up

Delete the workspace items (report, semantic model, Lakehouse or Warehouse), then the workspace.
