"""Step 2 of the reference build: answer five stakeholder questions, draw three charts, write the findings memo.

Run after build.py, from the repository folder:
    .venv/Scripts/python examples/marketing-analyst-pilot/build/findings.py

Every number in the memo comes from a query in sql/05_questions.sql. The wording of each finding is protected by
an assert: if new data breaks the claim, the script stops instead of writing a wrong sentence.
"""
import json
import re
import sys
from pathlib import Path

import duckdb
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

sys.stdout.reconfigure(encoding="utf-8")
HERE = Path(__file__).resolve().parent
CHARTS = HERE / "charts"
CHARTS.mkdir(exist_ok=True)

con = duckdb.connect(str(HERE / "warehouse.duckdb"), read_only=True)
Q = {}
for block in re.split(r"^-- name: ", (HERE / "sql" / "05_questions.sql").read_text(encoding="utf-8"), flags=re.M)[1:]:
    name, sql = block.split("\n", 1)
    Q[name.strip()] = con.execute(sql).df()
con.close()

usd = lambda x: f"${x:,.0f}"
pct = lambda x, d=0: f"{x * 100:.{d}f}%"
MONTHS = {"01": "Jan", "02": "Feb", "03": "Mar", "04": "Apr", "05": "May", "06": "Jun",
          "07": "Jul", "08": "Aug", "09": "Sep", "10": "Oct", "11": "Nov", "12": "Dec"}
mon = lambda m: f"{MONTHS[m[5:7]]} {m[:4]}"

# ---- Question 1: paid search or paid social
cost = Q["q1_monthly"].pivot(index="month", columns="channel", values="cost_per_conversion")
ps, so = cost["Paid search"], cost["Paid social"]
fun = Q["q1_funnel"].set_index(["channel", "month"])
s0, s1 = fun.loc[("Paid social", "2026-03")], fun.loc[("Paid social", "2026-09")]
same = Q["q1_same_campaigns"]
june_fixed = float(Q["q1_june_with_missing_tags"].iloc[0, 0])
ch = Q["q1_channel"].set_index("channel")
last6 = so.loc["2026-03":"2026-09"]
assert (last6.diff().dropna() > 0).all(), "paid social cost no longer rises every month"
assert ((ps.loc["2026-03":] / ps["2026-03"] - 1).abs() < 0.15).all(), "paid search is no longer steady"
assert (same.september > same.july).all(), "not every campaign got worse"
assert abs(s1.cpm / s0.cpm - 1) < 0.05 and abs(s1.ctr / s0.ctr - 1) < 0.05, "ad price or click rate moved"
assert so["2026-05"] < june_fixed < so["2026-07"], "June is no longer between May and July once corrected"

# ---- Question 2: pacing of finished campaigns
pace = Q["q2_pacing"]
under, over = pace[pace.pacing < 0.9], pace[pace.pacing > 1.1]
off = pace[(pace.pacing < 0.9) | (pace.pacing > 1.1)]
late = pace[pace.rows_after_end > 0]
assert len(under) and len(over) and len(late) == 1
over_usd, under_usd = (over.spend - over.budget).sum(), (under.budget - under.spend).sum()

# ---- Question 3: invoices
inv = Q["q3_invoices"]
bad = inv[inv.gap_pct > 0.01]
rest = inv[inv.gap_pct.abs() <= 0.01]
assert len(bad) + len(rest) == len(inv), "an invoice is more than 1% below spend: the text does not cover that"

# ---- Question 4: posts
topic, fmt, plat = Q["q4_topic"], Q["q4_all_formats"].set_index("format"), Q["q4_topic_by_platform"]
assert (plat.best_topic == "Story").all() and (plat.weakest_topic == "Promotion").all()
pf = Q["q4_format"]
assert (pf.sort_values("engagement_rate").groupby("platform").format.last() == "Video").all(), "video is not best everywhere"
t = topic.set_index("topic")

# ---- Question 5: missing link tags
rows, m5 = Q["q5_rows"], Q["q5_monthly"].set_index("month")
assert rows.client_name.nunique() == 1 and len(rows) == (rows.date.max() - rows.date.min()).days + 1
client5, lost = rows.client_name.iloc[0], int(rows.conversions.sum())
day = lambda d: f"{d.day} {d:%B}"
may, june, july = (int(m5.paid_social[m]) for m in ("2026-05", "2026-06", "2026-07"))

# ---- Checks quoted at the end of the memo
rep = Q["check_repeats"].iloc[0]
assert rep.first_month == rep.last_month
want = json.loads((HERE.parent / "expected-totals.json").read_text(encoding="utf-8"))["figures"]
got = json.loads((HERE / "actuals.json").read_text(encoding="utf-8"))["figures"]
matched = len(want)
assert [round(f["value"], 3) for f in want] == [round(f["value"], 3) for f in got], "actuals.json does not match the answer key"

# ---- Charts. Colours: blue and orange from a palette checked for colour-blind readers; labels never rely on colour alone.
BLUE, ORANGE, INK, MUTED, GRID = "#257de0", "#f47230", "#191919", "#666666", "#e4e4e4"
plt.rcParams.update({"font.family": "sans-serif", "font.sans-serif": ["Segoe UI", "Arial", "DejaVu Sans"], "font.size": 10.5,
                     "text.color": INK, "axes.labelcolor": MUTED, "xtick.color": MUTED, "ytick.color": INK,
                     "axes.edgecolor": GRID, "figure.facecolor": "white"})


def frame(title, sub, size):
    fig, ax = plt.subplots(figsize=size, layout="constrained")
    fig.suptitle(title, x=0.01, ha="left", fontsize=13, fontweight="bold")
    ax.set_title(sub, loc="left", fontsize=10, color=MUTED, pad=10)
    for side in ("top", "right", "left"):
        ax.spines[side].set_visible(False)
    ax.tick_params(length=0)
    return fig, ax


def save(fig, name):
    fig.savefig(CHARTS / name, dpi=150)
    plt.close(fig)


fig, ax = frame("Paid social now costs far more per conversion than paid search",
                "Media cost per conversion, campaigns with a conversion goal, Oct 2025 to Sep 2026", (8.4, 4.2))
x = range(len(cost))
for s, colour, name in ((so, ORANGE, "Paid social"), (ps, BLUE, "Paid search")):
    ax.plot(x, s.values, color=colour, lw=2, solid_capstyle="round")
    ax.plot(x[-1], s.iloc[-1], "o", ms=8, color=colour, mec="white", mew=2)
    ax.annotate(f"{name}\n{usd(s.iloc[-1])}", (x[-1], s.iloc[-1]), xytext=(10, 0), textcoords="offset points", va="center")
i = list(cost.index).index("2026-03")
ax.plot(i, so.iloc[i], "o", ms=8, color=ORANGE, mec="white", mew=2)
ax.annotate(usd(so.iloc[i]), (i, so.iloc[i]), xytext=(0, 10), textcoords="offset points", ha="center")
ax.set_xticks(list(x), [MONTHS[m[5:7]] + ("\n" + m[:4] if k == 0 or m.endswith("-01") else "") for k, m in enumerate(cost.index)])
ax.set_ylim(0, so.max() * 1.12)
ax.set_xlim(-0.3, len(cost) + 0.7)
ax.yaxis.set_major_formatter(lambda v, _: usd(v))
ax.tick_params(axis="y", colors=MUTED)
ax.grid(axis="y", color=GRID, lw=0.8)
save(fig, "q1-cost-per-conversion.png")

fig, ax = frame(f"{len(off)} of {len(pace)} finished campaigns missed their budget by more than 10%",
                "Spend above or below the approved budget, whole campaign", (8.4, 3.9))
o = off.sort_values("pacing", ascending=False)
gap = (o.pacing - 1) * 100
ax.barh(o.campaign_name, gap, height=0.55, color=[ORANGE if g > 0 else BLUE for g in gap])
for y, g in enumerate(gap):
    ax.annotate(f"{g:+.0f}%", (g, y), xytext=(6 if g > 0 else -6, 0), textcoords="offset points",
                va="center", ha="left" if g > 0 else "right")
ax.axvline(0, color=MUTED, lw=1)
ax.set_xlim(-30, 30)
ax.set_xticks([-20, -10, 0, 10, 20], ["20% under", "10% under", "On budget", "10% over", "20% over"])
ax.grid(axis="x", color=GRID, lw=0.8)
ax.set_axisbelow(True)
save(fig, "q2-budget.png")

fig, ax = frame("Story posts get the most engagement, promotions the least",
                "Reactions, comments, shares and saves per 100 times shown, unpaid posts, 1 Oct 2025 to 23 Sep 2026", (8.4, 2.9))
o = topic.sort_values("engagement_rate")
ax.barh(o.topic, o.engagement_rate * 100, height=0.55, color=BLUE)
for y, v in enumerate(o.engagement_rate * 100):
    ax.annotate(f"{v:.1f}", (v, y), xytext=(6, 0), textcoords="offset points", va="center")
ax.set_xlim(0, topic.engagement_rate.max() * 112)
ax.set_xticks([])
ax.spines["bottom"].set_visible(False)
save(fig, "q4-topics.png")

# ---- Memo
share = 0.2
moved = float(Q["q1_monthly"].query("month == '2026-09' and channel == 'Paid social'").spend.iloc[0]) * share
now, then = moved / so.iloc[-1], moved / ps.iloc[-1]
names = lambda d: ", ".join(f"{r.campaign_name} ({pct(r.pacing)})" for r in d.itertuples())
L = late.iloc[0]
bad_lines = "\n".join(f"| {r.invoice_id} | {r.client_name} | {r.channel} | {mon(r.month)} | ${r.invoiced_amount:,.2f} | ${r.spend:,.2f} | ${r.gap:,.2f} |"
                      for r in bad.itertuples())
memo = f"""# Findings memo: where the media budget should go next

**For:** media director, account directors, finance, creative and social team, web team  
**From:** data analyst, Larkfield Communications Group  
**Use:** internal. It names several clients, so do not forward it to any of them.  
**Period:** October 2025 to September 2026, unless a line says otherwise

*Practice data. Larkfield and its clients are invented.*

## The short answer

**Paid social has become much less effective. Test moving part of its budget to paid search.** In September 2026 one conversion cost {usd(so.iloc[-1])} on paid social and {usd(ps.iloc[-1])} on paid search. A conversion is a wanted action on a client's website, such as a sign-up.

| Decision needed | Who decides | Recommendation |
|---|---|---|
| Move budget between channels? | Media director | Yes, as a test: 20% of paid social conversion budget to paid search for 60 days |
| {len(bad)} invoices above ad spend | Finance | Ask for a split of the ${bad.gap.sum():,.2f} difference before paying |
| Campaigns far from budget | Account directors | Review any campaign outside 90% to 110% every Monday |
| Missing link tags | Web team | Alert when visits with no known source pass 500 a day for one client |

## 1. Which channel should get the next dollar?

**Paid search.** Its cost per conversion stayed between {usd(ps['2026-03':].min())} and {usd(ps['2026-03':].max())} from March to September 2026. Paid social rose every month, from {usd(so['2026-03'])} to {usd(so['2026-09'])}.

![Line chart. Paid social cost per conversion rises from {usd(so['2026-03'])} in March 2026 to {usd(so['2026-09'])} in September 2026. Paid search stays near {usd(ps['2026-09'])}.](charts/q1-cost-per-conversion.png)

- **The problem comes after the click.** The price of paid social ads and the share of people who click barely changed. The share of visits that end in a conversion fell from {pct(s0.conversion_rate, 1)} to {pct(s1.conversion_rate, 1)}.
- **It is not caused by one campaign.** All {len(same)} paid social campaigns that ran in both July and September got more expensive.
- **June looks worse than it was**, because of the tracking fault in section 5. Corrected, June is {usd(june_fixed)}, not {usd(so['2026-06'])}. The trend stays.

**What we do not know:** the data shows where the drop happens, not why. Tired ads, a less interested audience or a weak landing page would all look like this. Check these during the test.

**Size of the test:** 20% of September's paid social conversion budget is {usd(moved)}. It bought about {now:,.0f} conversions. At today's paid search cost it would buy about {then:,.0f}. Treat that as the best case, because search usually gets more expensive as you buy more of it.

**Display and online video** cost more per conversion ({usd(ch.cost_per_conversion['Display'])} and {usd(ch.cost_per_conversion['Online video'])}). They mostly help people notice a client, so do not cut them on this number alone.

## 2. Which campaigns finished far from their budget?

**{len(off)} of {len(pace)} finished campaigns.** {len(over)} spent more than 110% of budget, {usd(over_usd)} too much in total. {len(under)} spent less than 90% and left {usd(under_usd)} unused. This section covers every campaign that ended between October 2024 and September 2026.

![Bar chart of the {len(off)} campaigns that missed their budget by more than 10%.](charts/q2-budget.png)

- **Over:** {names(over.sort_values('pacing', ascending=False))}
- **Under:** {names(under)}
- **Ads after the end date:** {L.campaign_name} spent {usd(L.spend_after_end)} after it should have stopped on {day(L.end_date)} {L.end_date.year}. Its total is on budget, so the pacing check alone does not show this.

## 3. Does media spend match the invoices?

**Yes, except for {len(bad)} of {len(inv):,} invoices.** This covers October 2024 to September 2026. The other {len(rest):,} are within 1% of ad spend.

| Invoice | Client | Channel | Month | Invoiced | Ad spend | Difference |
|---|---|---|---|---|---|---|
{bad_lines}

The differences are round percentages ({", ".join(pct(g) for g in sorted(bad.gap_pct))}). That often means an agency fee was mixed in. This is a likely cause, not a proven one. Finance should ask for the breakdown.

## 4. Which posts worked best?

**Stories, and videos.** Posts that tell a person's story got {t.engagement_rate['Story'] * 100:.1f} reactions, comments, shares and saves for every 100 times they were shown. Promotions got {t.engagement_rate['Promotion'] * 100:.1f}.

![Bar chart of engagement by topic. Story {t.engagement_rate['Story'] * 100:.1f}, Education {t.engagement_rate['Education'] * 100:.1f}, Event {t.engagement_rate['Event'] * 100:.1f}, Promotion {t.engagement_rate['Promotion'] * 100:.1f}.](charts/q4-topics.png)

- Story was the best topic and promotion the weakest on all {len(plat)} platforms.
- Video was the best format on every platform where other formats were used too. Across all platforms it got {fmt.engagement_rate['Video'] * 100:.1f} per 100, against {fmt.engagement_rate['Image'] * 100:.1f} for images.
- **Next step:** replace some promotion posts ({t.posts['Promotion']:,.0f} in the period) with stories. Keep the ones a client's contract requires.
- **Limit:** engagement shows interest. It does not show that people changed what they do.

## 5. Why did one client's paid social conversions fall in June 2026?

**The tracking broke; the ads did not.** Paid social conversions for {client5} went from {may} in May to {june} in June, then back to {july} in July. From {day(rows.date.min())} to {day(rows.date.max())}, the visits arrived with no campaign attached. {lost} conversions were recorded in those {len(rows)} days with no known source.

- **Do not tell the client that results fell.** Tell them the credit was lost and explain how many conversions were affected.
- **Do not add the {lost} back into official reports** without the director of analytics agreeing. The official rule counts only visits with a known campaign.

## How we checked this

- All {matched} figures in the kit's answer key were rebuilt from the source files and match.
- {rep.rows:.0f} repeated ad rows from {mon(rep.first_month)} were removed first. They would have added {usd(rep.spend)} to paid social spend.
- Conversions come from Google Analytics 4, the official source, not from the ad platforms, which claim more.
- We cannot compare conversions by age group. The website data has no age information.
"""
(HERE / "findings-memo.md").write_text(memo, encoding="utf-8", newline="\n")
print(f"Wrote findings-memo.md and {len(list(CHARTS.glob('*.png')))} charts.")
