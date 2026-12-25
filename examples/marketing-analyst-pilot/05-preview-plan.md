# Interactive preview: page plan

Nineteen pages: sixteen in wave 1 and three in wave 2. Every figure on them is calculated from the practice data when the page opens.

**Open it:** `examples/marketing-analyst-pilot/preview-standalone.html`, in any browser.

## Pages

- **Dashboards:** Overview, Campaign performance, Website, Social and YouTube, Monthly client report, Audience and region (wave 2), Return on investment (wave 2), Lead score model (wave 2), Findings and advice
- **Data:** Data quality, Semantic model, Data explorer, Metric dictionary, Verification
- **Learn:** How Larkfield makes money, Your role, When numbers disagree, Glossary (40 terms), Quiz (10 questions)
- **Guided tour:** 19 steps

## Duty map

| Duty | Page id | Page type | Wave | Notes |
|---|---|---|---|---|
| D1 Find trends, risks and opportunities | `campaigns`, `findings` | dashboard, learn | 1 | The paid social trend |
| D2 Metrics, dashboards and scorecards | `overview`, `metrics` | overview, metrics | 1 | |
| D3 Audience, stakeholder and campaign analysis | `campaigns`, `audience` | dashboard | 1 and 2 | |
| D4 Ad hoc analysis | `explorer` | explorer | 1 | |
| D5 Clear recommendations | `findings` | learn | 1 | |
| D6 Predictive modeling | `leadmodel` | model | 2 | The student builds the notebook version in stage 6 |
| D7 Web, social, YouTube and paid media | `campaigns`, `web`, `social` | dashboard | 1 | |
| D8 Spend, targeting, content and website advice | `findings`, `web`, `social`, `audience` | learn, dashboard | 1 and 2 | |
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
| D20 Segmentation and program evaluation | `audience` | dashboard | 2 | |
| D21 Gaps and opportunities for engagement | `social`, `findings` | dashboard, learn | 1 | |
| D22 Keep client databases up to date | not in the preview | | | Covered in the role playbook |
| D23 Define requirements | not in the preview | | | Covered in the role playbook |
| D24 Support proposals | not in the preview | | | Covered in the role playbook |
| D25 Return on investment | `client`, `roi` | dashboard | 1 and 2 | |
| D26 Explain to non-technical people | `findings`, `confused` | learn | 1 | |
| D27 Continuous improvement | not in the preview | | | Covered in the role playbook |

## Wave log

| Wave | Pages added | check-preview result | Date |
|---|---|---|---|
| 1 | 16 | 16 of 16 PASS | 2026-12-24 |
| 2 | 3: `audience`, `roi`, `leadmodel` | 19 of 19 PASS | 2026-12-24 |

Extra automated tests in a browser on the same day: all 19 tour steps found the part of the page they point to; 164 filter views and 48 detail panels and tabs showed no errors; the quiz scored 10 of 10 with the right answers. The lead model was trained again with scikit-learn (a standard Python library) and gave the same result. A person still needs to click through once.

## Publishing

- Standalone file: `examples/marketing-analyst-pilot/preview-standalone.html`
- Claude artifact: not published
