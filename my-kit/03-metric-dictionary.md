# Metric dictionary with traps

Fifteen metrics for Larkfield Communications Group (an invented agency). Each id is the same in the practice data, the preview and the reference build.

**Three rules for every metric**

1. **Divide totals; never average rates.** To get a rate for several campaigns, add up the top numbers, add up the bottom numbers, then divide.
2. **State the period, the source and the population.** A number without them is not finished.
3. **Remove duplicate rows first.** A file loaded twice inflates every total.

Figures come from the kit's data generator. Most are also in the answer key, `expected-totals.json`. The three that are not (cost per click, and the all-channel cost per 1,000 impressions and conversion rate) were also recounted in the database.

GA4 means Google Analytics 4, the tool that measures website visits.

## Summary

| Id | Metric | Owner | Basis | Has a trap |
|---|---|---|---|---|
| `media_spend` | Media spend | Media director, with finance | Date the ad ran; all paid campaigns | Yes |
| `budget_pacing` | Budget pacing | Media director | Spend and plan, both up to the same date | Yes |
| `impressions` | Impressions | Media director | Date the ad was shown; paid only | Yes |
| `cpm` | Cost per 1,000 impressions | Media director | Date the ad ran; paid only | Yes |
| `clicks` | Clicks | Media director | Date of the click; paid only | Yes |
| `ctr` | Click-through rate | Media director | Ad activity date; paid only | Yes |
| `cpc` | Cost per click | Media director | Ad activity date; paid only | Yes |
| `conversions` | Conversions | Director of analytics | Date of the action; GA4; paid campaigns | Yes |
| `conversion_rate` | Conversion rate | Director of analytics | GA4; visits from paid campaigns | Yes |
| `cost_per_conversion` | Cost per conversion | Director of analytics | Campaigns with a conversion goal | Yes |
| `roas` | Return on ad spend | Director of analytics | Commercial clients' conversion-goal campaigns | Yes |
| `web_sessions` | Website sessions | Web lead | Date of the visit; all traffic | Yes |
| `web_engagement_rate` | Website engagement rate | Web lead | Date of the visit; all traffic | Yes |
| `social_engagement_rate` | Social engagement rate | Social media manager | Date the post was published; organic only | Yes |
| `video_completion_rate` | Video completion rate | Media director | Ad activity date; paid video only | Yes |

## Media spend (`media_spend`)

- **Definition:** Money spent on ad space for clients. It leaves out agency fees and the cost of making the ads.
- **Formula:** SUM(spend)
- **Basis:** The date the ad ran, not the invoice date. All paid campaigns, after duplicates are removed.
- **Grain it is valid at:** Can be added across days, campaigns, channels and clients.
- **Owner:** Media director, with finance
- **Last 12 months:** $11.79M, October 2025 to September 2026
- **Trap:** Finance may report by invoice date, so its monthly total can differ from yours. Fees mixed into spend also raise the total.
- **How to check it:** Spend by channel must add up to the total. The total must match the ad platforms, with any later credits listed.

## Budget pacing (`budget_pacing`)

- **Definition:** How much has been spent compared with what the plan says should be spent by now. 100% means on plan.
- **Formula:** SUM(spend to date) / SUM(planned spend to date)
- **Basis:** Both sides must stop at the same date. In a part-finished month, count only the share of the plan for the days that have passed.
- **Grain it is valid at:** Campaign, client or channel. Add both sides first, then divide.
- **Owner:** Media director
- **Last 12 months:** 98.3%, October 2025 to September 2026
- **Trap:** Comparing spend to date with the **full** budget makes every active campaign look underspent. A total near 100% can also hide one campaign far over and another far under.
- **How to check it:** List every campaign below 90% or above 110%. These limits are starting points; confirm them with your manager.

## Impressions (`impressions`)

- **Definition:** The number of times ads were shown.
- **Formula:** SUM(impressions)
- **Basis:** The date the ad was shown. Paid ads only. Counts ads served, whether or not a person noticed them.
- **Grain it is valid at:** Can be added across days, campaigns and channels.
- **Owner:** Media director
- **Last 12 months:** 966,573,755, October 2025 to September 2026
- **Trap:** Impressions are not people. "1 million impressions" may be far fewer people who saw the ad several times each.
- **How to check it:** Never lower than clicks for the same campaign and day.

## Cost per 1,000 impressions (`cpm`)

- **Definition:** What it costs to show ads 1,000 times. The M stands for "mille", Latin for thousand.
- **Formula:** SUM(spend) / SUM(impressions) × 1000
- **Basis:** Same dates and campaigns on both sides. Paid only.
- **Grain it is valid at:** Any level, if you divide the totals. Do not add or average.
- **Owner:** Media director
- **Last 12 months:** $12.20 for all channels; $15.89 for online video, October 2025 to September 2026
- **Trap:** A low cost is not always good. Cheap ads may reach the wrong people. Video normally costs more than display, so a change in channel mix moves the total even when no price has changed.
- **How to check it:** Compare within one channel, against the same month last year.

## Clicks (`clicks`)

- **Definition:** The number of times people clicked an ad's link to go to the client's website.
- **Formula:** SUM(clicks)
- **Basis:** The date of the click. Paid only. Link clicks only.
- **Grain it is valid at:** Can be added across days, campaigns and channels.
- **Owner:** Media director
- **Last 12 months:** 7,134,519, October 2025 to September 2026
- **Trap:** Some platforms also report "all clicks", which includes likes, comments and profile clicks. Using it inflates the number.
- **How to check it:** Compare with GA4 sessions from the same campaign. Sessions are usually a little lower. A large gap may mean a slow page, accidental clicks or missing link tags.

## Click-through rate (`ctr`)

- **Definition:** The share of ad showings that led to a click.
- **Formula:** SUM(clicks) / SUM(impressions)
- **Basis:** Same dates and campaigns on both sides. Paid only.
- **Grain it is valid at:** Any level, if you divide the totals. Do not average.
- **Owner:** Media director
- **Last 12 months:** 0.74%, October 2025 to September 2026
- **Trap:** Search ads get far higher rates than display ads, because the person is already looking. The total can fall just because more money moved to display or video.
- **How to check it:** Compare within a channel. The result must be between 0% and 100%.

## Cost per click (`cpc`)

- **Definition:** The average price paid for one click.
- **Formula:** SUM(spend) / SUM(clicks)
- **Basis:** Same dates and campaigns on both sides. Paid only.
- **Grain it is valid at:** Any level, if you divide the totals. Do not average.
- **Owner:** Media director
- **Last 12 months:** $1.65, October 2025 to September 2026
- **Trap:** Awareness and video campaigns are not bought for clicks. Judging them on cost per click makes good campaigns look bad.
- **How to check it:** `cpc` must equal `cpm` / (1000 × `ctr`) for the same campaigns and dates.

## Conversions (`conversions`)

- **Definition:** Actions the client asked for, completed on its website after a visit from a paid campaign. Examples: a sign-up, a download, a request for a call.
- **Formula:** SUM(GA4 conversions) where the visit came from a paid campaign
- **Basis:** The date of the action. GA4 is the official source for all channels. Credit goes to the campaign that brought that visit. Only actions on the client's approved list count.
- **Grain it is valid at:** Can be added across days, campaigns and channels.
- **Owner:** Director of analytics
- **Last 12 months:** 79,533, October 2025 to September 2026. The ad platforms claimed 103,284; see the trap.
- **Trap:** Each ad platform also reports conversions, using its own rules. Two platforms can both claim the same sign-up, so **adding platform numbers together double counts**. Some platforms also count people who saw an ad and never clicked. Visits with missing link tags cause the opposite problem: GA4 cannot credit the campaign.
- **How to check it:** Compare GA4 with platform-reported conversions by channel each month. Expect a gap; investigate when its size changes suddenly.

## Conversion rate (`conversion_rate`)

- **Definition:** Conversions for every 100 website visits from paid campaigns.
- **Formula:** SUM(GA4 conversions from paid campaigns) / SUM(GA4 sessions from paid campaigns)
- **Basis:** GA4 on both sides. Paid traffic only.
- **Grain it is valid at:** Any level, if you divide the totals. Do not average.
- **Owner:** Director of analytics
- **Last 12 months:** 1.6% for all paid campaigns; 5.2% for paid search, October 2025 to September 2026
- **Trap:** Ad platforms usually divide by **clicks**, not visits. The two rates differ even when both are correct. Dividing paid conversions by **all** website visits is a real error and makes the rate too low.
- **How to check it:** The bottom number must be smaller than `web_sessions`, which counts all traffic.

## Cost per conversion (`cost_per_conversion`)

- **Definition:** What the client paid in media for each wanted action.
- **Formula:** SUM(spend) / SUM(GA4 conversions), for campaigns with a conversion goal
- **Basis:** Only campaigns whose goal is a conversion. Awareness campaigns are left out of **both** sides.
- **Grain it is valid at:** Any level, if you divide the totals. Do not average.
- **Owner:** Director of analytics
- **Last 12 months:** $94.89, October 2025 to September 2026. Dividing all spend by all conversions would give $148.27; see the trap.
- **Trap:** Dividing **all** media spend by **all** conversions gives a different, higher number, because it includes awareness campaigns that were never meant to convert. Also, a newsletter sign-up and a sales lead are not worth the same, so do not rank clients by this number.
- **How to check it:** Spend used here must be lower than total `media_spend`. State which campaigns are included.

## Return on ad spend (`roas`)

- **Definition:** Dollars of conversion value for each dollar of media. A result of 3 means $3 of value for each $1 spent.
- **Formula:** SUM(conversion value) / SUM(spend), for commercial clients' campaigns with a conversion goal
- **Basis:** Commercial clients only, because only they give conversions a dollar value. GA4 value, by date of the action.
- **Grain it is valid at:** Any level inside commercial clients, if you divide the totals.
- **Owner:** Director of analytics
- **Last 12 months:** 3.87, October 2025 to September 2026, commercial clients only
- **Trap:** Including government or non-profit spend adds cost with no value, so the result looks far worse. Also, this is not profit: it ignores product costs and agency fees. The value of a sales lead is often an estimate from the client.
- **How to check it:** Filter to one government client. The answer should be blank, not zero.

## Website sessions (`web_sessions`)

- **Definition:** Visits to client websites. One person can make several visits.
- **Formula:** SUM(sessions)
- **Basis:** The date of the visit. GA4. All traffic: paid, organic, email and direct.
- **Grain it is valid at:** Can be added across days, sites and traffic sources.
- **Owner:** Web lead
- **Last 12 months:** 11,483,084, October 2025 to September 2026
- **Trap:** Sessions are not people. Never add up daily **users** to get monthly users, because the same person is counted again each day. Visitors who refuse tracking may be missing, so GA4 can count too few.
- **How to check it:** Sessions by traffic source must add up to the total. Watch the share with no known source; a jump often means broken link tags.

## Website engagement rate (`web_engagement_rate`)

- **Definition:** The share of visits where the person did something meaningful.
- **Formula:** SUM(engaged sessions) / SUM(sessions)
- **Basis:** GA4, all traffic, by date of the visit. By default GA4 counts a visit as engaged if it lasts longer than 10 seconds, has a key event, or has at least two page views.
- **Grain it is valid at:** Any level, if you divide the totals. Do not average.
- **Owner:** Web lead
- **Last 12 months:** 56.9%, October 2025 to September 2026
- **Trap:** The 10-second limit can be changed in the settings, so two client sites may not be comparable. This is also not the same as social engagement rate.
- **How to check it:** Engaged sessions can never exceed sessions. Engagement rate plus bounce rate equals 100% in GA4.

## Social engagement rate (`social_engagement_rate`)

- **Definition:** How often people reacted to unpaid posts and videos, compared with how often these were shown.
- **Formula:** SUM(reactions + comments + shares + saves) / SUM(organic impressions)
- **Basis:** The date the post was **published**, with all its activity counted up to the data's as-of date. Organic social posts and YouTube videos only; paid ads are left out.
- **Grain it is valid at:** Any level, if you divide the totals. Compare platforms with care.
- **Owner:** Social media manager
- **Last 12 months:** 3.2%, October 2025 to September 2026
- **Trap:** Many tools divide by **followers** or **reach** instead of impressions, which gives a very different rate. Platforms also use different names and rules for "impressions" and "views". Posts from the last few days are still collecting activity.
- **How to check it:** State the bottom number every time. Leave out posts less than 7 days old when you compare posts with each other.

## Video completion rate (`video_completion_rate`)

- **Definition:** The share of paid video ads that were played to the end after they started.
- **Formula:** SUM(video completions) / SUM(video starts)
- **Basis:** The date the ad ran. Paid video ads only, including ads on YouTube.
- **Grain it is valid at:** Any level, if you divide the totals. Compare ads of similar length.
- **Owner:** Media director
- **Last 12 months:** 54.2%, October 2025 to September 2026
- **Trap:** Shorter videos and videos that cannot be skipped almost always score higher. That does not make them better. A "view" is also not a completion: platforms count a view after different lengths of time.
- **How to check it:** Completions can never exceed starts. Split the results by video length and by skippable or not, where the data allows.

## Supporting measures

These help to check or explain the 15 main metrics. They are not headline figures.

| Id | Measure | Used for |
|---|---|---|
| `planned_spend` | Planned spend | The bottom number in budget pacing |
| `spend_with_repeats` | Spend with repeated rows | Showing the error when a file is loaded twice; never report it |
| `platform_conversions` | Platform-reported conversions | Comparing with GA4 |
| `overall_cost_per_conversion` | All spend divided by all conversions | Explaining why it differs from `cost_per_conversion` |
| `commercial_spend` | Commercial spend, conversion campaigns | The bottom number in return on ad spend |
| `conversion_value` | Conversion value | The top number in return on ad spend |
| `sales_leads` | Sales leads in the CRM | Commercial clients' leads |
| `qualified_share` | Qualified share of leads | Leads with a final answer only; Pending leads are left out |
| `cost_per_qualified_lead` | Cost per qualified lead | Conversion campaigns only, up to July 2026, because later leads are still Pending |
| `social_posts` | Posts published | Social activity |
| `social_impressions` | Organic impressions | The bottom number in social engagement rate |
| `social_engagements` | Social engagements | The top number in social engagement rate |

## Pairs that are often confused

| Pair | Why both can be right | When to use which |
|---|---|---|
| GA4 conversions and platform conversions | They give credit by different rules and sometimes on different dates | GA4 for client reports and comparing channels; platform numbers for tuning ads inside that platform |
| Clicks and sessions | A click happens on the ad; a session starts when the site loads | Clicks for ad performance; sessions for website performance |
| Impressions and reach | Impressions count showings; reach counts different people | Impressions for cost; reach for how many people were touched |
| Media spend and agency revenue | One is mostly client money; the other is what Larkfield earns | Spend for campaigns; revenue for company finance |
| Conversion rate and click-through rate | One measures the website, the other measures the ad | Low click-through: look at the ad. Low conversion: look at the page or the offer. |
| Social engagement rate and website engagement rate | One counts reactions to posts; the other counts meaningful visits | Always write the full name |
| Overall cost per conversion and the campaign-goal version | One uses all spend; ours uses only campaigns meant to convert | Ours for budget decisions; explain it whenever someone divides the two totals |

## Confirm with your manager

- Is GA4 the official source for conversions for every client?
- What is on each client's approved conversion list?
- Does media spend leave out fees in all our reports?
- Do we report by the date the ad ran or by the invoice date?
- What pacing limits trigger a warning: 90% and 110%, or others?
- Which campaigns count as having a conversion goal, and who decides?
- Which commercial clients give us conversion values, and are they real sales or estimates?
- Is our social engagement rate based on impressions, reach or followers?
- Did any client change GA4's 10-second engagement setting?
- How long do we wait before we treat GA4 and platform data as final?
