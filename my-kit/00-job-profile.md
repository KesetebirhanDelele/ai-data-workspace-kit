# Job profile

**Job title:** Data Analyst - Marketing and Communications
**Role family:** data-analyst
**Secondary family (if any):** bi-developer (dashboards, data models and automated reports). A light data science element (predictive modeling) is covered as one model, not as a third family.
**Seniority:** mid (3 to 5 years). You run analyses and reports for several clients with little supervision and present them yourself. You do not manage people or set the agency's data strategy.

## The organisation

**Sector:** commercial (a private agency), serving government, non-profit and commercial clients
**Industry or service area:** marketing and communications agency: paid media, social media, web, outreach and public education campaigns
**Operating model in one sentence:** Clients pay the agency fees for staff time and give it media budgets to spend on advertising for them; the agency must show what the money achieved.

**Fictional organisation for this kit:**
- Name: Larkfield Communications Group (invented)
- Size: about $15M a year in agency fees, plus about $12M a year of client media budgets that it manages; 90 staff; 14 active clients (6 government, 4 non-profit, 4 commercial); one main office with hybrid work. These are design targets for the practice data, not real figures.
- What it sells or delivers, to whom, through which channels or programmes: campaign planning, creative work, media buying, social media and web content. Campaigns run on paid search, paid social, display, online video, organic social, YouTube, email and client websites.
- How success is judged: clients renew; campaigns reach the right audience at a fair cost; media budgets are neither overspent nor left unspent; contract reports are correct and on time. Commercial clients look at sales leads and return on ad spend. Government and non-profit clients look at reach, engagement and actions taken (sign-ups, downloads, calls), not profit.
- Data team size and who the role reports to: 4 people (director of analytics, 2 data analysts, 1 marketing data specialist). This role reports to the director of analytics.

## Duties

| # | Duty (from the job description) | Covered by |
|---|---|---|
| D1 | Analyze large, diverse datasets to find trends, patterns, opportunities and risks | preview page, reference build |
| D2 | Develop metrics, KPIs (key performance indicators), dashboards and scorecards for marketing effectiveness | preview page, reference build |
| D3 | Conduct audience, customer, stakeholder and campaign analysis | preview page, reference build |
| D4 | Perform ad hoc analyses to answer client and internal questions | preview page (data explorer), playbook |
| D5 | Translate findings into clear recommendations | preview page, playbook |
| D6 | Apply predictive modeling, machine learning and data mining to program strategy | preview page, reference build (one model) |
| D7 | Integrate, monitor and analyze web, organic social, YouTube and paid media data | preview page, reference build |
| D8 | Recommend media spend allocation, audience targeting, content and website changes | preview page, reference build |
| D9 | Design and maintain interactive dashboards and automated reports | preview page, reference build |
| D10 | Create visualizations for executives, clients and project teams | preview page, reference build |
| D11 | Monitor campaign, website, social, advertising, public engagement and program metrics | preview page, reference build |
| D12 | Ensure reports are accurate, consistent and match client goals and contract requirements | preview page (verification), reference build |
| D13 | Present findings in written reports, presentations and briefings | playbook |
| D14 | Write monthly and quarterly milestone reports: key wins, trends, implications | preview page, playbook |
| D15 | Collect, clean, validate and integrate data from many sources | preview page, reference build |
| D16 | Work with databases, spreadsheets, CRM (customer relationship management) systems, marketing platforms and analytics tools | reference build |
| D17 | Develop and maintain queries, data models and workflows | preview page (semantic model), reference build |
| D18 | Support data governance, documentation and quality assurance | preview page (metric dictionary, checks), reference build |
| D19 | Find ways to automate recurring reports and analysis | reference build |
| D20 | Support stakeholder analysis, audience segmentation and program evaluation | preview page, reference build |
| D21 | Identify trends, gaps and opportunities for targeted engagement | preview page |
| D22 | Coordinate with clients and partners so databases stay up to date | playbook only |
| D23 | Work with project managers and clients to define analytical requirements | playbook only |
| D24 | Support new business proposals and client presentations with data | playbook only |
| D25 | Help government and commercial clients measure effectiveness and return on investment | preview page, reference build |
| D26 | Explain technical findings to non-technical audiences | preview page (reading pages), playbook |
| D27 | Contribute to continuous improvement and evidence-based decisions | playbook only |

## Stack

| Layer | Tool | Named or inferred | Local fallback |
|---|---|---|---|
| Ingestion | Exports from GA4 (Google Analytics 4), ad managers and social platforms, simulated as CSV files | Sources named; CSV export inferred | CSV export from the generator |
| Warehouse or storage | DuckDB, queried with SQL | SQL named; DuckDB inferred | DuckDB |
| Transformation | Plain SQL files, run in order | SQL named; plain files inferred | dbt-duckdb or plain SQL |
| Orchestration | Python script that runs the steps in order | Python named; this use inferred | Python script run in order |
| Dashboards | Power BI (lead); Tableau named as well; Excel for tie-outs and pivot tables | named | The interactive preview |
| Data science | Python notebook (R also named) | Python named; notebook inferred | Python notebook |
| Cloud platform | none | not mentioned | none |
| Version control | Git and GitHub | inferred | Git and GitHub |

**Why inferred tools were chosen:**
- DuckDB: the job asks for strong SQL but names no database. DuckDB is free, runs on your computer and has been tested in this kit. Google BigQuery is a sensible cloud alternative because GA4 can export to it.
- CSV files: the kit uses synthetic data only, so it does not connect to live ad or analytics accounts.
- Plain SQL and a Python script: the job names no transformation or scheduling tool.
- Power BI over Tableau: the job accepts either. The kit's Power BI guide is tested; its Tableau guide is not.
- Git and GitHub: normal practice, and this workspace already uses them.

## Business entities

- **Client:** an organisation that hires the agency; government, non-profit or commercial
- **Contract:** the agreed work, budget, dates and required reports for a client
- **Campaign:** a planned effort with a goal, audience, budget, start and end date
- **Channel:** where the message runs, such as paid search, paid social, YouTube or email
- **Ad performance:** daily impressions, clicks, spend and conversions by campaign and channel
- **Web session:** a visit to a client website, with its traffic source
- **Social post or video:** an unpaid post or YouTube video and the reactions it received
- **Conversion:** an action the client wants, such as a sign-up, download, call or sales lead
- **Audience segment:** a group the campaign wants to reach, by age band, region or interest
- **Media budget:** the planned spend by campaign, channel and month

## Candidate metrics

| Id | Metric | Why it matters |
|---|---|---|
| `media_spend` | Media spend | Client money; it must match the ad platforms and invoices |
| `budget_pacing` | Budget pacing (actual spend divided by planned spend to date) | Warns early of overspending or unspent budget |
| `impressions` | Impressions (times an ad was shown) | Basic measure of how much exposure was bought |
| `cpm` | Cost per 1,000 impressions | Compares the price of exposure between channels |
| `clicks` | Clicks | First sign that people respond |
| `ctr` | Click-through rate (clicks divided by impressions) | Shows whether the message suits the audience |
| `cpc` | Cost per click | Compares the price of traffic between channels |
| `conversions` | Conversions | The actions clients want; platforms and GA4 often disagree on the count |
| `conversion_rate` | Conversion rate | Shows whether the website turns visits into actions |
| `cost_per_conversion` | Cost per conversion | Main guide for moving budget between channels |
| `roas` | Return on ad spend (conversion value divided by media spend) | Commercial clients only; misleading for public education campaigns |
| `web_sessions` | Website sessions | Shows whether campaigns bring people to the site |
| `web_engagement_rate` | Website engagement rate (GA4 engaged sessions divided by sessions) | Shows the quality of visits, not just the number |
| `social_engagement_rate` | Social engagement rate | Shows whether unpaid content connects; platforms define it differently |
| `video_completion_rate` | Video completion rate | Shows whether people watch the full message |

## Out of scope

- Live connections to GA4, ad managers, social platforms or a CRM: they need real accounts and real data. The kit simulates their exports.
- R: Python covers the same work.
- A second full dashboard in Tableau: one tool is built properly instead of two partly. This changes if you choose Tableau to lead.
- Proposal writing, client coordination and team culture (D22, D23, D24, D27): explained in the playbook because they cannot be built.
- Public trust suitability, commuting distance and degree: hiring conditions, not skills to practise.

## Questions for the student

Answered on 2026-12-24: all defaults accepted.

1. **Which side leads?** Data analyst, with BI developer second.
2. **Dashboard tool?** Power BI.
3. **Database?** DuckDB on the student's computer.
4. **Client mix?** 6 government, 4 non-profit, 4 commercial.
