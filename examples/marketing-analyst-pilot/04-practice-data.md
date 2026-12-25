# Practice data specification

**Status:** AGREED by the student on 2026-12-24.

All data is made up by a program. There are no real people, clients or agencies in it. Every figure on this page is a **design target**. The exact figures come from the export.

**Seed:** 20260930 (the starting number for the random generator; the same seed always gives the same data)
**As-of date:** 2026-09-30
**Date range:** 2024-10-01 to 2026-09-30, which is 24 months. It covers two full federal fiscal years, so year-on-year comparisons are fair.
**Company scale this data represents:** Larkfield Communications Group, 14 clients (6 government, 4 non-profit, 4 commercial), about $12M of client media in the last 12 months.

## Tables

| Table | Grain (one row per...) | Key | Approx. rows | Notes |
|---|---|---|---|---|
| `dim_client` | client | `client_id` | 14 | Invented names |
| `dim_campaign` | campaign | `campaign_id` | 72 | Goal is Awareness or Conversion |
| `dim_date` | day | `date` | 730 | Includes the federal fiscal year |
| `fact_ad_daily` | day, campaign, paid channel and age band | `ad_row_id` | 95,000 | Like exports from the ad platforms |
| `fact_media_plan` | month, campaign and paid channel | `plan_id` | 1,300 | The agreed budget |
| `fact_media_invoice` | month, client and paid channel | `invoice_id` | 900 | What the ad platforms billed |
| `fact_web_daily` | day, client website, traffic channel and campaign | `web_row_id` | 75,000 | Like an export from GA4 (Google Analytics 4) |
| `fact_social_post` | unpaid post or YouTube video | `post_id` | 5,400 | Activity counted up to the as-of date |
| `fact_lead` | sales lead | `lead_id` | 40,000 | Like a CRM (customer relationship management) export; commercial clients only; used for the predictive model |

## Columns

The tables that are filtered also carry `month` (YYYY-MM), `client_id` and `client_type`. This repeats some details from `dim_client` so that filters work in the preview.

### `dim_client`

| Column | Type | Meaning | Example |
|---|---|---|---|
| `client_id` | text | Client number | CL01 |
| `client_name` | text | Invented name | Statewide Health Outreach Program |
| `client_type` | text | Government, Non-profit or Commercial | Government |
| `service_area` | text | Health, environment, technology, transportation or community | Health |
| `fiscal_year_end` | text | Last month of the client's fiscal year | September |

### `dim_campaign`

| Column | Type | Meaning | Example |
|---|---|---|---|
| `campaign_id` | text | Campaign number | CP014 |
| `campaign_name` | text | Name used in link tags | Fall Screening Drive 2025 |
| `client_id`, `client_type` | text | The client | CL01, Government |
| `objective` | text | Awareness or Conversion | Conversion |
| `region` | text | Main target region of the United States | Mid-Atlantic |
| `start_date`, `end_date` | date | When ads should run | 2025-09-08, 2026-01-31 |
| `budget` | money | Approved media budget; equals the sum of its plan rows | 240000.00 |
| `video_length_sec` | whole number | Length of the video ad, blank if none | 15 |

### `dim_date`

| Column | Type | Meaning | Example |
|---|---|---|---|
| `date` | date | Day | 2026-09-30 |
| `month` | text | Month | 2026-09 |
| `quarter` | text | Calendar quarter | 2026-Q3 |
| `federal_fiscal_year` | text | Runs from 1 October to 30 September | FY2026 |

### `fact_ad_daily`

| Column | Type | Meaning | Example |
|---|---|---|---|
| `ad_row_id` | text | Row number from the platform | AD0000123 |
| `date`, `month` | date, text | Day the ad ran | 2026-03-14, 2026-03 |
| `campaign_id`, `client_id`, `client_type`, `objective`, `region` | text | Campaign details | CP014 |
| `channel` | text | Paid search, Paid social, Display or Online video | Paid social |
| `age_band` | text | 18-34, 35-54 or 55+ | 35-54 |
| `spend` | money | Media cost without agency fees | 262.40 |
| `impressions`, `clicks` | whole number | Ad showings and link clicks | 23800, 262 |
| `video_starts`, `video_completions` | whole number | Online video only; otherwise 0 | 0, 0 |
| `platform_conversions` | whole number | Conversions the platform claims; not the official count | 5 |
| `load_no` | whole number | 1 for the first load of the row, 2 for a repeat | 1 |

### `fact_media_plan`

| Column | Type | Meaning | Example |
|---|---|---|---|
| `plan_id` | text | Plan row number | PL0001 |
| `month`, `campaign_id`, `client_id`, `client_type`, `objective`, `region`, `channel` | text | What the plan covers | 2026-03, CP014 |
| `planned_spend` | money | Agreed budget for the month | 18000.00 |

### `fact_media_invoice`

| Column | Type | Meaning | Example |
|---|---|---|---|
| `invoice_id` | text | Invoice number | INV0001 |
| `month`, `client_id`, `client_type`, `channel` | text | What was billed | 2026-03, CL01 |
| `invoiced_amount` | money | Amount billed | 41250.00 |

### `fact_web_daily`

| Column | Type | Meaning | Example |
|---|---|---|---|
| `web_row_id` | text | Row number | WB000123 |
| `date`, `month`, `client_id`, `client_type` | date, text | Day and website | 2026-03-14 |
| `channel` | text | The four paid channels, or Organic search, Organic social, Email, Direct or Unassigned | Paid search |
| `campaign_id`, `objective`, `region` | text | Filled for paid visits; otherwise blank | CP014 |
| `sessions`, `engaged_sessions` | whole number | Visits, and visits with meaningful activity | 410, 246 |
| `conversions` | whole number | GA4 conversions, the official count | 14 |
| `conversion_value` | money | Dollar value; commercial clients only | 0.00 |

### `fact_social_post`

| Column | Type | Meaning | Example |
|---|---|---|---|
| `post_id` | text | Post number | SP00042 |
| `publish_date`, `month`, `client_id`, `client_type` | date, text | When and for whom | 2026-05-02 |
| `platform` | text | Facebook, Instagram, LinkedIn, X or YouTube | Instagram |
| `format` | text | Image, Video, Link or Text | Video |
| `topic` | text | Education, Event, Story or Promotion | Story |
| `impressions` | whole number | Times shown, unpaid | 4200 |
| `reactions`, `comments`, `shares`, `saves` | whole number | What people did | 96, 8, 14, 9 |

### `fact_lead`

| Column | Type | Meaning | Example |
|---|---|---|---|
| `lead_id` | text | Lead number; no name or contact details | LD00981 |
| `created_date`, `month`, `client_id`, `client_type`, `campaign_id`, `channel` | date, text | Where the lead came from | 2026-02-11 |
| `company_size` | text | Small, Medium or Large | Medium |
| `form_type` | text | Demo request, Quote request or Download | Demo request |
| `pages_viewed` | whole number | Pages seen before filling in the form | 6 |
| `returning_visitor` | text | Yes or No | Yes |
| `sales_calls` | whole number | Calls made **after** the lead arrived | 3 |
| `qualified` | text | Yes, No or Pending: did sales accept it within 60 days? | Yes |

## How the data behaves

- **Seasonality:** ads cost about 15% to 25% more from October to December. Government spending rises in August and September, before the federal fiscal year ends. Health campaigns are strongest in autumn.
- **Growth:** media spend grows about 8% from the first year to the second.
- **Mix of spend by client type:** Government 50%, Commercial 30%, Non-profit 20%.
- **Mix of spend by goal:** Conversion campaigns 60%, Awareness campaigns 40%.
- **Channels:** each one behaves differently, so a change in mix moves the totals.

| Channel | Share of spend | Cost per 1,000 impressions | Click-through rate | Conversion rate, conversion campaigns |
|---|---|---|---|---|
| Paid search | 28% | $190 | 6.0% | 6.0% |
| Paid social | 32% | $11 | 1.1% | 1.6% |
| Display | 15% | $4.50 | 0.35% | 0.5% |
| Online video | 25% | $16 | 0.4% | 0.6% |

- **Clicks and sessions:** 60% to 85% of clicks become sessions, depending on the channel.
- **GA4 and platform conversions:** platforms claim about 25% to 45% more than GA4 in total.
- **Age limits:** GA4 rows have no age band. You can compare clicks by age, but not official conversions. This is on purpose: some questions cannot be answered from the data.
- **Pacing:** the total is close to plan, but 6 to 10 campaigns finish below 90% or above 110%.
- **A story to find:** in the last six months, paid social costs more per conversion each month for conversion campaigns, while paid search stays steady. This supports a real recommendation about moving budget.
- **Timing and lags:** leads created in the last 60 days are still Pending. Posts from the last 7 days have less activity.
- **What makes a lead qualify:** form type, company size, pages viewed, returning visitor and channel. `sales_calls` is a **leak**: it is only known later, so using it makes a model look better than it is.
- **Distributions:** campaigns last 2 to 9 months, usually about 4.5. Budgets run from about $60,000 to $1.2M, usually about $300,000.

## Planted issues

| Issue | Where | Expected count | What the student should learn |
|---|---|---|---|
| An ad platform file was loaded twice | `fact_ad_daily`, Paid social, August 2026, `load_no` = 2 | 240 rows | Remove repeats by `ad_row_id` before adding anything up |
| Link tags were missing, so paid visits have no campaign | `fact_web_daily`, channel Unassigned, one client, June 2026 | 21 rows | A drop in conversions can be a tracking problem, not poor performance |
| Ads kept running after the campaign ended | `fact_ad_daily`, `date` after `end_date` | 12 rows | Check dates against the campaign list; this spend was real but not approved |
| Agency fee was mixed into the invoice | `fact_media_invoice`, more than 1% above ad spend | 3 rows | Match spend to invoices by client, channel and month |

The official metrics leave out the 240 repeated rows. They keep the other three issues, because those rows are real records.

Unassigned visits also occur normally in small numbers. The 21 planted rows are the ones above 500 sessions in a day.

## Realism ranges

These ranges cover the last 12 months, all clients. They become automatic checks: the export fails if the data falls outside them. They come from general knowledge of US marketing plus the design above. They are **not** from a published benchmark.

| Metric | Expected range | Source of the range |
|---|---|---|
| `media_spend` | $11M to $13M | Agency size in the job profile |
| `budget_pacing` | 95% to 103% | General knowledge: totals land near plan |
| `cpm` | $9 to $17 | Channel mix above |
| `ctr` | 0.5% to 1.1% | Channel mix above; low because of display and video |
| `cpc` | $1.20 to $2.40 | Channel mix above |
| `conversion_rate` | 1.0% to 2.5% | Channel mix above |
| `cost_per_conversion` | $70 to $160 | Channel mix above |
| `roas` | 2.0 to 5.0 | General knowledge |
| `web_engagement_rate` | 50% to 70% | General knowledge |
| `social_engagement_rate` | 1.5% to 5% | General knowledge, divided by impressions |
| `video_completion_rate` | 35% to 65% | General knowledge, mixed video lengths |
| Qualified share of finished leads | 15% to 35% | General knowledge |

Other checks: clicks never exceed impressions; engaged sessions never exceed sessions; completions never exceed starts; spend by channel adds up to the total; campaign budgets equal their plan rows; every `campaign_id` and `client_id` exists; no dates after the as-of date.

## Answer key figures

The reference build must reproduce these 15 figures. "Last 12 months" is October 2025 to September 2026.

| # | Metric | Period | Filter |
|---|---|---|---|
| 1 | `media_spend` | Last 12 months | none |
| 2 | `media_spend` | August 2026 | Paid social (wrong if the repeated rows are kept) |
| 3 | `budget_pacing` | Last 12 months | none |
| 4 | `impressions` | Last 12 months | none |
| 5 | `cpm` | Last 12 months | Online video |
| 6 | `clicks` | Last 12 months | none |
| 7 | `ctr` | Last 12 months | none |
| 8 | `conversions` | Last 12 months | none |
| 9 | `conversion_rate` | Last 12 months | Paid search |
| 10 | `cost_per_conversion` | Last 12 months | none |
| 11 | `roas` | Last 12 months | Commercial |
| 12 | `web_sessions` | Last 12 months | none |
| 13 | `web_engagement_rate` | Last 12 months | none |
| 14 | `social_engagement_rate` | Last 12 months | none |
| 15 | `video_completion_rate` | Last 12 months | none |

## Result of the export

Run on 2026-12-24 with `node tools/export-kit.js examples/marketing-analyst-pilot/preview`. **All checks passed.** The four planted issues show exactly 240, 21, 12 and 3 rows.

| Table | Rows |
|---|---|
| `dim_client` | 14 |
| `dim_campaign` | 72 |
| `dim_date` | 730 |
| `dim_channel` | 9 |
| `fact_ad_daily` | 107,553 |
| `fact_media_plan` | 1,264 |
| `fact_media_invoice` | 1,076 |
| `fact_web_daily` | 79,680 |
| `fact_social_post` | 5,368 |
| `fact_lead` | 46,731 |

| # | Metric | Period | Filter | Figure |
|---|---|---|---|---|
| 1 | `media_spend` | 2025-10 to 2026-09 | none | $11.79M |
| 2 | `media_spend` | 2026-08 to 2026-08 | Paid social | $340K |
| 3 | `budget_pacing` | 2025-10 to 2026-09 | none | 98.3% |
| 4 | `impressions` | 2025-10 to 2026-09 | none | 966,573,755 |
| 5 | `cpm` | 2025-10 to 2026-09 | Online video | $15.89 |
| 6 | `clicks` | 2025-10 to 2026-09 | none | 7,134,519 |
| 7 | `ctr` | 2025-10 to 2026-09 | none | 0.7% |
| 8 | `conversions` | 2025-10 to 2026-09 | none | 79,533 |
| 9 | `conversion_rate` | 2025-10 to 2026-09 | Paid search | 5.2% |
| 10 | `cost_per_conversion` | 2025-10 to 2026-09 | none | $94.89 |
| 11 | `roas` | 2025-10 to 2026-09 | Commercial | 3.87 |
| 12 | `web_sessions` | 2025-10 to 2026-09 | none | 11,483,084 |
| 13 | `web_engagement_rate` | 2025-10 to 2026-09 | none | 56.9% |
| 14 | `social_engagement_rate` | 2025-10 to 2026-09 | none | 3.2% |
| 15 | `video_completion_rate` | 2025-10 to 2026-09 | none | 54.2% |

**Extra proof:** all 15 figures were recalculated from the CSV files with separate SQL in DuckDB, and all 15 matched. Building the data twice gave identical results.

**Where the data differs from the plan above**

- There are more ad rows and more leads than the rough estimates in the Tables section. The counts here are the real ones.
- Campaign names start with the client number, for example "CL01 Screening Drive", so that every name is unique.
- A small table, `dim_channel`, was added in stage 5. It lists the nine channels and their type (Paid, Not paid or Unknown), so that one channel filter works on ads and website visits together. No figure changed.
- Three checks were added after a review of the first export: unique campaign names, the government year-end rise, and spend shares close to the plan.
- The missing link tags also hide some June 2026 conversions, so paid social looks a little worse in June than it really was. The rising cost trend is still real in the months after it.
