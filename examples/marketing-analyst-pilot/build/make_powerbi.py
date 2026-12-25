"""Step 5 of the reference build: write the Power BI project (model, joins and measures) from the kit's own definitions.

    .venv/Scripts/python examples/marketing-analyst-pilot/build/make_powerbi.py

It exports the database tables to examples/marketing-analyst-pilot/data/marts, then writes examples/marketing-analyst-pilot/build/powerbi/Larkfield.pbip.
Measure names, formulas and descriptions come from examples/marketing-analyst-pilot/preview/js/kit/kit.js, so the preview and Power BI agree.
It refuses to overwrite an existing project, because Power BI Desktop saves your changes there. Use --force to start again.
"""
import json
import re
import shutil
import subprocess
import sys
import uuid
from pathlib import Path

import duckdb

sys.stdout.reconfigure(encoding="utf-8")
HERE = Path(__file__).resolve().parent
KIT, ROOT = HERE.parent, HERE.parents[2]
PBI, MARTS, NAME = HERE / "powerbi", KIT / "data" / "marts", "Larkfield"
THEME = ROOT / "examples/health-insurance/powerbi/Claims360Health.Report/StaticResources/SharedResources/BaseThemes/Fluent2-CY26SU10.json"
if (PBI / f"{NAME}.pbip").exists() and "--force" not in sys.argv:
    sys.exit("The Power BI project already exists. Close it in Power BI Desktop, then use --force to replace it.")

# ---- Definitions from the kit
js = """
const p = process.argv[1]; require(p + '/engine/core.js'); require(p + '/kit/kit.js');
const K = globalThis.KIT;
console.log(JSON.stringify({ sem: K.semantic, cols: K.tables, metrics: Object.fromEntries(Object.entries(K.metrics).map(([k, m]) => [k, { label: m.label, fmt: m.fmt, definition: m.definition }])) }));
"""
kit = json.loads(subprocess.run(["node", "-e", js, (KIT / "preview/js").as_posix()], capture_output=True, check=True, encoding="utf-8").stdout)
sem, col_docs = kit["sem"], kit["cols"] or {}

# ---- What each table carries. Left out: client type, goal, region and month on the fact tables (they come from the
# joined tables), row numbers nobody reports on, and sales_calls (a data leak in the lead model).
COLUMNS = {
    "dim_client": "client_id client_name client_type service_area fiscal_year_end",
    "dim_campaign": "campaign_id campaign_name objective region start_date end_date budget video_length_sec",
    "dim_date": "date month quarter federal_fiscal_year",
    "dim_channel": "channel channel_type",
    "fact_ad_daily": "date campaign_id client_id channel age_band spend impressions clicks video_starts video_completions platform_conversions after_end_date",
    "fact_web_daily": "date client_id channel campaign_id sessions engaged_sessions conversions conversion_value",
    "fact_media_plan": "month_start campaign_id client_id channel planned_spend",
    "fact_media_invoice": "invoice_id month_start client_id channel invoiced_amount",
    "fact_social_post": "post_id publish_date client_id platform format topic impressions reactions comments shares saves",
    "fact_lead": "created_date client_id campaign_id channel company_size form_type pages_viewed returning_visitor qualified",
}
KEYS = {"dim_client": "client_id", "dim_campaign": "campaign_id", "dim_date": "date", "dim_channel": "channel"}
HOME = {"Media": "fact_ad_daily", "Results": "fact_web_daily", "Commercial": "fact_lead", "Website": "fact_web_daily",
        "Social": "fact_social_post", "Checking": "fact_ad_daily"}
FORMAT = {"money": "$#,##0", "usd2": "$#,##0.00", "pct": "0.0%", "num": "#,##0", "dec": "0.00"}
# database type: (Power BI type, Power Query type)
TYPES = {"VARCHAR": ("string", "type text"), "DATE": ("dateTime", "type date"), "BIGINT": ("int64", "Int64.Type"),
         "INTEGER": ("int64", "Int64.Type"), "BOOLEAN": ("boolean", "type logical"), "DECIMAL(14,2)": ("decimal", "Currency.Type")}

# ---- Measures
AGE = "fact_ad_daily[age_band]"
measures = {t: [] for t in COLUMNS}
for m in sem["measures"]:
    d = kit["metrics"][m["metric"]]
    dax = m["expression"]
    # Only the ad table has ages. Without this guard, picking an age would leave these numbers unchanged and wrong.
    if re.search(r"fact_(?!ad_daily)", dax):
        dax = f"IF (\n  NOT ISFILTERED ( {AGE} ),\n" + "\n".join("  " + x for x in dax.split("\n")) + "\n)"
    home = "fact_media_plan" if m["metric"] == "planned_spend" else HOME[m["folder"]]
    measures[home].append((m.get("name") or d["label"], dax, FORMAT[d["fmt"]], m["folder"], d["definition"]))
measures["fact_media_invoice"].append(("Invoiced amount", f"IF (\n  NOT ISFILTERED ( {AGE} ),\n  SUM ( fact_media_invoice[invoiced_amount] )\n)",
                                       FORMAT["money"], "Checking", "What the ad platforms billed. Compare it with media spend."))

# ---- Export the tables
con = duckdb.connect(str(HERE / "warehouse.duckdb"), read_only=True)
MARTS.mkdir(parents=True, exist_ok=True)
schema = {}
for t, cols in COLUMNS.items():
    names = cols.split()
    schema[t] = {r[0]: r[1] for r in con.execute(f"describe select {', '.join(names)} from marts.{t}").fetchall()}
    con.execute(f"copy (select {', '.join(names)} from marts.{t} order by all) to '{(MARTS / t).as_posix()}.parquet' (format parquet)")
con.close()

# ---- Write the model
model = PBI / f"{NAME}.SemanticModel"
report = PBI / f"{NAME}.Report"
for folder in (model, report):
    if folder.exists():
        shutil.rmtree(folder)
(model / "definition/tables").mkdir(parents=True)


def put(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text if isinstance(text, str) else json.dumps(text, indent=2) + "\n", encoding="utf-8", newline="\n")


flat = lambda s: re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", s or "")).strip()
descs = {t["name"]: f"{t['desc']} One row per {t['grain']}." for t in sem["tables"]}
joined = {(r["from"], r["fromCol"]) for r in sem["relationships"]}
used = set(re.findall(r"(\w+)\[(\w+)\]", " ".join(x[1] for v in measures.values() for x in v)))
for t in COLUMNS:
    out = [f"/// {flat(descs[t])}", f"table {t}"]
    if t == "dim_date":
        out.append("\tdataCategory: Time")
    out.append("")
    for name, dax, fmt, folder, desc in measures[t]:
        out += [f"\t/// {flat(desc)}", f"\tmeasure '{name}' ="] + ["\t\t\t" + x for x in dax.split("\n")]
        out += [f"\t\tformatString: {fmt}", f"\t\tdisplayFolder: {folder}", ""]
    docs = (col_docs.get(t) or {}).get("columns", {})
    for c, dbtype in schema[t].items():
        kind = TYPES[dbtype][0]
        number_in_measure = (t, c) in used and kind in ("int64", "decimal")
        if docs.get(c):
            out.append(f"\t/// {flat(docs[c])}")
        out += [f"\tcolumn {c}", f"\t\tdataType: {kind}"]
        if (t, c) in joined or (KEYS.get(t) == c and c.endswith("_id")) or number_in_measure:
            out.append("\t\tisHidden")
        if KEYS.get(t) == c:
            out.append("\t\tisKey")
        if kind == "dateTime":
            out.append("\t\tformatString: yyyy-mm-dd")
        out += ["\t\tsummarizeBy: none", f"\t\tsourceColumn: {c}", ""]
    typed = ", ".join(f'{{"{c}", {TYPES[x][1]}}}' for c, x in schema[t].items())
    out += [f"\tpartition {t} = m", "\t\tmode: import", "\t\tsource =", "\t\t\t\tlet",
            f'\t\t\t\t    Source = Parquet.Document(File.Contents(DataFolder & "\\{t}.parquet")),',
            f"\t\t\t\t    Typed = Table.TransformColumnTypes(Source, {{{typed}}})", "\t\t\t\tin", "\t\t\t\t    Typed", ""]
    put(model / f"definition/tables/{t}.tmdl", "\n".join(out))

put(model / "definition/relationships.tmdl", "\n".join(
    f"relationship {r['from']}_{r['fromCol']}\n\tfromColumn: {r['from']}.{r['fromCol']}\n\ttoColumn: {r['to']}.{r['toCol']}\n" for r in sem["relationships"]))
put(model / "definition/expressions.tmdl", "/// Folder with the exported tables. Change it if the kit moves to another computer.\n"
    f'expression DataFolder = "{MARTS}" meta [IsParameterQuery=true, Type="Text", IsParameterQueryRequired=true]\n')
put(model / "definition/database.tmdl", "database\n\tcompatibilityLevel: 1606\n")
put(model / "definition/model.tmdl", "model Model\n\tculture: en-US\n\tdefaultPowerBIDataSourceVersion: powerBI_V3\n\tdiscourageImplicitMeasures\n"
    "\tsourceQueryCulture: en-US\n\nannotation __PBI_TimeIntelligenceEnabled = 0\n\n" + "\n".join(f"ref table {t}" for t in COLUMNS) + "\n")
put(model / "definition.pbism", {"version": "4.2", "settings": {}})

# ---- An empty report page, so the project opens. Report pages are built on top of this later.
base = "https://developer.microsoft.com/json-schemas/fabric/"
put(report / "definition.pbir", {"$schema": base + "item/report/definitionProperties/2.0.0/schema.json", "version": "4.0", "datasetReference": {"byPath": {"path": f"../{NAME}.SemanticModel"}}})
put(report / "definition/version.json", {"$schema": base + "item/report/definition/versionMetadata/1.0.0/schema.json", "version": "2.0.0"})
put(report / "definition/report.json", {
    "$schema": base + "item/report/definition/report/3.3.0/schema.json",
    "themeCollection": {"baseTheme": {"name": THEME.stem, "reportVersionAtImport": {"visual": "2.14.0", "report": "3.4.0", "page": "2.3.1"}, "type": "SharedResources"}},
    "resourcePackages": [{"name": "SharedResources", "type": "SharedResources", "items": [{"name": THEME.stem, "path": f"BaseThemes/{THEME.name}", "type": "BaseTheme"}]}],
    "settings": {"useStylableVisualContainerHeader": True, "exportDataMode": "AllowSummarized", "defaultDrillFilterOtherVisuals": True, "useEnhancedTooltips": True}})
page = "a1c0larkfield0000001"
put(report / "definition/pages/pages.json", {"$schema": base + "item/report/definition/pagesMetadata/1.1.0/schema.json", "pageOrder": [page], "activePageName": page})
put(report / f"definition/pages/{page}/page.json", {"$schema": base + "item/report/definition/page/2.1.0/schema.json", "name": page,
    "displayName": "Campaign performance", "displayOption": "FitToPage", "height": 1080, "width": 1920})
themes = report / "StaticResources/SharedResources/BaseThemes"
themes.mkdir(parents=True)
shutil.copy(THEME, themes / THEME.name)
for folder, kind in ((model, "SemanticModel"), (report, "Report")):
    put(folder / ".platform", {"$schema": base + "gitIntegration/platformProperties/2.0.0/schema.json", "metadata": {"type": kind, "displayName": NAME},
        "config": {"version": "2.0", "logicalId": str(uuid.uuid5(uuid.NAMESPACE_URL, f"larkfield-practice-kit/{kind}"))}})
put(PBI / f"{NAME}.pbip", {"$schema": base + "pbip/pbipProperties/1.0.0/schema.json", "version": "1.0", "artifacts": [{"report": {"path": f"{NAME}.Report"}}], "settings": {"enableAutoRecovery": True}})
print(f"Wrote {NAME}.pbip: {len(COLUMNS)} tables, {len(sem['relationships'])} joins, {sum(map(len, measures.values()))} measures.")
print("Open it in Power BI Desktop and click Refresh.")
