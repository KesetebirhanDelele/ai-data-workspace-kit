# Organisation primer: Larkfield Communications Group

Larkfield is an invented agency. Its size, clients and figures were made up for this kit. The way agencies work is described from general knowledge, so check it against the list at the end.

**Sector:** commercial (a private agency). Its clients are government bodies, non-profits and companies.

## What the organisation exists to do

Larkfield helps organisations reach people and move them to act. One client may want more adults to book a health screening. Another may want more buyers for its software. Larkfield plans the campaign, makes the ads and content, buys the media, runs the social accounts and reports what happened.

It has 90 staff and 14 active clients: 6 government, 4 non-profit and 4 commercial. It earns about $15M a year in fees.

## Where the money comes from

| Source | Who pays | When it counts as income |
|---|---|---|
| Fees for staff time | All clients, by the hour, by fixed price or by monthly retainer (a regular set fee) | As the work is done |
| Media management fee | Clients that buy advertising through Larkfield, often a percentage of media spend | As the ads run |
| Media budgets | Clients give Larkfield money to spend on ads for them | Usually **not** Larkfield's income: most of it passes through to the ad platforms |

The last row matters most to you. Media spend was $11.79M from October 2025 to September 2026. That is the clients' money, not Larkfield's sales. Never add it to fees and call the total "revenue".

## Where the money goes

From largest to smallest:

1. **Staff.** By far the largest cost. Agencies watch how many hours are spent on paid client work.
2. **Freelancers and partner firms**, such as video crews, translators and event staff.
3. **Software**, such as ad tools, social media tools and analytics tools.
4. **Office and administration.**

The client media budget sits beside these costs. It is the money your reports touch most. Overspend it, and Larkfield may have to pay the difference. Underspend it, and the client may lose the money or the audience it paid to reach.

## What it delivers and how success is measured

Campaigns run on paid search, paid social, display ads, online video, organic (unpaid) social posts, YouTube, email and client websites. "Good" depends on the client:

| Client type | What they want | Measures that fit | Measures that mislead |
|---|---|---|---|
| Government | Residents know about a service and use it | Reach, website visits, sign-ups, calls, cost per action | Return on ad spend: there is no sale |
| Non-profit | People join, give, volunteer or learn | Sign-ups, engagement, cost per action | Impressions alone |
| Commercial | Leads and sales | Cost per conversion, return on ad spend | Clicks alone |

The client sets the targets, and the contract records them. Read the contract before you choose a metric.

## The calendar

- **Every month:** client reports are due, often within the first 10 working days.
- **Every quarter:** longer reports with trends and recommendations.
- **30 September:** the federal government's fiscal year ends. A new one starts on 1 October. Agencies often see a rush of work before the end, and slow starts if the new budget is late.
- **30 June:** many state and local fiscal years end.
- **October to December:** ad prices often rise because retailers buy heavily before the holidays. In election years, political ads can push prices up too.
- **Awareness months:** health and cause campaigns often follow national awareness dates.

Compare a month with the **same month last year**, not only with the month before. A campaign that starts or stops can explain a change before any real trend does.

## Stakeholders

| Who | What they ask the data team | What they worry about |
|---|---|---|
| Client programme manager | Did the campaign work? What should we change? | Defending the budget to their own leaders |
| Client contracting officer (government) | Did we receive every report in the contract? | Late or wrong deliverables |
| Account director | What good news and bad news do I bring to the client? | Losing the client; surprises in meetings |
| Media director | Which channel should get the next dollar? | Overspending, wasted budget |
| Creative and social team | Which message or post worked best? | Being judged on one weak number |
| Web team | Where do visitors leave the site? | Broken tracking after a site change |
| Finance | Does media spend match the invoices? | Paying or billing the wrong amount |
| Business development | What proof can we use in the next proposal? | Claims a client could challenge |
| Director of analytics (your manager) | Is it right, and can we explain it? | Two reports showing different numbers |

## Rules and accountability

Larkfield answers to its clients through contracts. These rules most often shape the data work:

- **Contract reporting terms:** which metrics, which format, which date.
- **Client data ownership:** results usually belong to the client. Do not show one client's figures to another, or use them in a proposal without permission.
- **Privacy:** keep names, emails and phone numbers out of reports and out of ad links. Health topics need extra care. Privacy laws differ by state.
- **Accessibility:** reports for federal clients usually must meet Section 508, a US law that requires digital content to work for people with disabilities. In practice: enough colour contrast, text descriptions for charts, and never colour alone to carry meaning.
- **Surveys for federal agencies** may need government approval first under the Paperwork Reduction Act.
- **Platform policies:** ad platforms limit targeting for some topics, such as health, housing and jobs.

## The numbers leadership watches

Definitions are in the [metric dictionary](03-metric-dictionary.md).

1. **Media spend** (`media_spend`): it is client money and must match the invoices.
2. **Budget pacing** (`budget_pacing`): shows early if a campaign will overspend or underspend.
3. **Conversions** (`conversions`): the actions clients pay for.
4. **Cost per conversion** (`cost_per_conversion`): the main guide for moving money between channels.
5. **Return on ad spend** (`roas`): for commercial clients only.
6. **Click-through rate** (`ctr`): an early sign of whether the message fits the audience.
7. **Website engagement rate** (`web_engagement_rate`): shows whether the visits were worth paying for.
8. **Social engagement rate** (`social_engagement_rate`): shows whether unpaid content connects with people.

## Words that mean something specific here

| Term | What it means here |
|---|---|
| Impression | One showing of an ad. One person can account for many. |
| Reach | The number of different people who saw the ad. You cannot add reach across channels, because the same person may be in both. |
| Conversion | An action the client wants, such as a sign-up or a call. It is not always a sale. |
| Key event | The name GA4 (Google Analytics 4, a website measurement tool) uses for an important action on a site. |
| Attribution | The rule that decides which ad gets credit for a conversion. |
| Flight | The dates when a campaign's ads run. |
| Pacing | Whether spending is on schedule. |
| Paid, owned, earned | Ads you buy; channels you control, such as your website; attention others give you, such as news coverage. |
| Organic | Not paid for, such as a normal social post. |
| UTM tag | A label added to a link so that GA4 knows which campaign sent the visitor. |
| Creative | The ad itself: the image, video or words. |
| Working media | Money that buys ad space, without fees or production costs. |
| Deliverable | Something the contract says you must hand over, such as a monthly report. |
| Lift | The extra result caused by the campaign, beyond what would have happened anyway. |

## How this sector differs from others

- **You report on other people's money.** Most of the dollars in your data belong to clients.
- **There is no single true count.** An ad platform and GA4 can report different conversions for the same campaign, and both can be working correctly. They use different rules for credit.
- **Success is not always a sale.** For most of Larkfield's clients, return on ad spend is the wrong question.

## Confirm with your manager

- Is client media money kept out of our revenue, or do some contracts count it?
- Which contracts pay by the hour, by fixed price, by retainer or by percentage of media?
- Who pays if a campaign overspends?
- When are monthly and quarterly reports due for each client?
- Do our clients' fiscal years end on 30 September, 30 June or another date?
- Do we see higher ad prices from October to December and in election years?
- Which contracts require Section 508 accessible reports, and who checks them?
- Do any of our surveys need Paperwork Reduction Act approval?
- Which privacy rules apply to our health-related campaigns?
- May we use client results in proposals? Who gives permission?
