/* Larkfield Communications Group (invented marketing agency): practice data generator.
 * The single source of numbers for the preview, the CSV export and the reference build.
 * Specification: examples/marketing-analyst-pilot/04-practice-data.md. Same seed, same output. Never use Math.random() or today's date. */
(function () {
  const E = globalThis.ENGINE, K = globalThis.KIT;

  K.build = function () {
    const r = E.rng(K.meta.seed);
    const ASOF = K.meta.asOf;
    const months = E.months('2024-10', 24);
    const round2 = (x) => Math.round(x * 100) / 100;
    const whole = (x) => Math.floor(x + r()); // keeps the average right for small expected counts
    const noise = (sd) => Math.exp(r.normal() * sd - (sd * sd) / 2); // average 1
    const pad = (n, w) => String(n).padStart(w, '0');
    const cal = (ym) => Number(ym.slice(5));
    const fy = (ym) => (cal(ym) >= 10 ? Number(ym.slice(0, 4)) + 1 : Number(ym.slice(0, 4)));

    // ---------- assumptions from the specification ----------
    const PAID = ['Paid search', 'Paid social', 'Display', 'Online video'];
    const AGES = ['18-34', '35-54', '55+'];
    const SPEND_TARGET = { 2025: 11.1e6, 2026: 12e6 };                       // planned media by federal fiscal year
    const TYPE_SHARE = { Government: 0.5, Commercial: 0.3, 'Non-profit': 0.2 };
    const MIX = {                                                            // channel shares by campaign goal
      Conversion: { 'Paid search': 0.38, 'Paid social': 0.33, Display: 0.13, 'Online video': 0.18 },
      Awareness: { 'Paid search': 0.12, 'Paid social': 0.23, Display: 0.25, 'Online video': 0.4 },
    };
    const CH = { // cpm, click-through rate, share of clicks that become sessions, conversion rate, engaged share, platform claim vs GA4
      'Paid search': { cpm: 181, ctr: 0.06, land: 0.85, cr: 0.06, eng: 0.68, claim: 1.1, age: [0.95, 1.05, 1] },
      'Paid social': { cpm: 10.5, ctr: 0.011, land: 0.72, cr: 0.0165, eng: 0.5, claim: 1.5, age: [1.12, 1, 0.86] },
      Display: { cpm: 4.3, ctr: 0.0035, land: 0.6, cr: 0.005, eng: 0.38, claim: 2.2, age: [0.85, 1, 1.15] },
      'Online video': { cpm: 15.3, ctr: 0.004, land: 0.7, cr: 0.006, eng: 0.45, claim: 1.9, age: [1.05, 1, 0.95] },
    };
    const PRICE = { 10: 1.15, 11: 1.22, 12: 1.25 };                          // ads cost more from October to December
    // The story to find: paid social converts less each month from April 2026 (conversion campaigns only)
    const SOCIAL_DECLINE = { '2026-04': 0.93, '2026-05': 0.86, '2026-06': 0.8, '2026-07': 0.68, '2026-08': 0.61, '2026-09': 0.54 };

    // ---------- dim_client ----------
    const CL = [
      ['Statewide Health Outreach Program', 'Government', 'Health', 'September', 1.3], ['Regional Clean Water Office', 'Government', 'Environment', 'September', 0.9],
      ['Safe Roads Bureau', 'Government', 'Transportation', 'September', 1.1], ['City Transit Rider Program', 'Government', 'Transportation', 'June', 0.8],
      ['County Family Services', 'Government', 'Community', 'June', 0.8], ['Digital Access Initiative', 'Government', 'Technology', 'September', 1.1],
      ['Healthy Hearts Alliance', 'Non-profit', 'Health', 'December', 1.2], ['River Keepers Fund', 'Non-profit', 'Environment', 'June', 0.8],
      ['Bright Start Learning Network', 'Non-profit', 'Community', 'June', 1], ['Neighbors Volunteer Corps', 'Non-profit', 'Community', 'December', 1],
      ['Clearpath Scheduling Software', 'Commercial', 'Technology', 'December', 1.2], ['Medistream Clinic Systems', 'Commercial', 'Health', 'December', 1],
      ['Greenline Fleet Services', 'Commercial', 'Transportation', 'December', 0.9], ['Solterra Energy Advisors', 'Commercial', 'Environment', 'December', 0.9],
    ];
    const clients = CL.map(([client_name, client_type, service_area, fiscal_year_end], i) => ({ client_id: `CL${pad(i + 1, 2)}`, client_name, client_type, service_area, fiscal_year_end }));

    // ---------- dim_date ----------
    const dates = [];
    for (const m of months) for (let d = 1; d <= E.daysIn(m); d++) dates.push({ date: E.day(m, d), month: m, quarter: `${m.slice(0, 4)}-Q${Math.ceil(cal(m) / 3)}`, federal_fiscal_year: `FY${fy(m)}` });

    // ---------- dim_channel: one list shared by ads, plan, invoices and website visits ----------
    const channels = [...PAID.map((channel) => ({ channel, channel_type: 'Paid' })), ...['Organic search', 'Organic social', 'Email', 'Direct', 'Unassigned'].map((channel) => ({ channel, channel_type: channel === 'Unassigned' ? 'Unknown' : 'Not paid' }))];

    // ---------- dim_campaign: 72 campaigns ----------
    const THEME = {
      Health: ['Screening Drive', 'Know Your Numbers', 'Vaccine Reminder', 'Healthy Habits', 'Care Close to Home', 'Ask Your Doctor'],
      Environment: ['Clean Water Pledge', 'Save Energy at Home', 'Protect the River', 'Recycle Right', 'Plant for Tomorrow', 'Cut Your Bill'],
      Transportation: ['Slow Down', 'Ride With Us', 'Eyes on the Road', 'New Routes', 'Fleet Check', 'Share the Road'],
      Technology: ['Get Connected', 'Skills Online', 'Internet for All', 'Safe Online', 'Help Desk Near You', 'Digital Basics'],
      Community: ['Join In', 'Read Together', 'Help Is Here', 'Give an Hour', 'Back to School', 'Family Support'],
    };
    const THEME_COMMERCIAL = {
      Technology: ['Book a Demo', 'Save an Hour a Day', 'Free Trial', 'Easy Scheduling', 'Switch Today'],
      Health: ['Smoother Clinics', 'See It in Action', 'Less Paperwork', 'Ready for Growth', 'Talk to an Expert'],
      Transportation: ['Fleet Check', 'Keep Moving', 'Get a Quote', 'Fewer Breakdowns', 'Plan Ahead'],
      Environment: ['Cut Your Bill', 'Free Energy Review', 'Solar Made Simple', 'Get a Quote', 'Lower Costs'],
    };
    const REGIONS = [['Mid-Atlantic', 0.36], ['Northeast', 0.17], ['South', 0.2], ['Midwest', 0.15], ['West', 0.12]];
    const SEASON_NAME = (m) => (m === 12 || m <= 2 ? 'Winter' : m <= 5 ? 'Spring' : m <= 8 ? 'Summer' : 'Fall');
    const camps = [];
    clients.forEach((c, ci) => {
      const n = ci === 0 || ci === 5 ? 6 : 5;
      for (let k = 0; k < n; k++) {
        const slot = 24 / n;
        const startIdx = Math.min(21, Math.max(0, Math.round(k * slot + (k === 0 ? 0 : r.int(-1, 1)))));
        const fyEnd = c.client_type === 'Government' && k === n - 1; // the last government campaign runs to the federal fiscal year end
        const drawn = r.weighted([[3, 0.14], [4, 0.2], [5, 0.26], [6, 0.22], [7, 0.1], [9, 0.08]]);
        const dur = fyEnd ? 24 - startIdx : Math.min(24 - startIdx, drawn);
        const sm = months[startIdx], em = months[startIdx + dur - 1];
        const start_date = E.day(sm, r.int(1, 14));
        const end_date = E.day(em, fyEnd || r.chance(0.55) ? E.daysIn(em) : r.int(16, 26));
        const objective = (k + ci) % 5 < 3 ? 'Conversion' : 'Awareness';
        const channels = PAID.filter((ch) => ch === 'Paid social' || (ch === 'Paid search' ? r.chance(objective === 'Conversion' ? 0.95 : 0.7) : ch === 'Display' ? r.chance(0.85) : r.chance(objective === 'Awareness' ? 0.95 : 0.75)));
        camps.push({
          client: c, objective, channels, start_date, end_date, region: r.weighted(REGIONS), size: CL[ci][4] * noise(0.35), quality: noise(0.1), price: noise(0.05), clickq: noise(0.07),
          name: `${c.client_id} ${(c.client_type === 'Commercial' ? THEME_COMMERCIAL : THEME)[c.service_area][k]} ${SEASON_NAME(cal(sm))} ${sm.slice(0, 4)}`, ageShare: [0.34 * noise(0.2), 0.38 * noise(0.15), 0.28 * noise(0.2)],
          video: channels.includes('Online video') ? r.pick([15, 30]) : '',
        });
      }
    });
    camps.sort((a, b) => (a.start_date < b.start_date ? -1 : a.start_date > b.start_date ? 1 : a.client.client_id < b.client.client_id ? -1 : 1));
    camps.forEach((c, i) => { c.id = `CP${pad(i + 1, 3)}`; const t = c.ageShare.reduce((a, b) => a + b, 0); c.ageShare = c.ageShare.map((x) => x / t); });

    // Pacing: most campaigns finish near plan; eight finish well under or over
    camps.forEach((c) => { c.pace = Math.min(1.05, Math.max(0.94, 0.99 + r.normal() * 0.025)); });
    [[5, 0.82], [13, 1.15], [22, 0.86], [31, 0.79], [40, 1.17], [49, 0.84], [58, 1.14], [66, 0.85]].forEach(([i, p]) => { camps[i].pace = p; });

    // ---------- fact_media_plan ----------
    const raw = [];
    for (const c of camps) {
      const tot = c.channels.reduce((s, ch) => s + MIX[c.objective][ch], 0);
      for (const m of E.months(c.start_date.slice(0, 7), E.monthsBetween(c.start_date.slice(0, 7), c.end_date.slice(0, 7)) + 1)) {
        const first = m === c.start_date.slice(0, 7) ? Number(c.start_date.slice(8)) : 1;
        const last = m === c.end_date.slice(0, 7) ? Number(c.end_date.slice(8)) : E.daysIn(m);
        let season = 1;
        if (c.client.client_type === 'Government' && (cal(m) === 8 || cal(m) === 9)) season *= 1.5;
        if (c.client.service_area === 'Health' && cal(m) >= 9 && cal(m) <= 11) season *= 1.2;
        for (const ch of c.channels) raw.push({ c, m, ch, first, last, w: c.size * (last - first + 1) * season * (MIX[c.objective][ch] / tot) });
      }
    }
    const grp = {};
    const gkey = (p) => `${p.c.client.client_type}|${fy(p.m)}`;
    for (const p of raw) grp[gkey(p)] = (grp[gkey(p)] || 0) + p.w;
    const plan = raw.map((p, i) => {
      p.planned = round2((p.w / grp[gkey(p)]) * SPEND_TARGET[fy(p.m)] * TYPE_SHARE[p.c.client.client_type]);
      p.c.budget = round2((p.c.budget || 0) + p.planned);
      return { plan_id: `PL${pad(i + 1, 4)}`, month: p.m, campaign_id: p.c.id, client_id: p.c.client.client_id, client_type: p.c.client.client_type, objective: p.c.objective, region: p.c.region, channel: p.ch, planned_spend: p.planned };
    });
    const campaigns = camps.map((c) => ({ campaign_id: c.id, campaign_name: c.name, client_id: c.client.client_id, client_type: c.client.client_type, objective: c.objective, region: c.region, start_date: c.start_date, end_date: c.end_date, budget: c.budget, video_length_sec: c.video }));

    // ---------- fact_ad_daily and the paid part of fact_web_daily ----------
    const VALUE = { CL11: 330, CL12: 390, CL13: 300, CL14: 360 }; // average dollar value per conversion, commercial clients
    const ads = [], web = [];
    function adDay(c, ch, date, daySpend) {
      const m = date.slice(0, 7), P = CH[ch], commercial = c.client.client_type === 'Commercial';
      const decline = ch === 'Paid social' && c.objective === 'Conversion' ? SOCIAL_DECLINE[m] || 1 : 1;
      const cr = P.cr * c.quality * (c.objective === 'Conversion' ? 1 : 0.3) * decline;
      let clicksDay = 0;
      AGES.forEach((age_band, ai) => {
        const spend = round2(daySpend * c.ageShare[ai] * noise(0.06));
        const cpm = P.cpm * (PRICE[cal(m)] || 1) * c.price * noise(0.06);
        const impressions = Math.max(1, Math.round((spend / cpm) * 1000));
        const clicks = Math.min(impressions, whole(impressions * P.ctr * P.age[ai] * c.clickq * noise(0.08)));
        const isVideo = ch === 'Online video';
        const starts = isVideo ? Math.round(impressions * (0.88 + r() * 0.06)) : 0;
        const done = isVideo ? Math.round(starts * (c.video === 15 ? 0.58 : 0.41) * (0.95 + r() * 0.1)) : 0;
        clicksDay += clicks;
        ads.push({ ad_row_id: '', date, month: m, campaign_id: c.id, client_id: c.client.client_id, client_type: c.client.client_type, objective: c.objective, region: c.region, channel: ch, age_band, spend, impressions, clicks, video_starts: starts, video_completions: done, platform_conversions: whole(clicks * P.land * cr * P.claim), load_no: 1 });
      });
      const sessions = Math.min(clicksDay, Math.round(clicksDay * P.land * (0.96 + r() * 0.08)));
      const conversions = Math.min(sessions, whole(sessions * cr * noise(0.08)));
      web.push({ web_row_id: '', date, month: m, client_id: c.client.client_id, client_type: c.client.client_type, channel: ch, campaign_id: c.id, objective: c.objective, region: c.region, sessions, engaged_sessions: Math.min(sessions, Math.round(sessions * P.eng * (0.95 + r() * 0.1))), conversions, conversion_value: commercial ? round2(conversions * VALUE[c.client.client_id] * noise(0.12)) : 0 });
    }
    for (const p of raw) {
      const w = [];
      for (let d = p.first; d <= p.last; d++) w.push(0.85 + r() * 0.3);
      const t = w.reduce((a, b) => a + b, 0);
      w.forEach((x, i) => adDay(p.c, p.ch, E.day(p.m, p.first + i), (p.planned * p.c.pace * x) / t));
    }

    // Planted issue: ads kept running 4 days after a campaign ended (4 days x 3 age bands = 12 rows)
    const late = camps.find((c) => c.end_date >= '2026-03-01' && c.end_date <= '2026-08-31' && Number(c.end_date.slice(8)) <= 26 && c.pace > 0.9 && c.pace < 1.06);
    const lateAvg = plan.filter((p) => p.campaign_id === late.id && p.channel === 'Paid social').reduce((s, p) => s + p.planned_spend, 0) / dates.filter((d) => d.date >= late.start_date && d.date <= late.end_date).length;
    for (let i = 1; i <= 4; i++) adDay(late, 'Paid social', E.addDays(late.end_date, i), lateAvg);

    // ---------- fact_web_daily: visits that were not paid for ----------
    const FREE = { 'Organic search': [0.48, 0.66, 0.012], Direct: [0.25, 0.58, 0.01], 'Organic social': [0.15, 0.52, 0.007], Email: [0.12, 0.7, 0.02] };
    clients.forEach((c, ci) => {
      const base = 1120 * (0.75 + 0.5 * r()) * (CL[ci][4] / 1);
      const addFree = (date, m, channel, mean, eng, cr) => {
        const sessions = Math.round(mean * noise(0.12));
        const conversions = whole(sessions * cr);
        web.push({ web_row_id: '', date, month: m, client_id: c.client_id, client_type: c.client_type, channel, campaign_id: '', objective: '', region: '', sessions, engaged_sessions: Math.min(sessions, Math.round(sessions * eng * (0.95 + r() * 0.1))), conversions, conversion_value: c.client_type === 'Commercial' ? round2(conversions * VALUE[c.client_id] * noise(0.12)) : 0 });
      };
      dates.forEach((d, di) => {
        const growth = 1 + 0.06 * (di / 365);
        for (const [ch, [share, eng, cr]] of Object.entries(FREE)) addFree(d.date, d.month, ch, base * share * growth, eng, cr);
        if (r.chance(0.3)) addFree(d.date, d.month, 'Unassigned', 60 + r() * 120, 0.45, 0.004);
      });
    });

    // Planted issue: link tags missing on one campaign's paid social ads for 21 days in June 2026
    const FIRST = '2026-06-05', LAST = '2026-06-25';
    const broken = camps.map((c) => ({ c, rows: web.filter((w) => w.campaign_id === c.id && w.channel === 'Paid social' && w.date >= FIRST && w.date <= LAST) }))
      .filter((x) => x.c.objective === 'Conversion' && x.rows.length === 21 && x.rows.every((w) => w.sessions > 520))
      .sort((a, b) => a.rows.reduce((s, w) => s + w.sessions, 0) - b.rows.reduce((s, w) => s + w.sessions, 0))[0];
    if (!broken) throw new Error('No campaign fits the missing link tag issue; adjust the generator');
    const brokenDates = new Set(broken.rows.map((w) => w.date));
    const webRows = web.filter((w) => !(w.channel === 'Unassigned' && w.client_id === broken.c.client.client_id && brokenDates.has(w.date)));
    for (const w of broken.rows) { w.channel = 'Unassigned'; w.campaign_id = ''; w.objective = ''; w.region = ''; }

    const order = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    ads.sort(order); ads.forEach((a, i) => { a.ad_row_id = `AD${pad(i + 1, 7)}`; });
    webRows.sort(order); webRows.forEach((w, i) => { w.web_row_id = `WB${pad(i + 1, 6)}`; });

    // ---------- fact_media_invoice (from true spend, before the repeated file) ----------
    const inv = new Map();
    for (const a of ads) { const k = `${a.month}|${a.client_id}|${a.channel}`; inv.set(k, (inv.get(k) || 0) + a.spend); }
    const typeOf = new Map(clients.map((c) => [c.client_id, c.client_type]));
    const invoices = [...inv.keys()].sort().map((k, i) => { const [month, client_id, channel] = k.split('|'); return { invoice_id: `INV${pad(i + 1, 4)}`, month, client_id, client_type: typeOf.get(client_id), channel, invoiced_amount: round2(inv.get(k) * (0.997 + r() * 0.006)) }; });
    // Planted issue: the agency fee was added to three invoices
    [['2026-02', 0.12], ['2026-05', 0.1], ['2026-07', 0.15]].forEach(([m, fee]) => { const x = invoices.filter((v) => v.month === m && v.invoiced_amount > 15000); const v = x[Math.floor(x.length / 2)]; v.invoiced_amount = round2(inv.get(`${v.month}|${v.client_id}|${v.channel}`) * (1 + fee)); });

    // Planted issue: part of the August 2026 paid social file was loaded twice
    ads.push(...ads.filter((a) => a.month === '2026-08' && a.channel === 'Paid social').slice(0, 240).map((a) => Object.assign({}, a, { load_no: 2 })));

    // ---------- fact_social_post ----------
    const PLAT = { Facebook: [0.27, 3600, 0.022], Instagram: [0.27, 4200, 0.036], LinkedIn: [0.2, 2600, 0.034], X: [0.18, 2100, 0.014], YouTube: [0.08, 6200, 0.04] };
    const FORMAT = { Image: 1, Video: 1.35, Link: 0.65, Text: 0.75 }, TOPIC = { Education: 1, Event: 0.9, Story: 1.4, Promotion: 0.65 };
    const posts = [];
    for (const c of clients) for (const m of months) {
      const n = r.int(13, 19);
      for (let i = 0; i < n; i++) {
        const platform = r.weighted(Object.entries(PLAT).map(([k, v]) => [k, v[0]]));
        const format = platform === 'YouTube' ? 'Video' : platform === 'Instagram' ? r.weighted([['Image', 0.6], ['Video', 0.4]]) : r.weighted([['Image', 0.4], ['Video', 0.2], ['Link', 0.27], ['Text', 0.13]]);
        const topic = r.weighted([['Education', 0.38], ['Event', 0.2], ['Story', 0.2], ['Promotion', 0.22]]);
        const publish_date = E.day(m, r.int(1, E.daysIn(m)));
        const age = Math.round((Date.parse(ASOF) - Date.parse(publish_date)) / 864e5);
        const seen = age >= 7 ? 1 : (age + 1) / 8; // recent posts are still collecting activity
        const impressions = Math.max(40, Math.round(PLAT[platform][1] * noise(0.7) * seen));
        const eng = impressions * Math.min(0.2, PLAT[platform][2] * FORMAT[format] * TOPIC[topic] * noise(0.3));
        posts.push({ post_id: '', publish_date, month: m, client_id: c.client_id, client_type: c.client_type, platform, format, topic, impressions, reactions: whole(eng * 0.74), comments: whole(eng * 0.08), shares: whole(eng * 0.12), saves: whole(eng * 0.06) });
      }
    }
    posts.sort((a, b) => (a.publish_date < b.publish_date ? -1 : a.publish_date > b.publish_date ? 1 : 0)); posts.forEach((p, i) => { p.post_id = `SP${pad(i + 1, 5)}`; });

    // ---------- fact_lead: commercial clients only, from paid campaigns ----------
    const leads = [];
    const cutoff = E.addDays(ASOF, -60);
    for (const w of webRows) {
      if (w.client_type !== 'Commercial' || !w.campaign_id) continue;
      for (let i = 0; i < w.conversions; i++) {
        if (!r.chance(0.94)) continue; // some conversions never reach the CRM
        const company_size = r.weighted([['Small', 0.55], ['Medium', 0.31], ['Large', 0.14]]);
        const form_type = r.weighted([['Demo request', 0.3], ['Quote request', 0.25], ['Download', 0.45]]);
        const pages_viewed = 1 + Math.min(14, Math.floor(-3.6 * Math.log(1 - r() * 0.999)));
        const returning = r.chance(0.36);
        const z = -2.75 + { 'Demo request': 1.45, 'Quote request': 1.2, Download: 0 }[form_type] + { Small: 0, Medium: 0.55, Large: 0.85 }[company_size] + 0.13 * pages_viewed + (returning ? 0.6 : 0) + { 'Paid search': 0.4, 'Paid social': -0.15, Display: -0.4, 'Online video': -0.2 }[w.channel];
        const yes = r() < 1 / (1 + Math.exp(-z));
        const pending = w.date > cutoff;
        leads.push({ lead_id: `LD${pad(leads.length + 1, 5)}`, created_date: w.date, month: w.month, client_id: w.client_id, client_type: w.client_type, campaign_id: w.campaign_id, channel: w.channel, company_size, form_type, pages_viewed, returning_visitor: returning ? 'Yes' : 'No', sales_calls: pending ? r.int(0, 2) : yes ? r.int(2, 6) : r.int(0, 2), qualified: pending ? 'Pending' : yes ? 'Yes' : 'No' });
      }
    }

    // ---------- lead model: logistic regression trained here on older leads, tested on later ones ----------
    const FEATURES = [
      ['Form type', (l) => [l.form_type === 'Demo request' ? 1 : 0, l.form_type === 'Quote request' ? 1 : 0]],
      ['Company size', (l) => [l.company_size === 'Medium' ? 1 : 0, l.company_size === 'Large' ? 1 : 0]],
      ['Pages viewed', (l) => [l.pages_viewed]],
      ['Returning visitor', (l) => [l.returning_visitor === 'Yes' ? 1 : 0]],
      ['Channel', (l) => [l.channel === 'Paid search' ? 1 : 0, l.channel === 'Paid social' ? 1 : 0, l.channel === 'Display' ? 1 : 0]],
    ];
    const LEAK = ['Sales calls', (l) => [l.sales_calls]];
    const finished = leads.filter((l) => l.qualified !== 'Pending');
    const train = finished.filter((l) => l.created_date < '2026-04-01'), test = finished.filter((l) => l.created_date >= '2026-04-01');
    const yOf = (l) => (l.qualified === 'Yes' ? 1 : 0);
    function solve(A, b) { // Gaussian elimination
      const n = b.length, M = A.map((row, i) => [...row, b[i]]);
      for (let i = 0; i < n; i++) {
        let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
        [M[i], M[p]] = [M[p], M[i]];
        for (let k = i + 1; k < n; k++) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
      }
      const x = Array(n).fill(0);
      for (let i = n - 1; i >= 0; i--) { let v = M[i][n]; for (let j = i + 1; j < n; j++) v -= M[i][j] * x[j]; x[i] = v / M[i][i]; }
      return x;
    }
    function fit(feats) {
      const row = (l) => [1, ...feats.flatMap(([, fn]) => fn(l))];
      const X = train.map(row), n = X[0].length; let w = Array(n).fill(0);
      const score = (x) => 1 / (1 + Math.exp(-x.reduce((s, v, j) => s + v * w[j], 0)));
      for (let it = 0; it < 8; it++) { // Newton's method
        const g = Array(n).fill(0), H = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1e-6 : 0)));
        X.forEach((x, k) => { const p = score(x), e = yOf(train[k]) - p, q = p * (1 - p); for (let i = 0; i < n; i++) { g[i] += e * x[i]; for (let j = 0; j < n; j++) H[i][j] += q * x[i] * x[j]; } });
        const step = solve(H, g); w = w.map((v, i) => v + step[i]);
      }
      return { w, scores: test.map((l) => ({ p: Math.round(score(row(l)) * 1e4) / 1e4, y: yOf(l) })) };
    }
    const aucOf = (scores) => { const s = [...scores].sort((a, b) => a.p - b.p); let rank = 0, sum = 0, pos = 0; for (let i = 0; i < s.length; ) { let j = i, y = 0; while (j < s.length && s[j].p === s[i].p) { y += s[j].y; j++; } sum += y * ((rank + 1 + j) / 2); pos += y; rank = j; i = j; } return (sum - (pos * (pos + 1)) / 2) / (pos * (s.length - pos)); };
    const model = fit(FEATURES), leaky = fit([...FEATURES, LEAK]);
    // Importance: how much each input moves the score across leads (standard deviation of its contribution)
    let at = 1;
    const moves = FEATURES.map(([name, fn]) => { const k = fn(train[0]).length, w = model.w.slice(at, at + k); at += k; const c = train.map((l) => fn(l).reduce((s, v, i) => s + v * w[i], 0)), m = c.reduce((a, b) => a + b, 0) / c.length; return [name, Math.sqrt(c.reduce((s, v) => s + (v - m) ** 2, 0) / c.length)]; });
    const moveSum = moves.reduce((s, [, v]) => s + v, 0);
    const pctYes = (fn) => { const x = finished.filter(fn); return E.fmt.pct(x.filter(yOf).length / x.length, 0); };
    const NOTE = {
      'Form type': `Demo requests qualify ${pctYes((l) => l.form_type === 'Demo request')} of the time, downloads ${pctYes((l) => l.form_type === 'Download')}`,
      'Company size': `Large companies qualify ${pctYes((l) => l.company_size === 'Large')} of the time, small ones ${pctYes((l) => l.company_size === 'Small')}`,
      'Pages viewed': 'More pages seen before the form means more interest',
      'Returning visitor': `Returning visitors qualify ${pctYes((l) => l.returning_visitor === 'Yes')} of the time, new ones ${pctYes((l) => l.returning_visitor === 'No')}`,
      Channel: 'People who searched for the topic qualify more often',
    };
    const models = {
      lead_score: {
        name: 'Lead score', target: 'Share of tested leads that qualified', threshold: 0.4,
        desc: `Scores each new sales lead on how likely sales is to accept it. Trained on ${E.fmt.num(train.length)} leads from before April 2026. Tested on ${E.fmt.num(test.length)} later leads that it had never seen.`,
        features: moves.map(([name, v]) => ({ name, importance: v / moveSum, note: NOTE[name] })).sort((a, b) => b.importance - a.importance),
        scores: model.scores, auc: aucOf(model.scores), leakAuc: aucOf(leaky.scores), nTrain: train.length, nTest: test.length,
        notes: `<ul><li><b>The trap: sales calls.</b> Adding the number of sales calls lifts the AUC from ${aucOf(model.scores).toFixed(3)} to ${aucOf(leaky.scores).toFixed(3)}. It looks wonderful and is useless: sales calls people <b>because</b> they look promising, after the lead arrives. This is called a data leak.</li><li><b>Recent leads are left out.</b> Leads from the last 60 days are still Pending. Treating them as "No" would teach the model something false.</li><li><b>Commercial clients only.</b> Do not use this score for government or non-profit work.</li><li><b>A score is not a verdict.</b> It helps sales decide whom to call first. Every lead still gets an answer.</li></ul>`,
      },
    };

    return {
      tables: { dim_client: clients, dim_campaign: campaigns, dim_date: dates, dim_channel: channels, fact_ad_daily: ads, fact_media_plan: plan, fact_media_invoice: invoices, fact_web_daily: webRows, fact_social_post: posts, fact_lead: leads },
      ops: { models },
    };
  };
})();
