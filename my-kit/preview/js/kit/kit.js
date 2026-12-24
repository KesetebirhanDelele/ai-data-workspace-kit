/* Larkfield Communications Group (invented): Data Analyst - Marketing and Communications kit.
 * Metric definitions follow my-kit/03-metric-dictionary.md; data follows my-kit/04-practice-data.md. */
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

  globalThis.KIT = {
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
      channel: { label: 'Channel', values: [...PAID, 'Organic search', 'Organic social', 'Email', 'Direct', 'Unassigned'] },
      objective: { label: 'Campaign goal', values: ['Conversion', 'Awareness'] },
      region: { label: 'Region', values: ['Mid-Atlantic', 'Northeast', 'South', 'Midwest', 'West'] },
      age_band: { label: 'Age band', values: ['18-34', '35-54', '55+'] },
      platform: { label: 'Social platform', values: ['Facebook', 'Instagram', 'LinkedIn', 'X', 'YouTube'] },
      format: { label: 'Post format', values: ['Image', 'Video', 'Link', 'Text'] },
      topic: { label: 'Post topic', values: ['Education', 'Event', 'Story', 'Promotion'] },
      client_id: { label: 'Client' },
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
      { id: 'C06', name: 'Ids are unique in every other table', run: (D) => { const keys = { dim_client: 'client_id', dim_campaign: 'campaign_id', dim_date: 'date', fact_media_plan: 'plan_id', fact_media_invoice: 'invoice_id', fact_web_daily: 'web_row_id', fact_social_post: 'post_id', fact_lead: 'lead_id' }; const bad = Object.entries(keys).filter(([t, k]) => new Set(D.tables[t].map((r) => r[k])).size !== D.tables[t].length).map(([t]) => t); return { pass: !bad.length, detail: bad.join(', ') || '8 tables' }; } },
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
      fact_ad_daily: { desc: 'Ad platform exports. Contains some rows loaded twice.', grain: 'day, campaign, paid channel and age band', columns: { ad_row_id: 'Row number from the platform', date: 'Day the ad ran', month: 'Month', campaign_id: 'Campaign', client_id: 'Client', client_type: 'Client type', objective: 'Campaign goal', region: 'Target region', channel: 'Paid channel', age_band: 'Age group', spend: 'Media cost without agency fees', impressions: 'Times shown', clicks: 'Link clicks', video_starts: 'Video ads started', video_completions: 'Video ads played to the end', platform_conversions: 'Conversions the platform claims; not the official count', load_no: '1 for the first load, 2 for a repeat' } },
      fact_media_plan: { desc: 'Agreed media budget.', grain: 'month, campaign and paid channel', columns: { plan_id: 'Plan row number', month: 'Month', campaign_id: 'Campaign', client_id: 'Client', client_type: 'Client type', objective: 'Campaign goal', region: 'Target region', channel: 'Paid channel', planned_spend: 'Agreed budget' } },
      fact_media_invoice: { desc: 'What the ad platforms billed.', grain: 'month, client and paid channel', columns: { invoice_id: 'Invoice number', month: 'Month', client_id: 'Client', client_type: 'Client type', channel: 'Paid channel', invoiced_amount: 'Amount billed' } },
      fact_web_daily: { desc: 'Website visits, like an export from GA4 (Google Analytics 4).', grain: 'day, client website, traffic channel and campaign', columns: { web_row_id: 'Row number', date: 'Day', month: 'Month', client_id: 'Client', client_type: 'Client type', channel: 'Where the visit came from', campaign_id: 'Campaign, for paid visits only', objective: 'Campaign goal, for paid visits only', region: 'Target region, for paid visits only', sessions: 'Visits', engaged_sessions: 'Visits with meaningful activity', conversions: 'GA4 conversions (the official count)', conversion_value: 'Dollar value; commercial clients only' } },
      fact_social_post: { desc: 'Unpaid posts and YouTube videos.', grain: 'post', columns: { post_id: 'Post number', publish_date: 'Day published', month: 'Month published', client_id: 'Client', client_type: 'Client type', platform: 'Social platform', format: 'Image, Video, Link or Text', topic: 'What the post is about', impressions: 'Times shown', reactions: 'Likes and similar', comments: 'Comments', shares: 'Shares', saves: 'Saves' } },
      fact_lead: { desc: 'Sales leads for commercial clients. No names or contact details.', grain: 'lead', columns: { lead_id: 'Lead number', created_date: 'Day the lead arrived', month: 'Month', client_id: 'Client', client_type: 'Client type', campaign_id: 'Campaign', channel: 'Paid channel', company_size: 'Small, Medium or Large', form_type: 'Form the person filled in', pages_viewed: 'Pages seen before the form', returning_visitor: 'Yes or No', sales_calls: 'Calls made after the lead arrived: do not use in a model', qualified: 'Yes, No or Pending (first 60 days)' } },
    },

    // Temporary pages so the data can be inspected. Stage 5 replaces this list.
    pages: [
      { id: 'metrics', group: 'Reference', icon: '▤', title: 'Metric dictionary', type: 'metrics', intro: 'What each number means.' },
      { id: 'explorer', group: 'Reference', icon: '▦', title: 'Data explorer', type: 'explorer', intro: 'Look at the rows.' },
      { id: 'checks', group: 'Reference', icon: '✓', title: 'Verification', type: 'checks', intro: 'Checks and answer key.' },
    ],
  };
})();
