"""Step 6 of the reference build: write the three Power BI report pages from the preview's page designs.

    .venv/Scripts/python examples/marketing-analyst-pilot/build/make_report.py --force

It replaces every page in examples/marketing-analyst-pilot/build/powerbi/Larkfield.Report, so it needs --force. Close the file in Power BI
Desktop first, or reload it afterwards. Pages hold no typed figures: every number comes from a measure in the model.
"""
import hashlib
import json
import shutil
import sys
from pathlib import Path

if "--force" not in sys.argv:
    sys.exit("This replaces all report pages. Add --force if that is what you want.")
ROOT = Path(__file__).resolve().parent / "powerbi/Larkfield.Report/definition"
MODEL = Path(__file__).resolve().parent / "powerbi/Larkfield.SemanticModel/definition/tables"
S = "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/"
BLUE, ORANGE, INK, MUTED = "#257DE0", "#F47230", "#191919", "#666666"
AGES = {"18-34": "#84B9F3", "35-54": "#257DE0", "55+": "#0F4A96"}   # ordered groups: one colour, light to dark

# Which table holds each measure, read from the model so a renamed measure stops the script.
HOME = {line.split("'")[1]: f.stem for f in MODEL.glob("*.tmdl") for line in f.read_text(encoding="utf-8").splitlines()
        if line.startswith("\tmeasure '")}
HOME.update({line.split()[1]: f.stem for f in MODEL.glob("*.tmdl") for line in f.read_text(encoding="utf-8").splitlines()
             if line.startswith("\tmeasure ") and "'" not in line})

lit = lambda v: {"expr": {"Literal": {"Value": v}}}
text = lambda v: lit("'" + v.replace("'", "''") + "'")
num = lambda v: lit(f"{v}D")
yes, no = lit("true"), lit("false")
colour = lambda v: {"solid": {"color": text(v)}}


def column(ref, source=None):
    table, name = ref.split(".")
    return {"Column": {"Expression": {"SourceRef": {"Source": source} if source else {"Entity": table}}, "Property": name}}


def field(ref, label=None):
    if "." in ref and ref.split(".")[0].startswith(("dim_", "fact_")):
        p = {"field": column(ref), "queryRef": ref, "nativeQueryRef": ref.split(".")[1]}
    else:
        p = {"field": {"Measure": {"Expression": {"SourceRef": {"Entity": HOME[ref]}}, "Property": ref}},
             "queryRef": f"{HOME[ref]}.{ref}", "nativeQueryRef": ref}
    if label:
        p["displayName"] = label
    return p


def only(name, ref, values, hidden=True):
    """A filter that keeps the listed values."""
    return {"name": name, "field": column(ref), "type": "Categorical", "isHiddenInViewMode": hidden,
            "filter": {"Version": 2, "From": [{"Name": "t", "Entity": ref.split(".")[0], "Type": 0}],
                       "Where": [{"Condition": {"In": {"Expressions": [column(ref, "t")], "Values": [[lit("'" + v + "'")["expr"]] for v in values]}}}]}}


MILLIONS = {"Media spend", "Commercial conversion spend", "Paid conversion value"}   # $11.79M on a card, not $12M


def precise(prop, measures):
    """Click-through rate needs two decimals: at one decimal every age band looks the same."""
    return [{"properties": {prop: lit("2L")}, "selector": {"metadata": f"{HOME[m]}.{m}"}} for m in measures if m == "Click-through rate"]


class Page:
    def __init__(self, pid, title, intro, filters=None):
        # Power BI expects page folders named with a 20-character id, so make a fixed one from the short name.
        self.pid = hashlib.sha1(pid.encode()).hexdigest()[:20]
        self.short, self.title, self.filters, self.visuals = pid, title, filters or [], []
        self.textbox("title", (24, 12, 860, 88), [[(title, 28, True, INK)], [(intro, 15, False, MUTED)]])

    def add(self, name, box, kind, roles=None, objects=None, title=None, sub=None, alt=None, filters=None, sort=None, chrome=None, show_empty=()):
        x, y, w, h = box
        z = (len(self.visuals) + 1) * 1000
        v = {"visualType": kind}
        if roles:
            v["query"] = {"queryState": {r: {"projections": p, **({"showAll": True} if r in show_empty else {})} for r, p in roles.items()}}
            if sort:
                v["query"]["sortDefinition"] = {"sort": [{"field": field(sort[0])["field"], "direction": sort[1]}], "isDefaultSort": False}
        if objects:
            v["objects"] = objects
        c = dict(chrome or {})
        if title:
            c["title"] = [{"properties": {"show": yes, "text": text(title), "heading": text("Heading3"), "titleWrap": yes}}]
        if sub:
            c["subTitle"] = [{"properties": {"show": yes, "text": text(sub), "titleWrap": yes}}]
        if alt:
            c["general"] = [{"properties": {"altText": text(alt)}}]
        if c:
            v["visualContainerObjects"] = c
        out = {"$schema": S + "visualContainer/2.14.0/schema.json", "name": f"{self.short}-{name}",
               "position": {"x": x, "y": y, "z": z, "width": w, "height": h, "tabOrder": z}, "visual": v}
        if filters:
            out["filterConfig"] = {"filters": filters}
        self.visuals.append(out)

    def textbox(self, name, box, paragraphs, card=False):
        paras = [{"textRuns": [{"value": t, "textStyle": {"fontFamily": "Segoe UI Semibold" if b else "Segoe UI", "fontSize": f"{s}px", "color": c}}
                               for t, s, b, c in runs], "horizontalTextAlignment": "left"} for runs in paragraphs]
        pad = num(12 if card else 0)
        self.add(name, box, "textbox", objects={"general": [{"properties": {"paragraphs": paras}}]}, chrome={
            "background": [{"properties": {"show": yes if card else no}}], "border": [{"properties": {"show": no}}],
            "padding": [{"properties": {k: pad for k in ("top", "bottom", "left", "right")}}]})

    def note(self, box, heading, lines):
        self.textbox("note", box, [[(heading, 18, True, INK)]] + [[(a + " ", 15, True, INK), (b, 15, False, INK)] for a, b in lines], card=True)

    def slicers(self, items):
        w, gap = 232, 8
        x = 1896 - len(items) * w - (len(items) - 1) * gap
        for ref, label in items:
            self.add("slicer-" + ref.split(".")[1], (x, 16, w, 80), "slicer", {"Values": [field(ref)]},
                     {"data": [{"properties": {"mode": text("Dropdown")}}], "header": [{"properties": {"show": yes, "text": text(label)}}]},
                     alt=f"Filter: {label}")
            x += w + gap

    def cards(self, measures, alt):
        shown = [{"properties": {"labelDisplayUnits": num(1000000), "labelPrecision": lit("2L")}, "selector": {"metadata": f"{HOME[m]}.{m}"}}
                 for m in measures if m in MILLIONS] + precise("labelPrecision", measures)
        self.add("cards", (24, 112, 1872, 120), "cardVisual", {"Data": [field(m) for m in measures]}, {"value": shown} if shown else None, alt=alt)

    def bars(self, name, box, by, measure, title, sub, alt, filters=None):
        self.add(name, box, "clusteredBarChart", {"Category": [field(by)], "Y": [field(measure)]},
                 {"dataPoint": [{"properties": {"defaultColor": colour(BLUE)}}], "labels": [{"properties": {"show": yes}}],
                  "valueAxis": [{"properties": {"show": no, "gridlineShow": no}}],
                  "categoryAxis": [{"properties": {"showAxisTitle": no}}]},
                 title, sub, alt, filters, (measure, "Descending"))

    def table(self, name, box, by, label, measures, title, sub, alt, filters=None, sort=None):
        self.add(name, box, "pivotTable", {"Rows": [field(by, label)], "Values": [field(m) for m in measures]},
                 {"columnHeaders": [{"properties": {"columnAdjustment": text("growToFit"), "autoSizeColumnWidth": yes, "wordWrap": yes}}],
                  **({"columnFormatting": f} if (f := precise("labelPrecision", measures)) else {})},
                 title, sub, alt, filters, sort)


def coloured(ref, colours, by_measure=False):
    """One fixed colour for each line or column group, so a filter never repaints it."""
    out = []
    for value, c in colours.items():
        sel = {"metadata": f"{HOME[value]}.{value}"} if by_measure else {
            "data": [{"scopeId": {"Comparison": {"ComparisonKind": 0, "Left": column(ref), "Right": lit(f"'{value}'")["expr"]}}}]}
        out.append({"properties": {"fill": colour(c)}, "selector": sel})
    return out


PERIOD = "1 October 2025 to 30 September 2026. Practice data: Larkfield and its clients are invented."
PAID = lambda n: [only(n, "dim_channel.channel_type", ["Paid"])]
TOP = [{"properties": {"show": yes, "position": text("Top"), "showTitle": no}}]

# ---- Page 1
a = Page("campaigns", "Campaign performance", PERIOD)
a.slicers([("dim_client.client_type", "Client type"), ("dim_channel.channel", "Channel"), ("dim_campaign.objective", "Campaign goal"), ("dim_campaign.region", "Region")])
a.cards(["Media spend", "Budget pacing", "Click-through rate", "Cost per click", "Cost per conversion"],
        "Five headline figures: media spend, budget pacing, click-through rate, cost per click and cost per conversion.")
a.add("trend", (24, 248, 1240, 400), "lineChart",
      {"Category": [field("dim_date.month")], "Series": [field("dim_channel.channel")], "Y": [field("Cost per conversion")]},
      {"dataPoint": coloured("dim_channel.channel", {"Paid search": BLUE, "Paid social": ORANGE}), "legend": TOP,
       "lineStyles": [{"properties": {"strokeWidth": num(3), "showMarker": yes, "markerSize": num(6)}}],
       "categoryAxis": [{"properties": {"showAxisTitle": no}}], "valueAxis": [{"properties": {"showAxisTitle": no, "start": num(0)}}]},
      "Cost per conversion by month: paid search and paid social",
      "Campaigns with a conversion goal. June 2026 is a little high for paid social because link tags were missing for one client.",
      "Line chart of cost per conversion by month for paid search and paid social.",
      [only("trendChannels", "dim_channel.channel", ["Paid search", "Paid social"])], ("dim_date.month", "Ascending"))
a.bars("cpa", (1280, 248, 616, 400), "dim_channel.channel", "Cost per conversion", "Cost per conversion by channel",
       "Display and video are mostly bought to be seen, not for actions", "Bar chart of cost per conversion for each paid channel.", PAID("cpaPaid"))
a.table("channels", (24, 664, 1240, 392), "dim_channel.channel", "Channel",
        ["Media spend", "Ad impressions", "Cost per 1,000 impressions", "Click-through rate", "Cost per click", "Paid conversions", "Conversion rate", "Cost per conversion"],
        "Channel comparison", "Paid channels only", "Table comparing the four paid channels on eight measures.", PAID("channelsPaid"), ("Media spend", "Descending"))
a.bars("spend", (1280, 664, 616, 392), "dim_channel.channel", "Media spend", "Media spend by channel", "Without agency fees",
       "Bar chart of media spend for each paid channel.", PAID("spendPaid"))

# ---- Page 2
b = Page("audience", "Audience and region", PERIOD)
b.slicers([("dim_client.client_type", "Client type"), ("dim_channel.channel", "Channel"), ("fact_ad_daily.age_band", "Age band"), ("dim_campaign.region", "Region")])
b.cards(["Media spend", "Ad impressions", "Click-through rate", "Cost per click", "Video completion rate"],
        "Five headline figures: media spend, ad impressions, click-through rate, cost per click and video completion rate.")
b.table("ages", (24, 248, 1100, 264), "fact_ad_daily.age_band", "Age band",
        ["Media spend", "Ad impressions", "Cost per 1,000 impressions", "Click-through rate", "Cost per click", "Video completion rate"],
        "Age bands compared", None, "Table comparing three age bands on six measures.")
b.table("regions", (24, 528, 1100, 344), "dim_campaign.region", "Region",
        ["Media spend", "Click-through rate", "Cost per click", "Paid conversions", "Conversion rate", "Cost per conversion"],
        "Regions compared", "Choose an age band and the conversion columns go blank on purpose", "Table comparing regions on six measures.",
        None, ("Media spend", "Descending"))
b.add("ages-by-channel", (1140, 248, 756, 624), "clusteredBarChart",
      {"Category": [field("dim_channel.channel")], "Series": [field("fact_ad_daily.age_band")], "Y": [field("Click-through rate")]},
      {"dataPoint": coloured("fact_ad_daily.age_band", AGES), "legend": TOP, "labels": [{"properties": {"show": yes, "labelPrecision": lit("2L")}}],
       "valueAxis": [{"properties": {"show": no, "gridlineShow": no}}], "categoryAxis": [{"properties": {"showAxisTitle": no}}]},
      "Click-through rate by channel and age band", "Choose the channel to suit the age group. No single age band is best everywhere.",
      "Bar chart of click-through rate for each paid channel, split into three age bands.", PAID("agesPaid"), ("Click-through rate", "Descending"))
b.note((24, 888, 1872, 168), "What this page cannot tell you", [
    ("Which age group converts best.", "Official conversions have no age band. To learn this, run separate ads and tagged links for each age group."),
    ("Whether a region is better.", "Each campaign targets one region. A difference may come from the campaign, not the place."),
    ("How many people were reached.", "Impressions count showings, not people.")])

# ---- Page 3
c = Page("roi", "Return on investment", "Commercial clients only. " + PERIOD, [only("roiCommercial", "dim_client.client_type", ["Commercial"], False)])
c.slicers([("dim_client.client_name", "Client"), ("dim_channel.channel", "Channel")])
c.cards(["Commercial conversion spend", "Paid conversion value", "Return on ad spend", "Qualified share of leads", "Cost per qualified lead"],
        "Five headline figures: commercial conversion spend, paid conversion value, return on ad spend, qualified share of leads and cost per qualified lead.")
two = {"Paid conversion value": BLUE, "Commercial conversion spend": ORANGE}
c.add("trend", (24, 248, 1240, 400), "clusteredColumnChart",
      {"Category": [field("dim_date.month")], "Y": [field(m) for m in two]},
      {"dataPoint": coloured(None, two, True), "legend": TOP, "categoryAxis": [{"properties": {"showAxisTitle": no}}],
       "valueAxis": [{"properties": {"showAxisTitle": no}}]},
      "Conversion value and spend by month", "December 2025 is empty because no commercial client ran a conversion campaign that month",
      "Column chart of conversion value and spend by month for commercial clients.", None, ("dim_date.month", "Ascending"), show_empty=("Category",))
c.bars("roas", (1280, 248, 616, 400), "dim_channel.channel", "Return on ad spend", "Return on ad spend by channel", "Dollars of value for each dollar of media",
       "Bar chart of return on ad spend for each paid channel.", PAID("roasPaid"))
c.table("clients", (24, 664, 1240, 272), "dim_client.client_name", "Client",
        ["Commercial conversion spend", "Paid conversion value", "Return on ad spend", "Sales leads", "Qualified share of leads", "Cost per qualified lead"],
        "Commercial clients compared", None, "Table comparing the four commercial clients on six measures.", None, ("Commercial conversion spend", "Descending"))
c.note((24, 944, 1240, 112), "Before you say \"return on investment\"", [
    ("It is not profit.", "Product costs, agency fees and staff time are left out."),
    ("The value is an estimate.", "Most conversions here are leads, not sales. Ask each client how it set the value."),
    ("Recent leads are unfinished.", "Cost per qualified lead stops at July 2026.")])
c.bars("forms", (1280, 664, 616, 392), "fact_lead.form_type", "Qualified share of leads", "Qualified share of leads by form type",
       "Leads with a final answer only", "Bar chart of the share of leads that qualified, for each form type.")


# ---- Write
def put(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")


pages = [a, b, c]
shutil.rmtree(ROOT / "pages", ignore_errors=True)
for p in pages:
    page = {"$schema": S + "page/2.1.0/schema.json", "name": p.pid, "displayName": p.title, "displayOption": "FitToPage", "height": 1080, "width": 1920,
            "objects": {"background": [{"properties": {"color": colour("#F5F6F8"), "transparency": num(0)}}]}}
    if p.filters:
        page["filterConfig"] = {"filters": p.filters}
    put(ROOT / f"pages/{p.pid}/page.json", page)
    for v in p.visuals:
        put(ROOT / f"pages/{p.pid}/visuals/{v['name']}/visual.json", v)
put(ROOT / "pages/pages.json", {"$schema": S + "pagesMetadata/1.1.0/schema.json", "pageOrder": [p.pid for p in pages], "activePageName": pages[0].pid})

# One period for the whole report, visible in the filter pane.
report = json.loads((ROOT / "report.json").read_text(encoding="utf-8"))
bound = lambda d: {"Literal": {"Value": f"datetime'{d}T00:00:00'"}}
report["filterConfig"] = {"filters": [{"name": "last12months", "field": column("dim_date.date"), "type": "Advanced", "filter": {
    "Version": 2, "From": [{"Name": "d", "Entity": "dim_date", "Type": 0}], "Where": [{"Condition": {"Between": {
        "Expression": column("dim_date.date", "d"), "LowerBound": bound("2025-10-01"), "UpperBound": bound("2026-09-30")}}}]}}]}
put(ROOT / "report.json", report)
print(f"Wrote {len(pages)} pages, {sum(len(p.visuals) for p in pages)} visuals.")
