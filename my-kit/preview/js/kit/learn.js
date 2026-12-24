/* Learning content: Larkfield Communications Group (invented), Data Analyst - Marketing and Communications.
 * Figures are live: {{metric:<id>:<period>:<column>=<value>}}, or KIT.fig() where a specific month is needed. Never type a result by hand. */
(function () {
  const K = globalThis.KIT, E = globalThis.ENGINE;
  const { fig, tbl, num, offPace, failed } = K;
  const L12 = () => E.periodMonths('L12');
  const cpa = (month, channel) => E.metric('cost_per_conversion', { months: [month], channel });
  const SOCIAL = { channel: 'Paid social' }, SEARCH = { channel: 'Paid search' };

  K.learn = {
    sections: {
      find_social: { title: '1. Paid social is getting more expensive. Test moving some budget to paid search.', get html() {
        const ms = E.months('2026-03', 7);
        return `<p><b>Answer:</b> each conversion from paid social cost ${fig('cost_per_conversion', '2026-09', SOCIAL)} in September 2026, up from ${fig('cost_per_conversion', '2026-03', SOCIAL)} in March. Paid search barely moved: ${fig('cost_per_conversion', '2026-09', SEARCH)} in September.</p>
        ${tbl(['Cost per conversion', 'Paid social', 'Paid search'], ms.map((m) => [E.monthLong(m), fig('cost_per_conversion', m, SOCIAL), fig('cost_per_conversion', m, SEARCH)]))}
        <p><b>Is it the season?</b> No. In September 2025 the same figure was ${fig('cost_per_conversion', '2025-09', SOCIAL)}.</p>
        <p><b>Reason:</b> people still click about as often (click-through rate was ${fig('ctr', '2026-03', SOCIAL)} in March and ${fig('ctr', '2026-09', SOCIAL)} in September), but fewer visits turn into conversions. Paid social's conversion rate was ${fig('conversion_rate', '2026-03', SOCIAL)} in March and ${fig('conversion_rate', '2026-09', SOCIAL)} in September. The data shows <b>that</b> this happened, not <b>why</b>. Tired ads, a changed audience or a weaker landing page are all possible. June also looks a little worse than it was, because of missing link tags.</p>
        <p><b>Advice:</b> the media director moves part of October's paid social budget to paid search for four weeks, and the creative team refreshes the social ads. As a rough guide, $10,000 bought about ${num(E.fmt.num(10000 / cpa('2026-09', 'Paid social')))} conversions on paid social in September and about ${num(E.fmt.num(10000 / cpa('2026-09', 'Paid search')))} on paid search.</p>
        <p><b>Be careful:</b> do not move everything. Only so many people search for a topic, so extra search money usually brings smaller returns. That is why this is a test.</p>`; } },
      find_pacing: { title: '2. Total pacing looks healthy, but some campaigns missed badly. Review pacing by campaign every week.', get html() {
        const o = offPace(), over = o.filter((x) => x.pace > 1.1), under = o.filter((x) => x.pace < 0.9);
        return `<p><b>Answer:</b> spend was {{metric:budget_pacing}} of plan over the last 12 months. Across the full 24 months, ${num(over.length)} campaigns still went more than 10% over budget and ${num(under.length)} finished more than 10% under.</p>
        <p><b>Evidence:</b> the largest overspend was ${over[0].c.campaign_name}, at ${num(E.fmt.pct(over[0].pace))} of budget. The largest underspend was ${under[under.length - 1].c.campaign_name}, at ${num(E.fmt.pct(under[under.length - 1].pace))}.</p>
        <p><b>Reason:</b> overspending and underspending cancel out in the total.</p>
        <p><b>Advice:</b> list every campaign outside 90% to 110% in the Monday review. The media team agrees a fix the same day. Also ask why ads ran after one campaign's end date (${num(failed('DQ-03'))} rows).</p>`; } },
      find_content: { title: '3. Stories and video get the most reactions. Make more of them.', html: `
        <p><b>Answer:</b> over the last 12 months, posts that tell a story had an engagement rate of {{metric:social_engagement_rate:L12:topic=Story}}. Promotional posts had {{metric:social_engagement_rate:L12:topic=Promotion}}.</p>
        <p><b>Evidence:</b> video reached {{metric:social_engagement_rate:L12:format=Video}}, compared with {{metric:social_engagement_rate:L12:format=Link}} for link posts. The average for all posts was {{metric:social_engagement_rate}}.</p>
        <p><b>Reason:</b> we see a pattern, not proof. Stories may also be posted on better days or by clients with keener audiences. Every YouTube post is a video, which lifts the video figure, so compare formats inside one platform.</p>
        <p><b>Advice:</b> the social media manager swaps some promotional posts for short story videos next month, then compares results on the same platforms.</p>` },
      find_leads: { title: '4. Some leads are far more likely to qualify. Call those first.', get html() {
        const M = E.load().ops.models.lead_score, s = [...M.scores].sort((a, b) => b.p - a.p), top = s.slice(0, Math.floor(s.length / 5)), rate = (x) => x.filter((r) => r.y).length / x.length;
        return `<p><b>Answer:</b> over the last 12 months, ${fig('qualified_share', L12(), { form_type: 'Demo request' })} of demo requests qualified, compared with ${fig('qualified_share', L12(), { form_type: 'Download' })} of downloads.</p>
        <p><b>Evidence:</b> a simple model scored later leads that it had never seen. In the top fifth by score, ${num(E.fmt.pct(rate(top)))} qualified. Across all tested leads it was ${num(E.fmt.pct(rate(s)))}.</p>
        <p><b>Reason:</b> asking for a demo, seeing more pages and coming back are signs of interest. The model shows a link, not a cause.</p>
        <p><b>Advice:</b> commercial clients' sales teams call the top fifth first for one month. Compare the results with the month before. Keep answering the other leads.</p>`; } },
      find_limits: { title: 'What this data cannot tell you', html: `
        <ul><li><b>Conversions by age.</b> Ad data has age bands; official website conversions do not. You can compare clicks by age, not conversions.</li>
        <li><b>How many different people were reached.</b> Impressions count showings, not people.</li>
        <li><b>What would have happened without the ads.</b> That needs a test, for example running ads in some areas and not in others.</li></ul>
        <p>Say these limits out loud. It builds more trust than a number you cannot defend.</p>` },

      money: { title: 'Where the money comes from', html: `
        <p>Larkfield is an invented agency with 14 clients: government bodies, non-profits and companies. It earns fees for its staff's time and for managing media.</p>
        <p>It also spends its clients' money on ads: {{metric:media_spend}} over the last 12 months. <b>That is not Larkfield's income.</b> Most of it passes through to the ad platforms.</p>
        <h4>Who that media money belongs to</h4>
        <ul><li>Government: {{metric:media_spend:L12:client_type=Government}}</li><li>Commercial: {{metric:media_spend:L12:client_type=Commercial}}</li><li>Non-profit: {{metric:media_spend:L12:client_type=Non-profit}}</li></ul>
        <p>If a campaign overspends, Larkfield may have to pay the difference. That is why pacing is checked so often.</p>` },
      success: { title: 'What success means for each client', html: `
        <ul><li><b>Government:</b> residents know about a service and use it. Look at website visits, sign-ups and cost per action.</li>
        <li><b>Non-profit:</b> people join, give, volunteer or learn. Look at sign-ups and engagement.</li>
        <li><b>Commercial:</b> leads and sales. Return on ad spend was {{metric:roas}} over the last 12 months, which means about that many dollars of value for each dollar of media. It is not profit.</li></ul>
        <p>Do not use return on ad spend for government or non-profit clients. Their actions have no dollar value.</p>` },
      calendar: { title: 'The calendar', html: `
        <ul><li><b>30 September:</b> the federal fiscal year ends. Work often rises before it.</li><li><b>30 June:</b> many state and local fiscal years end.</li><li><b>October to December:</b> ads usually cost more, because retailers buy heavily.</li><li><b>Every month:</b> client reports are due.</li></ul>
        <p>Compare a month with the same month last year. Campaigns start and stop, so the month before is often a poor comparison.</p>` },
      stakeholders: { title: 'Who asks for what', html: `
        <ul><li><b>Client programme manager:</b> did it work, and what should we change?</li><li><b>Account director:</b> what do I tell the client? No surprises in meetings.</li><li><b>Media director:</b> where should the next dollar go?</li><li><b>Creative and social team:</b> which message worked?</li><li><b>Finance:</b> does spend match the invoices?</li><li><b>Director of analytics (your manager):</b> is it right, and can we explain it?</li></ul>` },
      day: { title: 'A normal day', html: `
        <ol><li>Did every data source arrive?</li><li>Which campaigns are ahead of or behind budget?</li><li>Did anything drop to zero? That is often broken tracking, not a real change.</li></ol>
        <p>When someone asks for "a quick number", ask three things first: what decision is it for, which dates, and which definition?</p>` },
      month: { title: 'Month end in 10 working days', html: `
        <ol><li><b>Days 1 to 3:</b> wait for late data, load it and run the checks.</li><li><b>Day 4:</b> match spend to the platforms and the invoices.</li><li><b>Day 5:</b> compare GA4 and platform conversions, then freeze the numbers.</li><li><b>Days 6 and 7:</b> write the report.</li><li><b>Day 8:</b> another analyst checks it.</li><li><b>Day 9:</b> the account director reads it.</li><li><b>Day 10:</b> it goes to the client.</li></ol>` },
      first90: { title: 'Your first 90 days', html: `
        <ul><li><b>By day 30, learn:</b> read three recent reports for each client and rebuild one from the raw data.</li><li><b>By day 60, own something:</b> run the full monthly report for one or two clients.</li><li><b>By day 90, improve something:</b> automate one manual step, and follow up one budget recommendation.</li></ul>` },

      method: { title: 'Check four things, in this order', html: `
        <ol><li><b>Source:</b> do both numbers come from the same system?</li><li><b>Dates:</b> same period, and same kind of date?</li><li><b>Filters:</b> same clients, channels and campaigns?</li><li><b>Definition:</b> same formula?</li></ol><p>Often both numbers are right and answer different questions.</p>` },
      ga4: { title: 'GA4 says one thing, the ad platforms say another', get html() {
        const f = { months: L12() }, gap = E.metric('platform_conversions', f) / E.metric('conversions', f) - 1;
        return `<p>Over the last 12 months, GA4 counted {{metric:conversions}} conversions from paid campaigns. The platforms together claimed {{metric:platform_conversions}}, which is ${num(E.fmt.pct(gap, 0))} more.</p>
        <p>Neither is broken. Each platform gives itself credit by its own rules, so two platforms can claim the same sign-up. Some also count people who saw an ad and never clicked.</p>
        <p><b>Which to use:</b> GA4 for client reports and for comparing channels. Platform numbers for tuning ads inside that platform.</p>`; } },
      spend: { title: 'August spend is higher in one file than in the report', get html() {
        return `<p>Paid social spend for August 2026 is ${fig('media_spend', '2026-08', SOCIAL)} in the report. Adding up the raw file gives ${fig('spend_with_repeats', '2026-08', SOCIAL)}.</p>
        <p>Part of the file was loaded twice: ${num(failed('DQ-01'))} rows appear again with the same row number. Keep one of each before adding up.</p>
        <p>Invoices can differ too. ${num(failed('DQ-04'))} invoices are well above ad spend, which often means an agency fee was mixed in. Ask finance to split it.</p>`; } },
      cpa: { title: 'Someone divides spend by conversions and gets a different cost', html: `
        <p>All spend divided by all conversions gives {{metric:overall_cost_per_conversion}}. The report shows {{metric:cost_per_conversion}}.</p>
        <p>The report uses only campaigns with a conversion goal. The other version also includes awareness campaigns, which were never meant to bring conversions. Use the report's version for budget decisions, and explain the difference when asked.</p>` },
    },

    glossary: [
      { term: 'Ad platform', def: 'A company or tool that sells ad space, such as a search engine or social network.', area: 'Media' },
      { term: 'Attribution', def: 'The rule that decides which ad gets credit for a conversion.', area: 'Measurement' },
      { term: 'AUC', def: 'A score for a yes/no model. 0.5 is guessing and 1.0 is perfect.', area: 'Modeling' },
      { term: 'Awareness campaign', def: 'A campaign that aims for people to see and remember a message, not to act at once.', area: 'Media' },
      { term: 'Budget pacing', def: 'Spend so far compared with planned spend so far.', area: 'Media' },
      { term: 'Click-through rate (CTR)', def: 'The share of ad showings that led to a click.', area: 'Media' },
      { term: 'Conversion', def: 'An action the client wants, such as a sign-up, download or request for a call.', area: 'Measurement' },
      { term: 'Cost per click (CPC)', def: 'Media spend divided by clicks.', area: 'Media' },
      { term: 'Cost per conversion', def: 'Media spend divided by conversions, for campaigns with a conversion goal.', area: 'Measurement' },
      { term: 'CPM', def: 'Cost per 1,000 impressions. The M is from "mille", Latin for thousand.', area: 'Media' },
      { term: 'Creative', def: 'The ad itself: the image, video or words.', area: 'Media' },
      { term: 'CRM', def: 'Customer relationship management system: where contacts and sales leads are kept.', area: 'Tools' },
      { term: 'DAX', def: 'The formula language used for measures in Power BI.', area: 'Tools' },
      { term: 'Data leak', def: 'Using information in a model that is only known after the event you want to predict.', area: 'Modeling' },
      { term: 'Deliverable', def: 'Something the contract says you must hand over, such as a monthly report.', area: 'Clients' },
      { term: 'Dimension table', def: 'A table that describes things, such as clients or campaigns.', area: 'Data' },
      { term: 'Display ad', def: 'An image ad shown on websites and apps.', area: 'Media' },
      { term: 'DuckDB', def: 'A free database kept in one file on your computer.', area: 'Tools' },
      { term: 'Engaged session', def: 'A website visit where the person did something meaningful, by GA4 rules.', area: 'Website' },
      { term: 'Fact table', def: 'A table of events with numbers to add up, such as daily ad spend.', area: 'Data' },
      { term: 'Federal fiscal year', def: 'The US government budget year: 1 October to 30 September.', area: 'Clients' },
      { term: 'Flight', def: "The dates when a campaign's ads run.", area: 'Media' },
      { term: 'GA4', def: 'Google Analytics 4, a tool that measures website visits.', area: 'Tools' },
      { term: 'Grain', def: 'What one row of a table stands for. Know it before you add anything up.', area: 'Data' },
      { term: 'Impression', def: 'One showing of an ad or post. One person can account for many.', area: 'Media' },
      { term: 'Key event', def: 'The name GA4 uses for an important action on a site.', area: 'Website' },
      { term: 'Landing page', def: 'The web page a person reaches after clicking an ad.', area: 'Website' },
      { term: 'Lead', def: 'A person or company that has shown interest in buying.', area: 'Clients' },
      { term: 'Lift', def: 'The extra result caused by a campaign, beyond what would have happened anyway.', area: 'Measurement' },
      { term: 'Organic', def: 'Not paid for, such as a normal social post or an unpaid search result.', area: 'Media' },
      { term: 'Precision and recall', def: 'Precision: of the cases flagged, how many were right. Recall: of the real cases, how many were found.', area: 'Modeling' },
      { term: 'Reach', def: 'The number of different people who saw something.', area: 'Media' },
      { term: 'Retainer', def: 'A regular set fee a client pays for ongoing work.', area: 'Clients' },
      { term: 'Return on ad spend (ROAS)', def: 'Dollars of conversion value for each dollar of media. Not profit.', area: 'Measurement' },
      { term: 'Section 508', def: 'A US law that requires federal digital content to work for people with disabilities.', area: 'Clients' },
      { term: 'Semantic model', def: 'The tables, joins and measures behind a Power BI report.', area: 'Data' },
      { term: 'Session', def: 'One visit to a website. One person can make several.', area: 'Website' },
      { term: 'Tie-out', def: 'Checking that two sources give the same total.', area: 'Data' },
      { term: 'UTM tag', def: 'A label added to a link so GA4 knows which campaign sent the visitor.', area: 'Website' },
      { term: 'Working media', def: 'Money that buys ad space, without fees or production costs.', area: 'Media' },
    ],

    quiz: [
      { q: 'A client asks why the ad platforms report more conversions than your report. What do you say?', options: ['The report is wrong and will be corrected', 'Each platform credits itself by its own rules, so their totals can count the same action twice', 'GA4 is always slower to update', 'The platforms include unpaid visits'], answer: 1, why: 'GA4 counted {{metric:conversions}} and the platforms claimed {{metric:platform_conversions}} over the last 12 months. The report uses GA4, one set of rules for every channel.' },
      { q: 'Total budget pacing is close to 100%. What should you check next?', options: ['Nothing, the budget is on track', 'Whether the total includes agency fees', 'Pacing for each campaign, because over and under can cancel out', 'Website engagement rate'], answer: 2, why: 'The total was {{metric:budget_pacing}}, yet several campaigns were more than 10% over or under.' },
      { q: 'One campaign\'s paid social conversions drop suddenly in June, while clicks stay the same. What is the best first step?', options: ['Check whether the link tags are still on the ads', 'Pause the campaign', 'Report that the campaign has stopped working', 'Increase its budget'], answer: 0, why: 'Clicks were normal, so people still arrived. Missing tags sent those visits to "Unassigned". See the Website page.' },
      { q: 'Which measure should you leave out of a government client\'s report?', options: ['Website sessions', 'Cost per conversion', 'Budget pacing', 'Return on ad spend'], answer: 3, why: 'Government conversions have no dollar value, so the measure does not apply. It should be blank, not zero.' },
      { q: 'You need the click-through rate for four campaigns together. How do you get it?', options: ['Average the four rates', 'Add the clicks, add the impressions, then divide', 'Use the highest rate', 'Add the four rates'], answer: 1, why: 'Averaging gives a tiny campaign the same weight as a huge one. Always divide the totals.' },
      { q: 'Display ads have a much higher cost per conversion than search. What do you recommend?', options: ['Stop all display ads', 'Move all search money to display', 'Hide display from the report', 'First check whether display was bought for awareness, then judge it on fitting measures'], answer: 3, why: 'Awareness campaigns are bought to be seen. Cost per 1,000 impressions fits them better.' },
      { q: 'The client asks which age group converts best. What do you say?', options: ['We can compare clicks by age, but official conversions are not recorded by age', 'The group with the most clicks', 'The group with the most spend', 'Use the platform conversions and call them official'], answer: 0, why: 'Website data has no age band here. Say what the data can and cannot show, then suggest how to find out.' },
      { q: 'Your August paid social total is higher than the report. Which cause fits this data?', options: ['The report leaves out weekends', 'The agency fee was added to ad spend', 'Some rows were loaded twice', 'August has 31 days'], answer: 2, why: 'Part of the August file was loaded twice. Keep one row for each row number.' },
      { q: 'Adding "sales calls" makes the lead model almost perfect. What should you do?', options: ['Use it, because accuracy is what matters', 'Leave it out, because the calls happen after the lead arrives', 'Use it only for large companies', 'Collect more data first'], answer: 1, why: 'It is a data leak. When a new lead arrives, nobody has called yet, so the model could not use that column.' },
      { q: 'Cost per qualified lead is blank for September 2026. Why?', options: ['The clients spent nothing', 'The dashboard is broken', 'Most of those leads are still waiting for an answer from sales', 'September has too few days'], answer: 2, why: 'Sales has up to 60 days to accept or reject a lead. Showing a cost now would make September look far too expensive.' },
    ],
  };
})();
