/* Larkfield Communications Group (invented): Data Analyst - Marketing and Communications kit.
 * Metric definitions follow examples/marketing-analyst-pilot/03-metric-dictionary.md; data follows examples/marketing-analyst-pilot/04-practice-data.md. */
(function () {
  const E = globalThis.ENGINE;
  const PAID = ['Paid search', 'Paid social', 'Display', 'Online video'];
  const TYPES = ['Government', 'Non-profit', 'Commercial'];
  const ASOF = '2026-09-30';

  // Row filters used by the metrics
  const ad = (V) => V.fact_ad_daily.filter((r) => r.load_no === 1);            // leaves out the file loaded twice
  const paidWeb = (V) => V.fact_web_daily.filter((r) => r.campaign_id !== '');  // visits credited to a paid campaign
  const goal = (r) => r.objective === 'Conversion';
  const commercial = (r) => r.client_type === 'Commercial';
  // Website and plan data have no age band, so these metrics cannot be split by age: return blank, not a wrong number
  const noAge = (fn) => (V, f) => (f && f.age_band ? null : fn(V, f));
  const L12 = () => ({ months: E.periodMonths('L12') });
  const range = (id, name, metric, lo, hi, filter) => ({ id, name, run: () => { const v = E.metric(metric, Object.assign(L12(), filter || {})); return { pass: v >= lo && v <= hi, detail: E.metricFmt(metric, v) }; } });
  const countBad = (rows, bad) => { const n = E.count(rows, bad); return { pass: n === 0, detail: `${n} rows` }; };
  const planted = (id, name, rule, n) => ({ id, name, run: () => { const x = E.runRules().find((r) => r.id === rule).failed; return { pass: x === n, detail: `${x} rows, expected ${n}` }; } });
  const spendByInvoiceKey = (D) => { const m = new Map(); for (const a of D.tables.fact_ad_daily) if (a.load_no === 1) { const k = `${a.month}|${a.client_id}|${a.channel}`; m.set(k, (m.get(k) || 0) + a.spend); } return m; };

  // ---------- live text helpers: every figure in the text is calculated from the data, never typed ----------
  const num = (x) => `<b class="livev" title="Live value from the generator">${x}</b>`;
  /** One metric for one or more months, with an optional filter. */
  const fig = (id, months, filter) => num(E.metricFmt(id, E.metric(id, Object.assign({ months: [].concat(months) }, filter || {}))));
  const tbl = (head, rows) => `<div class="tw"><table><thead><tr>${head.map((h, i) => `<th class="${i ? 'num' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td class="${i ? 'num' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  let paceMemo = null;
  /** Campaigns that finished below 90% or above 110% of budget. */
  const offPace = () => {
    if (paceMemo) return paceMemo;
    const D = E.load(), s = {};
    for (const a of D.tables.fact_ad_daily) if (a.load_no === 1) s[a.campaign_id] = (s[a.campaign_id] || 0) + a.spend;
    paceMemo = D.tables.dim_campaign.map((c) => ({ c, spend: s[c.campaign_id], pace: s[c.campaign_id] / c.budget })).filter((x) => x.pace < 0.9 || x.pace > 1.1).sort((a, b) => b.pace - a.pace);
    return paceMemo;
  };
  const failed = (id) => E.runRules().find((r) => r.id === id).failed;
  // The Website page shows all nine traffic channels; every other page shows the four paid ones.
  const onWebPage = () => typeof location !== 'undefined' && /^#\/web([/?]|$)/.test(location.hash);
  // The Return on investment page lists the four commercial clients only.
  const onRoiPage = () => typeof location !== 'undefined' && /^#\/roi([/?]|$)/.test(location.hash);
  // Leads need up to 60 days to be accepted or rejected, so cost per qualified lead stops at the last finished month.
  const LAST_FINISHED = '2026-07';
  const ALL_CHANNELS = [...PAID, 'Organic search', 'Organic social', 'Email', 'Direct', 'Unassigned'];
  const MAIN = ['media_spend', 'budget_pacing', 'impressions', 'cpm', 'clicks', 'ctr', 'cpc', 'conversions', 'conversion_rate', 'cost_per_conversion', 'roas', 'web_sessions', 'web_engagement_rate', 'social_engagement_rate', 'video_completion_rate'];

  globalThis.KIT = {
    fig, tbl, num, offPace, failed,
    meta: {
      product: 'Larkfield Campaign Analytics', company: 'Larkfield Communications Group', brandLetter: 'L',
      industry: 'marketing and communications agency (government, non-profit and commercial clients)',
      role: 'Data Analyst - Marketing and Communications', roleFamily: 'data-analyst',
      stack: { Ingestion: 'CSV exports (GA4, ad platforms)', Warehouse: 'DuckDB', Transformation: 'SQL', Orchestration: 'Python', Dashboards: 'Power BI', 'Data science': 'Python notebook', 'Version control': 'GitHub' },
      asOf: ASOF, asOfMonth: '2026-09', seed: 20260930, version: '1.0',
      jobDescription: 'job-description/JOB_DESCRIPTION.md',
    },

    dims: {
      client_type: { label: 'Client type', values: TYPES },
      channel: { label: 'Channel', get values() { return onWebPage() ? ALL_CHANNELS : PAID; } },
      objective: { label: 'Campaign goal', values: ['Conversion', 'Awareness'] },
      region: { label: 'Region', values: ['Mid-Atlantic', 'Northeast', 'South', 'Midwest', 'West'] },
      age_band: { label: 'Age band', values: ['18-34', '35-54', '55+'] },
      platform: { label: 'Social platform', values: ['Facebook', 'Instagram', 'LinkedIn', 'X', 'YouTube'] },
      format: { label: 'Post format', values: ['Image', 'Video', 'Link', 'Text'] },
      topic: { label: 'Post topic', values: ['Education', 'Event', 'Story', 'Promotion'] },
      client_id: { label: 'Client', get values() { return onRoiPage() ? ['CL11', 'CL12', 'CL13', 'CL14'] : null; } },
      form_type: { label: 'Form type', values: ['Demo request', 'Quote request', 'Download'] },
      company_size: { label: 'Company size', values: ['Small', 'Medium', 'Large'] },
    },

    metrics: {
      media_spend: { label: 'Media spend', fmt: 'money', good: 'up', owner: 'Media director, with finance', definition: 'Money spent on ad space for clients, without agency fees or the cost of making ads.', formula: 'SUM(spend), repeated rows removed', basis: 'Date the ad ran. All paid campaigns.', trap: 'Finance may report by invoice date, and fees mixed into spend raise the total.', calc: (V) => E.sum(ad(V), 'spend') },
      budget_pacing: { label: 'Budget pacing', fmt: 'pct', good: 'up', owner: 'Media director', definition: 'Spend compared with what the plan says should be spent by now. 100% means on plan.', formula: 'SUM(spend to date) ÷ SUM(planned spend to date)', basis: 'Both sides stop at the same date.', trap: 'Comparing with the full budget makes active campaigns look underspent. A good total can hide campaigns far over and far under.', calc: noAge((V) => E.div(E.sum(ad(V), 'spend'), E.sum(V.fact_media_plan, 'planned_spend'))) },
      impressions: { label: 'Impressions', fmt: 'num', good: 'up', owner: 'Media director', definition: 'The number of times ads were shown.', formula: 'SUM(impressions)', basis: 'Date the ad was shown. Paid only.', trap: 'Impressions are not people: one person can see an ad many times.', calc: (V) => E.sum(ad(V), 'impressions') },
      cpm: { label: 'Cost per 1,000 impressions', fmt: 'usd2', good: 'down', owner: 'Media director', definition: 'What it costs to show ads 1,000 times.', formula: 'SUM(spend) ÷ SUM(impressions) × 1000', basis: 'Date the ad ran. Paid only.', trap: 'A change in channel mix moves the total even when no price has changed.', calc: (V) => { const a = ad(V), x = E.div(E.sum(a, 'spend'), E.sum(a, 'impressions')); return x == null ? null : x * 1000; } },
      clicks: { label: 'Clicks', fmt: 'num', good: 'up', owner: 'Media director', definition: "Times people clicked an ad's link to the client's website.", formula: 'SUM(clicks)', basis: 'Date of the click. Paid link clicks only.', trap: '"All clicks" on some platforms also counts likes and profile clicks.', calc: (V) => E.sum(ad(V), 'clicks') },
      ctr: { label: 'Click-through rate', fmt: 'pct', good: 'up', owner: 'Media director', definition: 'The share of ad showings that led to a click.', formula: 'SUM(clicks) ÷ SUM(impressions)', basis: 'Ad activity date. Paid only.', trap: 'Search is far higher than display. The total falls when money moves to display or video.', calc: (V) => { const a = ad(V); return E.div(E.sum(a, 'clicks'), E.sum(a, 'impressions')); } },
      cpc: { label: 'Cost per click', fmt: 'usd2', good: 'down', owner: 'Media director', definition: 'The average price paid for one click.', formula: 'SUM(spend) ÷ SUM(clicks)', basis: 'Ad activity date. Paid only.', trap: 'Awareness and video campaigns are not bought for clicks.', calc: (V) => { const a = ad(V); return E.div(E.sum(a, 'spend'), E.sum(a, 'clicks')); } },
      conversions: { label: 'Conversions', fmt: 'num', good: 'up', owner: 'Director of analytics', definition: 'Actions the client asked for, completed on its website after a visit from a paid campaign.', formula: "SUM(GA4 conversions) where campaign_id <> ''", basis: 'Date of the action. GA4 (Google Analytics 4) is the official source.', trap: 'Each ad platform counts by its own rules, so adding platform numbers together double counts. Missing link tags cause the opposite problem.', calc: noAge((V) => E.sum(paidWeb(V), 'conversions')) },
      conversion_rate: { label: 'Conversion rate', fmt: 'pct', good: 'up', owner: 'Director of analytics', definition: 'Conversions for every 100 website visits from paid campaigns.', formula: 'SUM(paid conversions) ÷ SUM(paid sessions)', basis: 'GA4 on both sides. Paid traffic only.', trap: 'Ad platforms divide by clicks. Dividing by all website visits is an error.', calc: noAge((V) => { const w = paidWeb(V); return E.div(E.sum(w, 'conversions'), E.sum(w, 'sessions')); }) },
      cost_per_conversion: { label: 'Cost per conversion', fmt: 'usd2', good: 'down', owner: 'Director of analytics', definition: 'What the client paid in media for each wanted action.', formula: "SUM(spend) ÷ SUM(GA4 conversions), where objective = 'Conversion'", basis: 'Campaigns with a conversion goal, on both sides.', trap: 'Dividing all spend by all conversions gives a higher number, because it includes awareness campaigns.', calc: noAge((V) => E.div(E.sum(ad(V).filter(goal), 'spend'), E.sum(paidWeb(V).filter(goal), 'conversions'))) },
      roas: { label: 'Return on ad spend', fmt: 'dec', good: 'up', owner: 'Director of analytics', definition: 'Dollars of conversion value for each dollar of media. Commercial clients only.', formula: 'SUM(conversion value) ÷ SUM(spend), commercial conversion campaigns', basis: 'GA4 value by date of the action.', trap: 'Including government or non-profit spend adds cost with no value. This is also not profit.', calc: noAge((V) => E.div(E.sum(paidWeb(V).filter((r) => goal(r) && commercial(r)), 'conversion_value'), E.sum(ad(V).filter((r) => goal(r) && commercial(r)), 'spend'))) },
      web_sessions: { label: 'Website sessions', fmt: 'num', good: 'up', owner: 'Web lead', definition: 'Visits to client websites. One person can make several visits.', formula: 'SUM(sessions)', basis: 'Date of the visit. GA4, all traffic.', trap: 'Sessions are not people. Never add up daily users to get monthly users.', calc: noAge((V) => E.sum(V.fact_web_daily, 'sessions')) },
      web_engagement_rate: { label: 'Website engagement rate', fmt: 'pct', good: 'up', owner: 'Web lead', definition: 'The share of visits where the person did something meaningful.', formula: 'SUM(engaged sessions) ÷ SUM(sessions)', basis: 'Date of the visit. GA4, all traffic.', trap: 'The time limit for an engaged visit can be changed in the settings, so sites may not be comparable.', calc: noAge((V) => E.div(E.sum(V.fact_web_daily, 'engaged_sessions'), E.sum(V.fact_web_daily, 'sessions'))) },
      social_engagement_rate: { label: 'Social engagement rate', fmt: 'pct', good: 'up', owner: 'Social media manager', definition: 'How often people reacted to unpaid posts and videos, compared with how often these were shown.', formula: 'SUM(reactions + comments + shares + saves) ÷ SUM(impressions)', basis: 'Date the post was published. Organic only.', trap: 'Many tools divide by followers or reach. Posts from the last few days are still collecting activity.', calc: (V) => E.div(E.sum(V.fact_social_post, (r) => r.reactions + r.comments + r.shares + r.saves), E.sum(V.fact_social_post, 'impressions')) },
      video_completion_rate: { label: 'Video completion rate', fmt: 'pct', good: 'up', owner: 'Media director', definition: 'The share of paid video ads that played to the end after they started.', formula: 'SUM(video completions) ÷ SUM(video starts)', basis: 'Date the ad ran. Paid video only.', trap: 'Shorter videos almost always score higher. A view is not a completion.', calc: (V) => { const a = ad(V); return E.div(E.sum(a, 'video_completions'), E.sum(a, 'video_starts')); } },

      // Supporting measures: used to check or explain the 15 main metrics
      planned_spend: { label: 'Planned spend', fmt: 'money', good: 'up', owner: 'Media director', definition: 'The agreed media budget for the period.', formula: 'SUM(planned_spend)', basis: 'Month of the plan.', calc: noAge((V) => E.sum(V.fact_media_plan, 'planned_spend')) },
      spend_with_repeats: { label: 'Spend with repeated rows (wrong)', fmt: 'money', good: 'down', owner: 'Director of analytics', definition: 'What media spend would show if the file loaded twice were not cleaned. For teaching only.', formula: 'SUM(spend), nothing removed', basis: 'Date the ad ran.', calc: (V) => E.sum(V.fact_ad_daily, 'spend') },
      platform_conversions: { label: 'Platform-reported conversions', fmt: 'num', good: 'up', owner: 'Media team', definition: 'Conversions the ad platforms claim, added together. Not the official count.', formula: 'SUM(platform_conversions)', basis: "Each platform's own rules.", trap: 'Two platforms can claim the same action.', calc: (V) => E.sum(ad(V), 'platform_conversions') },
      overall_cost_per_conversion: { label: 'All spend ÷ all conversions', fmt: 'usd2', good: 'down', owner: 'Director of analytics', definition: 'Includes awareness campaigns, so it is higher than the official cost per conversion.', formula: 'SUM(spend) ÷ SUM(GA4 paid conversions)', basis: 'All paid campaigns.', calc: noAge((V) => E.div(E.sum(ad(V), 'spend'), E.sum(paidWeb(V), 'conversions'))) },
      commercial_spend: { label: 'Commercial spend (conversion campaigns)', fmt: 'money', good: 'up', owner: 'Media director', definition: "Media spend on commercial clients' campaigns with a conversion goal. The bottom number in return on ad spend.", formula: "SUM(spend) where client_type = 'Commercial' and objective = 'Conversion'", basis: 'Date the ad ran.', calc: noAge((V) => E.sum(ad(V).filter((r) => goal(r) && commercial(r)), 'spend')) },
      conversion_value: { label: 'Conversion value', fmt: 'money', good: 'up', owner: 'Director of analytics', definition: "Dollar value of conversions from commercial clients' campaigns with a conversion goal. The top number in return on ad spend.", formula: "SUM(conversion_value), commercial conversion campaigns", basis: 'GA4, date of the action.', trap: 'The value of a lead is often an estimate from the client, not money received.', calc: noAge((V) => E.sum(paidWeb(V).filter((r) => goal(r) && commercial(r)), 'conversion_value')) },
      sales_leads: { label: 'Sales leads', fmt: 'num', good: 'up', owner: 'Director of analytics', definition: 'Leads recorded in the CRM (customer relationship management system) for commercial clients.', formula: 'COUNT(lead_id)', basis: 'Date the lead arrived.', trap: 'Always a little lower than GA4 conversions, because some never reach the CRM.', calc: noAge((V) => V.fact_lead.length) },
      qualified_share: { label: 'Qualified share of leads', fmt: 'pct', good: 'up', owner: 'Director of analytics', definition: 'Of the leads with a final answer, the share that sales accepted.', formula: "COUNT(qualified = 'Yes') ÷ COUNT(qualified is 'Yes' or 'No')", basis: 'Date the lead arrived. Pending leads are left out.', trap: 'Counting Pending leads as "No" makes recent months look bad.', calc: noAge((V) => E.div(E.count(V.fact_lead, (r) => r.qualified === 'Yes'), E.count(V.fact_lead, (r) => r.qualified !== 'Pending'))) },
      cost_per_qualified_lead: { label: 'Cost per qualified lead', fmt: 'usd2', good: 'down', owner: 'Director of analytics', definition: 'Media spend for each lead that sales accepted. Commercial campaigns with a conversion goal, on both sides, up to July 2026.', formula: "SUM(spend) ÷ COUNT(qualified leads), commercial conversion campaigns, finished months", basis: 'Date the ad ran and date the lead arrived.', trap: 'August and September 2026 are blank, because most of their leads are still Pending.', calc: noAge((V) => { const goals = new Set(V.__all.dim_campaign.filter(goal).map((c) => c.campaign_id)); return E.div(E.sum(ad(V).filter((r) => goal(r) && commercial(r) && r.month <= LAST_FINISHED), 'spend'), E.count(V.fact_lead, (r) => goals.has(r.campaign_id) && r.month <= LAST_FINISHED && r.qualified === 'Yes')); }) },
      social_posts: { label: 'Posts published', fmt: 'num', good: 'up', owner: 'Social media manager', definition: 'Unpaid posts and YouTube videos published in the period.', formula: 'COUNT(post_id)', basis: 'Date published.', calc: (V) => V.fact_social_post.length },
      social_impressions: { label: 'Organic impressions', fmt: 'num', good: 'up', owner: 'Social media manager', definition: 'Times unpaid posts and videos were shown.', formula: 'SUM(impressions)', basis: 'Date the post was published.', calc: (V) => E.sum(V.fact_social_post, 'impressions') },
      social_engagements: { label: 'Social engagements', fmt: 'num', good: 'up', owner: 'Social media manager', definition: 'Reactions, comments, shares and saves, added together.', formula: 'SUM(reactions + comments + shares + saves)', basis: 'Date the post was published.', calc: (V) => E.sum(V.fact_social_post, (r) => r.reactions + r.comments + r.shares + r.saves) },
    },

    // Extra items for the "Needs attention" list
    attention: () => {
      const off = offPace(), m = (x) => E.metricFmt('cost_per_conversion', E.metric('cost_per_conversion', { months: [x], channel: 'Paid social' }));
      return [
        ['warn', 'Paid social costs more per conversion each month', `${m('2026-03')} in March 2026, ${m('2026-09')} in September 2026. Owner: Media director.`, '#/campaigns?channel=Paid%20social'],
        ['info', `${off.length} campaigns finished well off budget`, 'Below 90% or above 110% of the approved budget over the 24 months. Owner: Media director.', '#/campaigns'],
      ];
    },

    rules: [
      { id: 'DQ-01', name: 'each ad row is loaded once', table: 'fact_ad_daily', kind: 'unique', severity: 'warn', owner: 'Marketing data specialist', why: 'Part of the August 2026 paid social file was loaded twice. Adding up every row overstates spend. Keep one row per ad_row_id.', test: (r) => r.load_no === 1, sql: 'select ad_row_id, count(*) from raw.fact_ad_daily group by 1 having count(*) > 1' },
      { id: 'DQ-02', name: 'unassigned visits stay under 500 a day', table: 'fact_web_daily', kind: 'expression', severity: 'warn', owner: 'Media team', why: 'A jump in visits with no known source usually means link tags are missing. The campaign loses credit for its conversions.', test: (r) => r.channel !== 'Unassigned' || r.sessions <= 500, sql: "select * from fact_web_daily where channel = 'Unassigned' and sessions > 500" },
      { id: 'DQ-03', name: 'ads stop on the campaign end date', table: 'fact_ad_daily', kind: 'expression', severity: 'warn', owner: 'Media director', why: 'The money was really spent, but the client did not approve it for those days. Tell the media director.', setup: (D) => new Map(D.tables.dim_campaign.map((c) => [c.campaign_id, c.end_date])), test: (r, m) => r.date <= m.get(r.campaign_id), sql: 'select a.* from fact_ad_daily a join dim_campaign c using (campaign_id) where a.date > c.end_date' },
      { id: 'DQ-04', name: 'invoice is within 1% of ad spend', table: 'fact_media_invoice', kind: 'reconciliation', severity: 'warn', owner: 'Finance', why: 'An invoice well above ad spend often has an agency fee mixed in. Ask finance to split it.', setup: spendByInvoiceKey, test: (r, m) => r.invoiced_amount <= m.get(`${r.month}|${r.client_id}|${r.channel}`) * 1.01 },
      { id: 'DQ-05', name: 'every ad row has a known campaign', table: 'fact_ad_daily', kind: 'relationships', severity: 'error', owner: 'Media team', why: 'Spend without a campaign falls out of client reports.', setup: (D) => new Set(D.tables.dim_campaign.map((c) => c.campaign_id)), test: (r, s) => s.has(r.campaign_id) },
      { id: 'DQ-06', name: 'paid visits have a known campaign', table: 'fact_web_daily', kind: 'relationships', severity: 'error', owner: 'Web lead', why: 'A paid visit without a campaign cannot be credited.', setup: (D) => new Set(D.tables.dim_campaign.map((c) => c.campaign_id)), test: (r, s) => (PAID.includes(r.channel) ? s.has(r.campaign_id) : r.campaign_id === '') },
      { id: 'DQ-07', name: 'clicks are not more than impressions', table: 'fact_ad_daily', kind: 'expression', severity: 'error', owner: 'Marketing data specialist', why: 'An ad cannot be clicked more often than it is shown.', test: (r) => r.clicks <= r.impressions },
      { id: 'DQ-08', name: 'no dates after the as-of date', table: 'fact_web_daily', kind: 'expression', severity: 'error', owner: 'Marketing data specialist', why: 'Future dates mean a time zone or date format problem.', test: (r) => r.date <= ASOF },
    ],

    checks: [
      planted('C01', 'Planted: ad file loaded twice', 'DQ-01', 240),
      planted('C02', 'Planted: missing link tags', 'DQ-02', 21),
      planted('C03', 'Planted: ads after the end date', 'DQ-03', 12),
      planted('C04', 'Planted: agency fee in the invoice', 'DQ-04', 3),
      { id: 'C05', name: 'Repeated ad rows are exact copies, and ids are unique otherwise', run: (D) => { const first = new Map(); let bad = 0; for (const r of D.tables.fact_ad_daily) { if (r.load_no === 1) { if (first.has(r.ad_row_id)) bad++; first.set(r.ad_row_id, r); } else { const o = first.get(r.ad_row_id); if (!o || o.spend !== r.spend || o.date !== r.date) bad++; } } return { pass: bad === 0, detail: `${bad} rows` }; } },
      { id: 'C06', name: 'Ids are unique in every other table', run: (D) => { const keys = { dim_client: 'client_id', dim_campaign: 'campaign_id', dim_date: 'date', dim_channel: 'channel', fact_media_plan: 'plan_id', fact_media_invoice: 'invoice_id', fact_web_daily: 'web_row_id', fact_social_post: 'post_id', fact_lead: 'lead_id' }; const bad = Object.entries(keys).filter(([t, k]) => new Set(D.tables[t].map((r) => r[k])).size !== D.tables[t].length).map(([t]) => t); return { pass: !bad.length, detail: bad.join(', ') || '9 tables' }; } },
      { id: 'C07', name: 'One row per day, website, channel and campaign in web data', run: (D) => { const s = new Set(); let n = 0; for (const r of D.tables.fact_web_daily) { const k = `${r.date}|${r.client_id}|${r.channel}|${r.campaign_id}`; if (s.has(k)) n++; s.add(k); } return { pass: n === 0, detail: `${n} repeats` }; } },
      { id: 'C08', name: 'Every client and campaign id exists, and they belong together', run: (D) => { const c = new Map(D.tables.dim_client.map((x) => [x.client_id, x.client_type])), p = new Map(D.tables.dim_campaign.map((x) => [x.campaign_id, x.client_id])); let n = 0; for (const t of Object.keys(D.tables)) for (const r of D.tables[t]) { if ('client_id' in r && c.get(r.client_id) !== r.client_type) n++; if (r.campaign_id && p.get(r.campaign_id) !== r.client_id) n++; } return { pass: n === 0, detail: `${n} rows` }; } },
      { id: 'C09', name: 'Spend by paid channel adds up to the total', run: () => { const t = E.metric('media_spend', L12()); const s = PAID.reduce((a, c) => a + E.metric('media_spend', Object.assign(L12(), { channel: c })), 0); return { pass: Math.abs(t - s) < 1, detail: `difference $${Math.abs(t - s).toFixed(2)}` }; } },
      { id: 'C10', name: 'Monthly conversions add up to the 12-month total', run: () => { const t = E.metric('conversions', L12()); const s = E.periodMonths('L12').reduce((a, m) => a + E.metric('conversions', { months: [m] }), 0); return { pass: t === s, detail: `difference ${t - s}` }; } },
      { id: 'C11', name: 'Campaign budget equals its plan rows', run: (D) => { const m = {}; for (const p of D.tables.fact_media_plan) m[p.campaign_id] = (m[p.campaign_id] || 0) + p.planned_spend; return countBad(D.tables.dim_campaign, (c) => Math.abs(c.budget - m[c.campaign_id]) > 0.01); } },
      { id: 'C12', name: 'Engaged sessions and conversions never exceed sessions', run: (D) => countBad(D.tables.fact_web_daily, (r) => r.engaged_sessions > r.sessions || r.conversions > r.sessions) },
      { id: 'C13', name: 'Video: completions ≤ starts ≤ impressions', run: (D) => countBad(D.tables.fact_ad_daily, (r) => r.video_completions > r.video_starts || r.video_starts > r.impressions) },
      { id: 'C14', name: 'Dates match their month, and none is after the as-of date', run: (D) => { let n = 0; for (const t of Object.keys(D.tables)) for (const r of D.tables[t]) { const d = r.date || r.publish_date || r.created_date; if (d && (d > ASOF || d.slice(0, 7) !== r.month)) n++; } return { pass: n === 0, detail: `${n} rows` }; } },
      { id: 'C15', name: 'Only commercial clients have conversion value and leads', run: (D) => { const n = E.count(D.tables.fact_web_daily, (r) => !commercial(r) && r.conversion_value !== 0) + E.count(D.tables.fact_lead, (r) => !commercial(r)); return { pass: n === 0, detail: `${n} rows` }; } },
      { id: 'C16', name: 'Leads from the last 60 days, and only those, are Pending', run: (D) => { const cut = E.addDays(ASOF, -60); return countBad(D.tables.fact_lead, (r) => (r.created_date > cut) !== (r.qualified === 'Pending')); } },
      { id: 'C17', name: '6 to 10 campaigns finish below 90% or above 110% of budget', run: (D) => { const s = {}; for (const a of D.tables.fact_ad_daily) if (a.load_no === 1) s[a.campaign_id] = (s[a.campaign_id] || 0) + a.spend; const n = D.tables.dim_campaign.filter((c) => { const p = s[c.campaign_id] / c.budget; return p < 0.9 || p > 1.1; }).length; return { pass: n >= 6 && n <= 10, detail: `${n} campaigns` }; } },
      { id: 'C18', name: 'Story: paid social cost per conversion rises every month, April to September 2026', run: () => { const v = E.months('2026-03', 7).map((m) => E.metric('cost_per_conversion', { months: [m], channel: 'Paid social' })); return { pass: v.every((x, i) => i === 0 || x > v[i - 1]), detail: v.map((x) => '$' + Math.round(x)).join(', ') }; } },
      { id: 'C19', name: 'Story: paid search stays within 15% of its March 2026 cost', run: () => { const v = E.months('2026-03', 7).map((m) => E.metric('cost_per_conversion', { months: [m], channel: 'Paid search' })); return { pass: v.every((x) => Math.abs(x / v[0] - 1) <= 0.15), detail: v.map((x) => '$' + Math.round(x)).join(', ') }; } },
      { id: 'C20', name: 'Platforms claim 25% to 45% more conversions than GA4', run: (D) => { const ms = new Set(E.periodMonths('L12')); const p = E.sum(D.tables.fact_ad_daily.filter((r) => r.load_no === 1 && ms.has(r.month)), 'platform_conversions'); const x = p / E.metric('conversions', L12()) - 1; return { pass: x >= 0.25 && x <= 0.45, detail: E.fmt.pct(x) }; } },
      { id: 'C21', name: 'Qualified share of finished leads is 15% to 35%', run: (D) => { const d = D.tables.fact_lead.filter((r) => r.qualified !== 'Pending'); const x = E.count(d, (r) => r.qualified === 'Yes') / d.length; return { pass: x >= 0.15 && x <= 0.35, detail: E.fmt.pct(x) }; } },
      { id: 'C22', name: 'Return on ad spend is blank, not zero, for government clients', run: () => { const v = E.metric('roas', Object.assign(L12(), { client_type: 'Government' })); return { pass: v === null, detail: String(v) }; } },
      { id: 'C23', name: 'Campaign names are unique', run: (D) => { const n = new Set(D.tables.dim_campaign.map((c) => c.campaign_name)).size; return { pass: n === D.tables.dim_campaign.length, detail: `${n} names for ${D.tables.dim_campaign.length} campaigns` }; } },
      { id: 'C24', name: 'Government spend in August and September is at least 5% above its monthly average, both years', run: () => { const x = ['P12', 'L12'].map((p) => { const ms = E.periodMonths(p), g = (months) => E.metric('media_spend', { months, client_type: 'Government' }); return g(ms.slice(10)) / 2 / (g(ms) / 12); }); return { pass: x.every((v) => v >= 1.05), detail: x.map((v) => E.fmt.pct(v, 0)).join(' and ') + ' of average' }; } },
      { id: 'C25', name: 'Spend shares by channel and client type are within 4 points of the plan', run: () => { const t = E.metric('media_spend', L12()); const want = [['channel', 'Paid search', 0.28], ['channel', 'Paid social', 0.32], ['channel', 'Display', 0.15], ['channel', 'Online video', 0.25], ['client_type', 'Government', 0.5], ['client_type', 'Commercial', 0.3], ['client_type', 'Non-profit', 0.2], ['objective', 'Conversion', 0.6]]; const got = want.map(([d, v, w]) => [v, E.metric('media_spend', Object.assign(L12(), { [d]: v })) / t, w]); return { pass: got.every(([, a, w]) => Math.abs(a - w) <= 0.04), detail: got.map(([v, a]) => `${v} ${E.fmt.pct(a, 0)}`).join(', ') }; } },
      { id: 'C26', name: 'Lead model is useful but not perfect (AUC 0.65 to 0.85)', run: (D) => { const m = D.ops.models.lead_score; return { pass: m.auc > 0.65 && m.auc < 0.85, detail: `AUC ${m.auc.toFixed(3)} on ${E.fmt.num(m.nTest)} later leads` }; } },
      { id: 'C27', name: 'Lead model: the leak makes it look much better', run: (D) => { const m = D.ops.models.lead_score; return { pass: m.leakAuc > m.auc + 0.1, detail: `${m.leakAuc.toFixed(3)} with sales calls, ${m.auc.toFixed(3)} without` }; } },
      { id: 'C28', name: 'Leads are 90% to 97% of commercial paid conversions', run: (D) => { const x = D.tables.fact_lead.length / E.sum(D.tables.fact_web_daily.filter((r) => commercial(r) && r.campaign_id), 'conversions'); return { pass: x >= 0.9 && x <= 0.97, detail: E.fmt.pct(x) }; } },
      range('R01', 'Media spend $11M to $13M', 'media_spend', 11e6, 13e6),
      range('R02', 'Budget pacing 95% to 103%', 'budget_pacing', 0.95, 1.03),
      range('R03', 'Cost per 1,000 impressions $9 to $17', 'cpm', 9, 17),
      range('R04', 'Click-through rate 0.5% to 1.1%', 'ctr', 0.005, 0.011),
      range('R05', 'Cost per click $1.20 to $2.40', 'cpc', 1.2, 2.4),
      range('R06', 'Conversion rate 1.0% to 2.5%', 'conversion_rate', 0.01, 0.025),
      range('R07', 'Cost per conversion $70 to $160', 'cost_per_conversion', 70, 160),
      range('R08', 'Return on ad spend 2.0 to 5.0', 'roas', 2, 5),
      range('R09', 'Website engagement rate 50% to 70%', 'web_engagement_rate', 0.5, 0.7),
      range('R10', 'Social engagement rate 1.5% to 5%', 'social_engagement_rate', 0.015, 0.05),
      range('R11', 'Video completion rate 35% to 65%', 'video_completion_rate', 0.35, 0.65),
    ],

    answerKey: [
      { metric: 'media_spend', period: 'L12' },
      { metric: 'media_spend', period: '2026-08', filter: { channel: 'Paid social' }, label: 'Media spend, repeated rows removed' },
      { metric: 'budget_pacing', period: 'L12' }, { metric: 'impressions', period: 'L12' },
      { metric: 'cpm', period: 'L12', filter: { channel: 'Online video' } },
      { metric: 'clicks', period: 'L12' }, { metric: 'ctr', period: 'L12' }, { metric: 'conversions', period: 'L12' },
      { metric: 'conversion_rate', period: 'L12', filter: { channel: 'Paid search' } },
      { metric: 'cost_per_conversion', period: 'L12' },
      { metric: 'roas', period: 'L12', filter: { client_type: 'Commercial' } },
      { metric: 'web_sessions', period: 'L12' }, { metric: 'web_engagement_rate', period: 'L12' },
      { metric: 'social_engagement_rate', period: 'L12' }, { metric: 'video_completion_rate', period: 'L12' },
    ],

    tables: {
      dim_client: { desc: 'The 14 clients. All names are invented.', grain: 'client', columns: { client_id: 'Client number', client_name: 'Invented name', client_type: 'Government, Non-profit or Commercial', service_area: 'Subject area', fiscal_year_end: "Last month of the client's fiscal year" } },
      dim_campaign: { desc: 'The 72 campaigns.', grain: 'campaign', columns: { campaign_id: 'Campaign number', campaign_name: 'Name used in link tags', client_id: 'Client', client_type: 'Client type', objective: 'Awareness or Conversion', region: 'Main target region', start_date: 'First day ads should run', end_date: 'Last day ads should run', budget: 'Approved media budget', video_length_sec: 'Length of the video ad in seconds; blank if none' } },
      dim_date: { desc: 'One row per day.', grain: 'day', columns: { date: 'Day', month: 'Month (YYYY-MM)', quarter: 'Calendar quarter', federal_fiscal_year: 'Runs from 1 October to 30 September' } },
      dim_channel: { desc: 'The nine channels.', grain: 'channel', columns: { channel: 'Channel name', channel_type: 'Paid, Not paid or Unknown' } },
      fact_ad_daily: { desc: 'Ad platform exports. Contains some rows loaded twice.', grain: 'day, campaign, paid channel and age band', columns: { ad_row_id: 'Row number from the platform', date: 'Day the ad ran', month: 'Month', campaign_id: 'Campaign', client_id: 'Client', client_type: 'Client type', objective: 'Campaign goal', region: 'Target region', channel: 'Paid channel', age_band: 'Age group', spend: 'Media cost without agency fees', impressions: 'Times shown', clicks: 'Link clicks', video_starts: 'Video ads started', video_completions: 'Video ads played to the end', platform_conversions: 'Conversions the platform claims; not the official count', load_no: '1 for the first load, 2 for a repeat' } },
      fact_media_plan: { desc: 'Agreed media budget.', grain: 'month, campaign and paid channel', columns: { plan_id: 'Plan row number', month: 'Month', campaign_id: 'Campaign', client_id: 'Client', client_type: 'Client type', objective: 'Campaign goal', region: 'Target region', channel: 'Paid channel', planned_spend: 'Agreed budget' } },
      fact_media_invoice: { desc: 'What the ad platforms billed.', grain: 'month, client and paid channel', columns: { invoice_id: 'Invoice number', month: 'Month', client_id: 'Client', client_type: 'Client type', channel: 'Paid channel', invoiced_amount: 'Amount billed' } },
      fact_web_daily: { desc: 'Website visits, like an export from GA4 (Google Analytics 4).', grain: 'day, client website, traffic channel and campaign', columns: { web_row_id: 'Row number', date: 'Day', month: 'Month', client_id: 'Client', client_type: 'Client type', channel: 'Where the visit came from', campaign_id: 'Campaign, for paid visits only', objective: 'Campaign goal, for paid visits only', region: 'Target region, for paid visits only', sessions: 'Visits', engaged_sessions: 'Visits with meaningful activity', conversions: 'GA4 conversions (the official count)', conversion_value: 'Dollar value; commercial clients only' } },
      fact_social_post: { desc: 'Unpaid posts and YouTube videos.', grain: 'post', columns: { post_id: 'Post number', publish_date: 'Day published', month: 'Month published', client_id: 'Client', client_type: 'Client type', platform: 'Social platform', format: 'Image, Video, Link or Text', topic: 'What the post is about', impressions: 'Times shown', reactions: 'Likes and similar', comments: 'Comments', shares: 'Shares', saves: 'Saves' } },
      fact_lead: { desc: 'Sales leads for commercial clients. No names or contact details.', grain: 'lead', columns: { lead_id: 'Lead number', created_date: 'Day the lead arrived', month: 'Month', client_id: 'Client', client_type: 'Client type', campaign_id: 'Campaign', channel: 'Paid channel', company_size: 'Small, Medium or Large', form_type: 'Form the person filled in', pages_viewed: 'Pages seen before the form', returning_visitor: 'Yes or No', sales_calls: 'Calls made after the lead arrived: do not use in a model', qualified: 'Yes, No or Pending (first 60 days)' } },
    },

    // The Power BI model built in stage 6. The formulas are a design until they are tested there.
    semantic: {
      tool: 'Power BI semantic model', language: 'DAX',
      desc: 'The design for your stage 6 build. Repeated ad rows are removed in SQL before the data reaches Power BI. These formulas were run in Power BI on 2026-12-24 and match the answer key. In the Power BI file, every measure that uses a table without ages also goes blank when you filter by age band.',
      tables: [
        { name: 'fact_ad_daily', role: 'fact', grain: 'day, campaign, paid channel and age band', key: 'ad_row_id', desc: 'What the ads cost and what people did with them.' },
        { name: 'fact_web_daily', role: 'fact', grain: 'day, website, channel and campaign', key: 'web_row_id', desc: 'Website visits and official conversions. Has no age band.' },
        { name: 'fact_media_plan', role: 'fact', grain: 'month, campaign and paid channel', key: 'plan_id', desc: 'The agreed budget. Joined to the calendar on the first day of the month.' },
        { name: 'fact_media_invoice', role: 'fact', grain: 'month, client and paid channel', key: 'invoice_id', desc: 'What was billed. Used to check spend.' },
        { name: 'fact_social_post', role: 'fact', grain: 'post', key: 'post_id', desc: 'Unpaid posts and YouTube videos.' },
        { name: 'fact_lead', role: 'fact', grain: 'lead', key: 'lead_id', desc: 'Sales leads for commercial clients.' },
        { name: 'dim_client', role: 'dimension', grain: 'client', key: 'client_id', desc: 'The 14 clients.' },
        { name: 'dim_date', role: 'dimension', grain: 'day', key: 'date', desc: 'The calendar, with the federal fiscal year.' },
        { name: 'dim_campaign', role: 'dimension', grain: 'campaign', key: 'campaign_id', desc: 'Campaign goal, dates, region and budget.' },
        { name: 'dim_channel', role: 'dimension', grain: 'channel', key: 'channel', desc: 'One channel list shared by ads and website visits.' },
      ],
      relationships: [
        ...['fact_ad_daily', 'fact_web_daily', 'fact_media_plan', 'fact_media_invoice', 'fact_social_post', 'fact_lead'].map((from) => ({ from, fromCol: 'client_id', to: 'dim_client', toCol: 'client_id', card: 'many-to-one', active: true, note: 'Facts join to the client directly. Do not also join dim_campaign to dim_client: two paths would confuse the model.' })),
        ...[['fact_ad_daily', 'date'], ['fact_web_daily', 'date'], ['fact_media_plan', 'month_start'], ['fact_media_invoice', 'month_start'], ['fact_social_post', 'publish_date'], ['fact_lead', 'created_date']].map(([from, fromCol]) => ({ from, fromCol, to: 'dim_date', toCol: 'date', card: 'many-to-one', active: true, note: fromCol === 'month_start' ? 'month_start is the first day of the month, added in SQL' : 'Day of the event' })),
        ...['fact_ad_daily', 'fact_web_daily', 'fact_media_plan', 'fact_lead'].map((from) => ({ from, fromCol: 'campaign_id', to: 'dim_campaign', toCol: 'campaign_id', card: 'many-to-one', active: true, note: from === 'fact_web_daily' ? 'Blank for visits that were not paid for' : 'Campaign details' })),
        ...['fact_ad_daily', 'fact_web_daily', 'fact_media_plan', 'fact_media_invoice', 'fact_lead'].map((from) => ({ from, fromCol: 'channel', to: 'dim_channel', toCol: 'channel', card: 'many-to-one', active: true, note: 'One filter works on ads and website visits together' })),
      ],
      measures: [
        { metric: 'media_spend', folder: 'Media', expression: 'SUM ( fact_ad_daily[spend] )' },
        { metric: 'planned_spend', folder: 'Media', expression: 'SUM ( fact_media_plan[planned_spend] )' },
        { metric: 'budget_pacing', folder: 'Media', expression: 'DIVIDE ( [Media spend], [Planned spend] )' },
        { metric: 'impressions', folder: 'Media', name: 'Ad impressions', expression: 'SUM ( fact_ad_daily[impressions] )' },
        { metric: 'clicks', folder: 'Media', name: 'Ad clicks', expression: 'SUM ( fact_ad_daily[clicks] )' },
        { metric: 'cpm', folder: 'Media', expression: 'DIVIDE ( [Media spend] * 1000, [Ad impressions] )' },
        { metric: 'ctr', folder: 'Media', expression: 'DIVIDE ( [Ad clicks], [Ad impressions] )' },
        { metric: 'cpc', folder: 'Media', expression: 'DIVIDE ( [Media spend], [Ad clicks] )' },
        { metric: 'video_completion_rate', folder: 'Media', expression: 'DIVIDE ( SUM ( fact_ad_daily[video_completions] ), SUM ( fact_ad_daily[video_starts] ) )' },
        { metric: 'conversions', folder: 'Results', name: 'Paid conversions', expression: 'CALCULATE (\n  SUM ( fact_web_daily[conversions] ),\n  NOT ISBLANK ( fact_web_daily[campaign_id] )\n)' },
        { metric: 'conversion_rate', folder: 'Results', expression: 'DIVIDE (\n  [Paid conversions],\n  CALCULATE ( SUM ( fact_web_daily[sessions] ), NOT ISBLANK ( fact_web_daily[campaign_id] ) )\n)' },
        { metric: 'cost_per_conversion', folder: 'Results', expression: 'CALCULATE (\n  DIVIDE ( [Media spend], [Paid conversions] ),\n  KEEPFILTERS ( dim_campaign[objective] = "Conversion" )\n)' },
        { metric: 'roas', folder: 'Results', expression: 'CALCULATE (\n  DIVIDE ( SUM ( fact_web_daily[conversion_value] ), [Media spend] ),\n  KEEPFILTERS ( dim_campaign[objective] = "Conversion" ),\n  KEEPFILTERS ( dim_client[client_type] = "Commercial" )\n)' },
        { metric: 'commercial_spend', folder: 'Commercial', name: 'Commercial conversion spend', expression: 'CALCULATE (\n  [Media spend],\n  KEEPFILTERS ( dim_campaign[objective] = "Conversion" ),\n  KEEPFILTERS ( dim_client[client_type] = "Commercial" )\n)' },
        { metric: 'conversion_value', folder: 'Commercial', name: 'Paid conversion value', expression: 'CALCULATE (\n  SUM ( fact_web_daily[conversion_value] ),\n  KEEPFILTERS ( dim_campaign[objective] = "Conversion" ),\n  KEEPFILTERS ( dim_client[client_type] = "Commercial" )\n)' },
        { metric: 'sales_leads', folder: 'Commercial', expression: 'COUNTROWS ( fact_lead )' },
        { metric: 'qualified_share', folder: 'Commercial', expression: 'DIVIDE (\n  CALCULATE ( COUNTROWS ( fact_lead ), KEEPFILTERS ( fact_lead[qualified] = "Yes" ) ),\n  CALCULATE ( COUNTROWS ( fact_lead ), KEEPFILTERS ( fact_lead[qualified] <> "Pending" ) )\n)' },
        { metric: 'cost_per_qualified_lead', folder: 'Commercial', expression: 'CALCULATE (\n  DIVIDE (\n    CALCULATE ( [Media spend], KEEPFILTERS ( dim_client[client_type] = "Commercial" ) ),\n    CALCULATE ( COUNTROWS ( fact_lead ), KEEPFILTERS ( fact_lead[qualified] = "Yes" ) )\n  ),\n  KEEPFILTERS ( dim_campaign[objective] = "Conversion" ),\n  KEEPFILTERS ( dim_date[date] <= DATE ( 2026, 7, 31 ) )\n)' },
        { metric: 'web_sessions', folder: 'Website', expression: 'SUM ( fact_web_daily[sessions] )' },
        { metric: 'web_engagement_rate', folder: 'Website', expression: 'DIVIDE ( SUM ( fact_web_daily[engaged_sessions] ), [Website sessions] )' },
        { metric: 'social_engagements', folder: 'Social', expression: 'SUMX (\n  fact_social_post,\n  fact_social_post[reactions] + fact_social_post[comments]\n    + fact_social_post[shares] + fact_social_post[saves]\n)' },
        { metric: 'social_impressions', folder: 'Social', expression: 'SUM ( fact_social_post[impressions] )' },
        { metric: 'social_engagement_rate', folder: 'Social', expression: 'DIVIDE ( [Social engagements], [Organic impressions] )' },
        { metric: 'platform_conversions', folder: 'Checking', expression: 'SUM ( fact_ad_daily[platform_conversions] )' },
        { metric: 'overall_cost_per_conversion', folder: 'Checking', expression: 'DIVIDE ( [Media spend], [Paid conversions] )' },
      ],
    },

    tour: {
      title: 'Larkfield preview tour',
      intro: 'You are the new Data Analyst at Larkfield Communications Group, an invented marketing agency. This preview shows the reports you will build and the problems you will meet, on made-up data. Client media spend over the last 12 months: {{metric:media_spend}}.',
      steps: [
        { page: 'overview', sel: '.big-status', title: 'Start here each morning', body: 'Is the data loaded, and are any data quality warnings open? Check this before you trust any number.' },
        { page: 'overview', sel: '.grid.g4', title: 'Four headline numbers', body: 'Spend, pacing, conversions and cost per conversion, compared with the 12 months before. Click a card for its definition.' },
        { page: 'overview', sel: '.card', text: 'Needs attention', title: 'What needs a person', body: 'Each item has an owner. Four data problems were planted on purpose, so you can practise finding them.' },
        { page: 'campaigns', sel: '.filters', title: 'The campaign dashboard', body: 'In the real job you build this in Power BI. Change the filters, or click a bar to filter the page.' },
        { page: 'campaigns', q: { channel: 'Paid social' }, sel: '.card', text: 'Cost per conversion by month', title: 'Find the story', body: 'The page now shows paid social only. Cost per conversion climbs through the summer. Remove the filter and choose Paid search to compare.' },
        { page: 'campaigns', sel: '.card', text: 'Campaigns well off budget', title: 'Totals hide problems', body: 'Total pacing is {{metric:budget_pacing}}, which looks fine. These campaigns were far over or under.' },
        { page: 'audience', sel: '.card', text: 'Click-through rate by age and channel', title: 'Who responds, and where', body: 'Younger adults click more on paid social. Older adults click more on display. One overall figure would hide this.' },
        { page: 'web', sel: '.card', text: 'Website sessions by channel', title: 'Where visits come from', body: 'Paid ads are only part of the traffic. This page shows all nine channels.' },
        { page: 'web', sel: '.card', text: 'What happened in June 2026', title: 'A tracking problem', body: 'Missing link tags sent paid visits to "Unassigned". The campaign lost credit for its results.' },
        { page: 'social', sel: '.card', text: 'Social engagement rate by topic', title: 'Unpaid content', body: 'Which topics and formats do people react to? This is advice the creative team can use straight away.' },
        { page: 'client', sel: '.card', text: 'Every client this month', title: 'The monthly client report', body: 'One row per client for the latest month. Choose one client in the filter to see what goes in its report.' },
        { page: 'roi', sel: '.grid.g5', title: 'Return on investment', body: 'For the four commercial clients only. Each media dollar brought about {{metric:roas}} dollars of value. That is not profit.' },
        { page: 'leadmodel', sel: '.card', text: 'Read before trusting this model', title: 'A model with a trap', body: 'It predicts which sales leads will qualify. Read how one tempting column makes it look far better than it really is.' },
        { page: 'findings', sel: '.card', title: 'From numbers to advice', body: 'The part clients pay for: what we found, how sure we are, and what to do next.' },
        { page: 'quality', q: { d: 'rule:DQ-01' }, sel: '.drawer', title: 'Look at the failing rows', body: 'Part of one ad file was loaded twice. Added up without cleaning, August paid social spend would be too high.' },
        { page: 'semantic', sel: '.lineage-wrap', title: 'The model you will build', body: 'The tables and joins for Power BI. The Measures tab lists every formula.' },
        { page: 'metrics', sel: '.card', title: 'One definition per number', body: 'Definition, formula, date basis and trap for each of the 15 metrics.' },
        { page: 'verify', sel: '.card', text: 'Answer key', title: 'Your answer key', body: 'Your real build must reproduce these figures. That is how you prove it is right.' },
        { page: 'business', sel: '.card', title: 'Now read', body: 'The Learn pages explain the agency, your role and why numbers disagree. Then try the glossary and the quiz.' },
      ],
    },

    pages: [
      { id: 'overview', group: 'Dashboards', icon: '◎', title: 'Overview', type: 'overview', intro: 'All clients, last 12 months: what was spent, what it achieved, and what needs attention.', kpis: ['media_spend', 'budget_pacing', 'conversions', 'cost_per_conversion'], charts: [
        { kind: 'trend', title: 'Media spend and plan', metrics: ['media_spend', 'planned_spend'] },
        { kind: 'trend', title: 'Conversions by month', metrics: ['conversions'] },
        { kind: 'bars', metric: 'media_spend', by: 'client_type', title: 'Media spend by client type' }] },
      { id: 'campaigns', group: 'Dashboards', icon: '▤', title: 'Campaign performance', type: 'dashboard', look: 'Power BI', intro: 'For the Monday pacing review and budget decisions. Click a bar to filter.', filters: ['client_type', 'channel', 'objective', 'region'], kpis: ['media_spend', 'budget_pacing', 'ctr', 'cpc', 'cost_per_conversion'], charts: [
        { kind: 'trend', title: 'Cost per conversion by month', sub: 'Campaigns with a conversion goal. Choose one channel to see its own trend', metrics: ['cost_per_conversion'], wide: true },
        { kind: 'table', by: 'channel', title: 'Channel comparison', metrics: ['media_spend', 'impressions', 'cpm', 'ctr', 'cpc', 'conversions', 'conversion_rate', 'cost_per_conversion'], wide: true },
        { kind: 'bars', metric: 'cost_per_conversion', by: 'channel', title: 'Cost per conversion by channel' },
        { kind: 'bars', metric: 'media_spend', by: 'channel', title: 'Media spend by channel' },
        { kind: 'note', title: 'Campaigns well off budget', get html() { return `<p>Below 90% or above 110% of the approved budget. Covers whole campaigns, so the filters above do not change this list.</p>${tbl(['Campaign', 'Budget', 'Spent', 'Pacing'], offPace().map((x) => [x.c.campaign_name, E.fmt.money(x.c.budget), E.fmt.money(x.spend), E.fmt.pct(x.pace)]))}`; } },
        { kind: 'note', title: 'How to read this page', html: '<ul><li><b>Display and online video look expensive per conversion.</b> They are mostly bought so that people see the message, not for actions. Judge them on cost per 1,000 impressions and video completion rate ({{metric:video_completion_rate}}).</li><li><b>Click-through rate falls when the mix changes.</b> Compare inside one channel.</li><li><b>Choosing Awareness makes cost per conversion blank.</b> That is correct: those campaigns have no conversion goal.</li></ul>' }] },
      { id: 'audience', group: 'Dashboards', icon: '◉', title: 'Audience and region', type: 'dashboard', look: 'Power BI', intro: 'Who sees the ads, who clicks, and where. For targeting decisions.', filters: ['client_type', 'channel', 'age_band', 'region'], kpis: ['media_spend', 'impressions', 'ctr', 'cpc', 'video_completion_rate'], charts: [
        { kind: 'table', by: 'age_band', title: 'Age bands compared', metrics: ['media_spend', 'impressions', 'cpm', 'ctr', 'cpc', 'video_completion_rate'], wide: true },
        { kind: 'table', by: 'region', title: 'Regions compared', metrics: ['media_spend', 'ctr', 'cpc', 'conversions', 'conversion_rate', 'cost_per_conversion'], wide: true },
        { kind: 'note', title: 'Click-through rate by age and channel', get html() { const ms = E.periodMonths('L12'); return `<p>Last 12 months, all clients. The filters above do not change this table.</p>${tbl(['Age band', ...PAID], ['18-34', '35-54', '55+'].map((a) => [a, ...PAID.map((channel) => num(E.fmt.pct(E.metric('ctr', { months: ms, channel, age_band: a }), 2)))]))}<p><b>What to do:</b> choose the channel to suit the age group. Do not pick one "best" age band for everything.</p>`; } },
        { kind: 'note', title: 'What this page cannot tell you', html: '<ul><li><b>Which age group converts best.</b> Official conversions have no age band. If you choose an age, the conversion columns go blank on purpose.</li><li><b>Whether a region is better.</b> Each campaign targets one region. A difference may come from the campaign, not the place.</li><li><b>How many people were reached.</b> Impressions count showings, not people.</li></ul><p>To learn which age group converts, run a test: separate ads and tagged links for each age group.</p>' }] },
      { id: 'web', group: 'Dashboards', icon: '⌂', title: 'Website', type: 'dashboard', look: 'Power BI', intro: 'What visitors do on client websites. Source: GA4 (Google Analytics 4), simulated.', filters: ['client_type', 'channel'], kpis: ['web_sessions', 'web_engagement_rate', 'conversions', 'conversion_rate'], charts: [
        { kind: 'trend', title: 'Website sessions by month', metrics: ['web_sessions'], wide: true },
        { kind: 'bars', metric: 'web_sessions', by: 'channel', title: 'Website sessions by channel' },
        { kind: 'bars', metric: 'web_engagement_rate', by: 'channel', title: 'Website engagement rate by channel' },
        { kind: 'note', title: 'What happened in June 2026', get html() { const bad = E.load().tables.fact_web_daily.filter((r) => r.channel === 'Unassigned' && r.sessions > 500); return `<p>For ${num(bad.length)} days, one campaign's paid social links had no tags. GA4 could not tell where those visitors came from.</p><ul><li>${num(E.fmt.num(E.sum(bad, 'sessions')))} visits and ${num(E.fmt.num(E.sum(bad, 'conversions')))} conversions landed in "Unassigned".</li><li>The spend stayed with the campaign, so its cost per conversion looks worse than it was.</li></ul><p><b>What to do:</b> tell the media team, test links before each launch, and add a note to the June report.</p>`; } },
        { kind: 'note', title: 'Two rates that are easy to mix up', html: '<p>Conversions on this page count <b>paid</b> campaigns only, so choosing an unpaid channel shows none. Those visitors do convert, but the media budget did not bring them.</p><p>Conversion rate divides by paid visits, not by all {{metric:web_sessions}} sessions.</p>' }] },
      { id: 'social', group: 'Dashboards', icon: '◈', title: 'Social and YouTube', type: 'dashboard', look: 'Power BI', intro: 'Unpaid posts and videos: what people react to.', filters: ['client_type', 'platform', 'format', 'topic'], kpis: ['social_posts', 'social_impressions', 'social_engagements', 'social_engagement_rate'], charts: [
        { kind: 'trend', title: 'Social engagement rate by month', sub: 'Posts from the last week are still collecting activity', metrics: ['social_engagement_rate'], wide: true },
        { kind: 'bars', metric: 'social_engagement_rate', by: 'topic', title: 'Social engagement rate by topic' },
        { kind: 'bars', metric: 'social_engagement_rate', by: 'format', title: 'Social engagement rate by format' },
        { kind: 'bars', metric: 'social_engagement_rate', by: 'platform', title: 'Social engagement rate by platform' },
        { kind: 'note', title: 'Before you compare platforms', html: '<p>Each platform counts "impressions" and "views" by its own rules. Compare topics and formats <b>inside</b> one platform first. Also, this rate divides by times shown. Many tools divide by followers, which gives a different number.</p>' }] },
      { id: 'client', group: 'Dashboards', icon: '☰', title: 'Monthly client report', type: 'dashboard', look: 'Power BI', period: 'M', intro: 'The numbers behind each monthly deliverable. Choose one client for its own report.', filters: ['client_type', 'client_id'], kpis: ['media_spend', 'budget_pacing', 'conversions', 'cost_per_conversion', 'web_sessions'], charts: [
        { kind: 'table', by: 'client_id', title: 'Every client this month', metrics: ['media_spend', 'planned_spend', 'budget_pacing', 'conversions', 'cost_per_conversion', 'roas', 'web_sessions', 'web_engagement_rate'], wide: true },
        { kind: 'note', title: 'Who is who', get html() { return tbl(['Client', 'Name', 'Type', 'Fiscal year ends'], E.load().tables.dim_client.map((c) => [c.client_id, c.client_name, c.client_type, c.fiscal_year_end])); } },
        { kind: 'note', title: 'Write the report in this order', html: '<ol><li><b>Answer:</b> did we meet the goal?</li><li><b>Evidence:</b> two or three numbers, each with its period and comparison</li><li><b>Reason:</b> why it happened, and how sure you are</li><li><b>Advice:</b> what to do, who does it and by when</li></ol><p>A dash means the number does not apply. Return on ad spend is blank for government and non-profit clients, because their conversions have no dollar value. Cost per conversion is blank when a client ran no conversion campaign that month.</p>' }] },
      { id: 'roi', group: 'Dashboards', icon: '$', title: 'Return on investment', type: 'dashboard', look: 'Power BI', intro: 'Commercial clients only: what their media money brought back.', filters: ['client_id', 'channel'], kpis: ['commercial_spend', 'conversion_value', 'roas', 'qualified_share', 'cost_per_qualified_lead'], charts: [
        { kind: 'trend', title: 'Conversion value and spend by month', sub: 'December 2025 is zero because no commercial client ran a conversion campaign that month', metrics: ['conversion_value', 'commercial_spend'], wide: true },
        { kind: 'table', by: 'client_id', title: 'Commercial clients compared', metrics: ['commercial_spend', 'conversion_value', 'roas', 'sales_leads', 'qualified_share', 'cost_per_qualified_lead'], wide: true },
        { kind: 'bars', metric: 'roas', by: 'channel', title: 'Return on ad spend by channel' },
        { kind: 'bars', metric: 'qualified_share', by: 'form_type', title: 'Qualified share of leads by form type' },
        { kind: 'note', title: 'Who is who', get html() { return tbl(['Client', 'Name'], E.load().tables.dim_client.filter(commercial).map((c) => [c.client_id, c.client_name])); } },
        { kind: 'note', title: 'Before you say "return on investment"', html: '<ul><li><b>It is not profit.</b> Product costs, agency fees and staff time are left out.</li><li><b>The value is an estimate.</b> Most conversions here are leads, not sales. Ask each client how it set the value.</li><li><b>Recent leads are unfinished.</b> Cost per qualified lead stops at July 2026. Choose "Latest month" and it goes blank.</li><li><b>Government and non-profit clients need another measure.</b> Use cost per conversion against the target in the contract.</li></ul>' }] },
      { id: 'leadmodel', group: 'Dashboards', icon: '◔', title: 'Lead score model', type: 'model', model: 'lead_score', intro: 'Which sales leads should be called first? You build this in a Python notebook in stage 6.' },
      { id: 'findings', group: 'Dashboards', icon: '✦', title: 'Findings and advice', type: 'learn', intro: 'Four findings from this data, written the way you would present them to a client or an account director.', sections: ['find_social', 'find_pacing', 'find_content', 'find_leads', 'find_limits'] },
      { id: 'quality', group: 'Data', icon: '✓', title: 'Data quality', type: 'quality', intro: 'Checks to run before any report goes out. Four of these warnings were planted for you to find.' },
      { id: 'semantic', group: 'Data', icon: '⧉', title: 'Semantic model', type: 'semantic', intro: 'The Power BI model behind the dashboards: tables, joins and every measure with its formula.' },
      { id: 'explorer', group: 'Data', icon: '⊞', title: 'Data explorer', type: 'explorer', intro: 'The tables your real build loads, with a column dictionary. Use it for quick questions.' },
      { id: 'metrics', group: 'Data', icon: '∑', title: 'Metric dictionary', type: 'metrics', metrics: MAIN, intro: 'The 15 main metrics: definition, formula, basis and trap. Click one for its history.' },
      { id: 'verify', group: 'Data', icon: '⚑', title: 'Verification', type: 'checks', intro: 'Checks on the practice data, and the answer key your real build must match.' },
      { id: 'business', group: 'Learn', icon: '◧', title: 'How Larkfield makes money', type: 'learn', sections: ['money', 'success', 'calendar', 'stakeholders'] },
      { id: 'role', group: 'Learn', icon: '◨', title: 'Your role', type: 'learn', sections: ['day', 'month', 'first90'] },
      { id: 'confused', group: 'Learn', icon: '?', title: 'When numbers disagree', type: 'learn', sections: ['method', 'ga4', 'spend', 'cpa'] },
      { id: 'glossary', group: 'Learn', icon: 'Aa', title: 'Glossary', type: 'glossary' },
      { id: 'quiz', group: 'Learn', icon: '✎', title: 'Quiz', type: 'quiz', intro: 'Check that you can explain the numbers, not just find them.' },
    ],
  };
})();
