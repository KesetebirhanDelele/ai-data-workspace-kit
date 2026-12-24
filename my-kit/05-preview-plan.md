# Interactive preview: page plan

Sixteen pages in wave 1. Every figure on them is calculated from the practice data when the page opens.

**Open it:** `my-kit/preview-standalone.html`, in any browser.

## Pages in wave 1

- **Dashboards:** Overview, Campaign performance, Website, Social and YouTube, Monthly client report, Findings and advice
- **Data:** Data quality, Semantic model, Data explorer, Metric dictionary, Verification
- **Learn:** How Larkfield makes money, Your role, When numbers disagree, Glossary (37 terms), Quiz (8 questions)
- **Guided tour:** 16 steps

## Duty map

| Duty | Page id | Page type | Wave | Notes |
|---|---|---|---|---|
| D1 Find trends, risks and opportunities | `campaigns`, `findings` | dashboard, learn | 1 | The paid social trend |
| D2 Metrics, dashboards and scorecards | `overview`, `metrics` | overview, metrics | 1 | |
| D3 Audience, stakeholder and campaign analysis | `campaigns` | dashboard | 1 and 2 | Campaigns now; an audience page in wave 2 |
| D4 Ad hoc analysis | `explorer` | explorer | 1 | |
| D5 Clear recommendations | `findings` | learn | 1 | |
| D6 Predictive modeling | lead model page | model | 2 | The model itself is built in stage 6 |
| D7 Web, social, YouTube and paid media | `campaigns`, `web`, `social` | dashboard | 1 | |
| D8 Spend, targeting, content and website advice | `findings`, `web`, `social` | learn, dashboard | 1 | Targeting by age in wave 2 |
| D9 Dashboards and automated reports | `campaigns`, `client` | dashboard | 1 | Automation is in the reference build |
| D10 Visualizations for different readers | all dashboards | dashboard | 1 | |
| D11 Monitor all performance metrics | `overview`, `web`, `social` | overview, dashboard | 1 | |
| D12 Accurate, consistent reports | `verify`, `quality`, `confused` | checks, quality, learn | 1 | |
| D13 Written reports and briefings | not in the preview | | | Covered in the role playbook |
| D14 Monthly and quarterly reports | `client` | dashboard | 1 | |
| D15 Collect, clean and validate data | `quality` | quality | 1 | |
| D16 Databases, spreadsheets, CRM and tools | not in the preview | | | Covered in the reference build |
| D17 Queries, data models and workflows | `semantic` | semantic | 1 | |
| D18 Governance and documentation | `metrics`, `quality` | metrics, quality | 1 | |
| D19 Automate recurring work | not in the preview | | | Covered in the reference build |
| D20 Segmentation and program evaluation | audience page | dashboard | 2 | |
| D21 Gaps and opportunities for engagement | `social`, `findings` | dashboard, learn | 1 | |
| D22 Keep client databases up to date | not in the preview | | | Covered in the role playbook |
| D23 Define requirements | not in the preview | | | Covered in the role playbook |
| D24 Support proposals | not in the preview | | | Covered in the role playbook |
| D25 Return on investment | `client` | dashboard | 1 and 2 | A fuller commercial page in wave 2 |
| D26 Explain to non-technical people | `findings`, `confused` | learn | 1 | |
| D27 Continuous improvement | not in the preview | | | Covered in the role playbook |

## Proposed wave 2

1. Audience and region: clicks and cost by age band, results by region
2. Lead model: which sales leads are likely to qualify
3. Return on investment for commercial clients

## Wave log

| Wave | Pages added | check-preview result | Date |
|---|---|---|---|
| 1 | 16 | 16 of 16 PASS | 2026-12-24 |

Extra automated tests in a browser on the same day: all 16 tour steps found the part of the page they point to; 118 filter views and 43 detail panels and tabs showed no errors; the quiz scored 8 of 8 with the right answers. A person still needs to click through once.

## Publishing

- Standalone file: `my-kit/preview-standalone.html`
- Claude artifact: not published
