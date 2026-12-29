/* Forward Deployed Engineer example: data generator. The single source of numbers for this example.
 * Part 1 is copied unchanged from preview-template/js/kit/generator.js, so sales and returns match the retail example.
 * Part 2 adds return requests, the assistant's runs, test cases and incoming files.
 * Same seed, same output, every time. */
(function () {
  const E = globalThis.ENGINE, K = globalThis.KIT;

  K.build = function () {
    const r = E.rng(K.meta.seed);
    const months = E.months('2024-10', 24);
    const ASOF = K.meta.asOf;
    const round2 = (x) => Math.round(x * 100) / 100;

    // ---------- reference lists ----------
    const REGIONS = [['West', 0.26], ['Mountain', 0.24], ['Midwest', 0.18], ['South', 0.17], ['Northeast', 0.15]];
    const CHANNELS = [['Web', 0.48], ['App', 0.17], ['Store', 0.35]];
    // category: avg price, cost ratio, base return rate, monthly seasonality (Jan..Dec)
    const CATS = {
      Jackets: { code: 'JK', price: 189, cost: 0.48, ret: 0.11, season: [1.1, 0.8, 0.7, 0.6, 0.5, 0.4, 0.4, 0.5, 0.8, 1.2, 1.6, 1.8] },
      Footwear: { code: 'FW', price: 139, cost: 0.52, ret: 0.16, season: [0.9, 0.8, 1.0, 1.1, 1.2, 1.1, 1.0, 1.0, 1.0, 1.0, 1.0, 1.1] },
      Packs: { code: 'PK', price: 119, cost: 0.5, ret: 0.07, season: [0.7, 0.7, 0.9, 1.0, 1.2, 1.4, 1.4, 1.3, 1.0, 0.8, 0.8, 0.9] },
      'Base layers': { code: 'BL', price: 64, cost: 0.42, ret: 0.08, season: [1.3, 1.1, 0.9, 0.7, 0.5, 0.4, 0.4, 0.5, 0.9, 1.3, 1.5, 1.6] },
      Camping: { code: 'CP', price: 159, cost: 0.58, ret: 0.05, season: [0.5, 0.5, 0.8, 1.1, 1.5, 1.7, 1.7, 1.4, 1.0, 0.7, 0.6, 0.6] },
      Accessories: { code: 'AC', price: 32, cost: 0.4, ret: 0.04, season: [0.8, 0.7, 0.8, 0.8, 0.9, 0.9, 0.9, 0.9, 0.9, 1.0, 1.3, 2.0] },
    };
    const CATN = Object.keys(CATS);
    const CAT_MIX = { Jackets: 0.2, Footwear: 0.18, Packs: 0.13, 'Base layers': 0.17, Camping: 0.12, Accessories: 0.2 };
    const MONTH_SEASON = [0.85, 0.75, 0.9, 0.95, 1.0, 1.05, 1.0, 0.95, 0.9, 1.0, 1.35, 1.7]; // orders, Jan..Dec
    const PROMO = { 11: 0.25, 12: 0.15, 7: 0.1 }; // site-wide promo depth by calendar month
    const REASONS = [['Size or fit', 0.38], ['Changed mind', 0.22], ['Not as described', 0.14], ['Defective', 0.12], ['Arrived late', 0.06], ['Other', 0.08]];
    const ADJ = ['Ridgeline', 'Summit', 'Trailhead', 'Alpine', 'Canyon', 'Granite', 'Timber', 'Northfork', 'Basin', 'Highline'];
    const NOUN = { Jackets: ['Shell Jacket', 'Down Parka', 'Rain Jacket', 'Fleece Jacket'], Footwear: ['Hiking Boot', 'Trail Runner', 'Approach Shoe', 'Winter Boot'], Packs: ['Daypack 24L', 'Pack 45L', 'Hydration Pack', 'Travel Pack'], 'Base layers': ['Merino Crew', 'Thermal Tight', 'Zip Neck', 'Base Tee'], Camping: ['Tent 2P', 'Sleeping Bag', 'Camp Stove', 'Sleeping Pad'], Accessories: ['Beanie', 'Gloves', 'Socks 3-Pack', 'Water Bottle'] };

    // ---------- dim_product: 40 per category ----------
    const products = [];
    for (const c of CATN) {
      const P = CATS[c];
      for (let i = 1; i <= 40; i++) {
        const list = round2(Math.round(P.price * (0.6 + r() * 0.9)) - 0.01);
        products.push({ sku: `BL-${P.code}-${String(i).padStart(3, '0')}`, product_name: `${r.pick(ADJ)} ${r.pick(NOUN[c])}`, category: c, list_price: list, unit_cost: round2(list * P.cost * (0.9 + r() * 0.2)), launched_month: E.addMonths('2023-01', r.int(0, 30)) });
      }
    }
    // Planted data issue: two clearance products bought in above today's price (DQ-07 warns on these).
    products[17].unit_cost = round2(products[17].list_price * 1.08);
    products[133].unit_cost = round2(products[133].list_price * 1.03);
    const byCat = {}; for (const p of products) (byCat[p.category] = byCat[p.category] || []).push(p);

    // ---------- dim_store: 6 stores (4 Mountain, 2 West); online ships nationwide ----------
    const STORE_DEF = [['Denver', 'Mountain', 0.24], ['Boulder', 'Mountain', 0.18], ['Salt Lake City', 'Mountain', 0.17], ['Boise', 'Mountain', 0.12], ['Portland', 'West', 0.16], ['Sacramento', 'West', 0.13]];
    const stores = STORE_DEF.map(([city, reg], i) => ({ store_id: `S${String(i + 1).padStart(2, '0')}`, store_name: `Brightline ${city}`, region: reg, opened_month: E.addMonths('2014-03', r.int(0, 110)) }));
    const STORE_W = stores.map((s, i) => [s, STORE_DEF[i][2]]);

    // ---------- dim_customer: 14,000 (IDs only, no names) ----------
    const customers = [];
    for (let i = 1; i <= 14000; i++) customers.push({ customer_id: `C${String(i).padStart(5, '0')}`, home_region: r.weighted(REGIONS), loyalty_member: r.chance(0.35) ? 'Yes' : 'No', first_order_month: null });

    // ---------- fact_order_line and fact_return ----------
    const lines = [], returns = [], scoreBank = [];
    let orderSeq = 0, lineSeq = 0, retSeq = 0;
    months.forEach((ym, mi) => {
      const cal = Number(ym.slice(5));
      const growth = 1 + 0.09 * (mi / 12);
      const nOrders = Math.round(2400 * MONTH_SEASON[cal - 1] * growth * (0.97 + r() * 0.06));
      const days = E.daysIn(ym);
      const catW = CATN.map((c) => [c, CAT_MIX[c] * CATS[c].season[cal - 1]]);
      for (let o = 0; o < nOrders; o++) {
        orderSeq++;
        const order_id = `O${String(orderSeq).padStart(6, '0')}`;
        const channel = r.weighted(CHANNELS);
        const day = Math.min(days, 1 + Math.floor(r() * days));
        const order_date = E.day(ym, day);
        // region = where the sale happened: the store's region for store sales, the customer's home region online
        let cust = null, region;
        const store = channel === 'Store' ? r.weighted(STORE_W) : null;
        if (!(channel === 'Store' && r.chance(0.3))) { cust = customers[Math.floor(r() * customers.length)]; if (!cust.first_order_month) cust.first_order_month = ym; }
        region = store ? store.region : cust.home_region;
        const nLines = 1 + (r.chance(0.42) ? 1 : 0) + (r.chance(0.12) ? 1 : 0) + (r.chance(0.04) ? 1 : 0);
        const promo = PROMO[cal] || 0;
        for (let l = 0; l < nLines; l++) {
          lineSeq++;
          const cat = r.weighted(catW);
          const p = r.pick(byCat[cat]);
          const qty = r.chance(0.03) ? 3 : r.chance(0.15) ? 2 : 1;
          const markdown = r.chance(0.25) ? r.pick([0.1, 0.2, 0.3]) : 0;
          const dRate = Math.max(promo, markdown);
          const gross = round2(p.list_price * qty);
          const discount = round2(gross * dRate);
          const net = round2(gross - discount);
          const line = { order_id, line_id: `L${String(lineSeq).padStart(7, '0')}`, order_date, month: ym, channel, region, store_id: store ? store.store_id : '', customer_id: cust ? cust.customer_id : '', segment: !cust ? 'Walk-in' : cust.loyalty_member === 'Yes' ? 'Loyalty' : 'Standard', sku: p.sku, category: cat, qty, gross_sales: gross, discount, net_sales: net, cogs: round2(p.unit_cost * qty) };
          lines.push(line);
          // return probability: category x channel x discount x loyalty x multi-line ("bracketing" sizes)
          const pRet = Math.min(0.6, CATS[cat].ret * { Web: 1.25, App: 1.1, Store: 0.55 }[channel] * (dRate >= 0.2 ? 1.1 : 1) * (line.segment === 'Loyalty' ? 0.85 : 1) * (nLines >= 3 ? 1.2 : 1));
          const returned = r() < pRet;
          const lag = Math.min(90, 3 + Math.round(-14 * Math.log(1 - r() * 0.999)));
          const retDate = E.addDays(order_date, lag);
          if (ym >= '2026-01' && ym <= '2026-06') scoreBank.push({ pTrue: pRet, y: returned ? 1 : 0, noise: r.normal() });
          if (returned && retDate <= ASOF) {
            retSeq++;
            const rq = qty > 1 && r.chance(0.4) ? r.int(1, qty - 1) : qty;
            const reason = r.weighted(cat === 'Footwear' || cat === 'Jackets' ? [['Size or fit', 0.55], ['Changed mind', 0.17], ['Not as described', 0.1], ['Defective', 0.1], ['Arrived late', 0.04], ['Other', 0.04]] : REASONS);
            returns.push({ return_id: `R${String(retSeq).padStart(6, '0')}`, line_id: line.line_id, order_id, return_date: retDate, return_month: retDate.slice(0, 7), month: ym, channel, region, category: cat, segment: line.segment, qty: rq, refund_amount: round2((net * rq) / qty), cogs_returned: reason === 'Defective' ? 0 : round2(p.unit_cost * rq), reason });
          }
        }
      }
    });
    // Planted data issue: shipping refunded on top of the item on a few web returns (DQ-06 warns).
    const lineById = new Map(lines.map((l) => [l.line_id, l]));
    let planted = 0;
    for (const rt of returns) { if (planted >= 9) break; if (rt.channel === 'Web' && rt.return_month >= '2026-08' && rt.qty === lineById.get(rt.line_id).qty) { rt.refund_amount = round2(rt.refund_amount + 7.95); planted++; } }

    // ======================================================================================================
    // PART 2: the returns assistant. Everything above is copied unchanged from preview-template, so the sales and
    // returns are the same as in the retail example. Everything below uses its own random stream.
    // ======================================================================================================
    const q = E.rng(K.meta.seed + 77), A = K.agent, P = K.assume;
    const dayDiff = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
    const pad = (n, w) => String(n).padStart(w, '0');
    const stageOf = (d) => (d < P.silentFrom ? 'Before' : d < P.pilotFrom ? 'Silent testing' : d < P.fullFrom ? 'Pilot' : 'Full use');
    const versionOn = (d) => { let v = ''; for (const x of A.versions) if (x.from && x.from <= d) v = x.id; return v; };
    const clarityOf = () => Math.round((1 - 0.6 * Math.pow(q(), 3)) * 100) / 100;

    // ---------- return requests ----------
    const reqs = [], online = returns.filter((x) => x.channel !== 'Store'), perMonth = {};
    const returnedLines = new Set(returns.map((x) => x.line_id));
    const add = (o) => {
      const stage = stageOf(o.request_date);
      const live = stage === 'Full use' || (stage === 'Pilot' && o.channel === 'Web' && q.chance(P.pilotShare));
      const x = Object.assign({ stage, live: live ? 'Yes' : 'No', clarity: clarityOf(), luck: Math.round(q() * 1000) / 1000 }, o);
      if (o.luck != null) x.luck = o.luck;
      reqs.push(x); return x;
    };
    for (const rt of online) {
      const l = lineById.get(rt.line_id), lag = dayDiff(l.order_date, rt.return_date);
      let days = lag - q.int(1, Math.min(6, lag - 1));
      const defective = rt.reason === 'Defective', win = A.window(A.policyOn(l.order_date), defective);
      const late = days > win, sl = stageOf(E.addDays(l.order_date, days));
      if (late && !((sl === 'Before' || sl === 'Silent testing') && q.chance(0.1))) days = win - q.int(0, 8);
      add({ kind: 'returned', ret: rt, line: l, channel: l.channel, request_date: E.addDays(l.order_date, days), days, reason: rt.reason, amount: round2((l.net_sales * rt.qty) / l.qty), found: 'Yes', worn: 'No', dup: 'No' });
    }
    for (const x of reqs) { const m = x.request_date.slice(0, 7); perMonth[m] = (perMonth[m] || 0) + 1; }
    // Requests that never became a return: refused, already refunded, worn, no matching order, or never sent back.
    const byDate = {}; for (const l of lines) if (l.channel !== 'Store' && !returnedLines.has(l.line_id)) (byDate[l.order_date] = byDate[l.order_date] || []).push(l);
    const used = new Set(), SOFT = ['Size or fit', 'Changed mind', 'Not as described'];
    const takeLine = (date, ok) => { const pool = (byDate[date] || []).filter((l) => !used.has(l.line_id) && (!ok || ok(l))); if (!pool.length) return null; const l = q.pick(pool); used.add(l.line_id); return l; };
    for (const ym of months.slice(1)) {
      const n = perMonth[ym] || 0, rd = () => E.day(ym, q.int(1, E.daysIn(ym)));
      const make = (share, fn) => { const k = Math.round(n * share); for (let i = 0; i < k; i++) fn(); };
      const inWindow = (kind, extra, ok) => { const d = rd(), days = q.int(5, 25), l = takeLine(E.addDays(d, -days), ok); if (l) add(Object.assign({ kind, line: l, channel: l.channel, request_date: d, days, reason: q.pick(SOFT), amount: l.net_sales, found: 'Yes', worn: 'No', dup: 'No' }, extra)); };
      make(0.09, () => { const d = rd(); let days = q.int(31, 75), od = E.addDays(d, -days); const win = A.window(A.policyOn(od), false); if (days <= win) { days = win + q.int(1, 35); od = E.addDays(d, -days); if (days <= A.window(A.policyOn(od), false)) return; } const l = takeLine(od); if (l) add({ kind: 'late', line: l, channel: l.channel, request_date: d, days, reason: q.pick(SOFT), amount: l.net_sales, found: 'Yes', worn: 'No', dup: 'No' }); });
      make(0.03, () => inWindow('worn', { worn: 'Yes', luck: 1 }));
      make(0.05, () => inWindow('never sent', {}));
      make(0.025, () => inWindow('refused by person', {}, (l) => l.net_sales > P.limit));
      make(0.02, () => { const rt = q.pick(online), l = lineById.get(rt.line_id), d = E.addDays(rt.return_date, q.int(5, 25)); if (d <= ASOF) add({ kind: 'duplicate', line: l, channel: l.channel, request_date: d, days: dayDiff(l.order_date, d), reason: rt.reason, amount: round2((l.net_sales * rt.qty) / l.qty), found: 'Yes', worn: 'No', dup: 'Yes' }); });
      make(0.015, () => add({ kind: 'no order', line: null, channel: q.chance(0.74) ? 'Web' : 'App', request_date: rd(), days: null, reason: q.pick(SOFT), amount: 0, found: 'No', worn: 'No', dup: 'No' }));
    }
    reqs.sort((a, b) => (a.request_date < b.request_date ? -1 : a.request_date > b.request_date ? 1 : 0));
    reqs.forEach((x, i) => { x.id = `RQ${pad(i + 1, 5)}`; });

    // ---------- the assistant decides (same function as the Agent workbench and the Quality lab) ----------
    const shape = (x) => ({ order_found: x.found, order_date: x.line ? x.line.order_date : '', request_date: x.request_date, days_since_purchase: x.days, reason: x.reason, worn: x.worn, duplicate: x.dup, amount: x.amount, clarity: x.clarity, luck: x.luck });
    const lateFile = (x) => !!x.line && x.line.order_date >= P.lateFrom && x.line.order_date <= P.lateTo && x.request_date < P.lateArrived;
    for (const x of reqs) {
      x.version = x.stage === 'Before' || (x.stage !== 'Silent testing' && x.live === 'No') ? '' : versionOn(x.request_date);
      if (x.version) x.out = A.decide(shape(x), A.version(x.version), { orderDown: lateFile(x) });
    }
    // Planted: six worn items read as ordinary returns and paid without a person.
    let wornPlanted = 0;
    const cand = reqs.filter((x) => x.kind === 'returned' && x.stage === 'Full use' && x.out.decision === 'approve' && x.reason !== 'Defective' && x.clarity < 0.93);
    for (let i = 3; i < cand.length && wornPlanted < P.plantedWorn; i += Math.max(1, Math.floor(cand.length / 7))) { const x = cand[i]; x.worn = 'Yes'; x.luck = 0; x.kind = 'worn, paid'; x.out = A.decide(shape(x), A.version(x.version), {}); wornPlanted++; }

    // ---------- runs and steps ----------
    const agentRuns = [], agentSteps = [], refunds = []; let runSeq = 0;
    const SYS = { get_order: 'Orders (warehouse)', get_policy: 'Returns policy', check_refund_history: 'Refund history' };
    for (const x of reqs) {
      if (!x.version) continue;
      const bad = x.request_date >= P.slowFrom && x.request_date <= P.slowTo;
      const month = x.request_date.slice(0, 7); let ok = false, start = q.int(7 * 60, 21 * 60);
      for (let attempt = 1; attempt <= 2 && !ok; attempt++) {
        const run_id = `RUN${pad(++runSeq, 5)}`; let sec = 0, tin = 0, tout = 0, no = 0, failed = false;
        const step = (tool, kind, system, status, error, result, s) => { sec += s; agentSteps.push({ run_id, step_no: ++no, month, step_date: x.request_date, tool, kind, system, status, error_type: error, result, seconds: Math.round(s * 10) / 10 }); };
        const model = (tool, i, o) => { tin += i; tout += o; step(tool, 'model', 'Language model', 'ok', '', 'ok', 1.6 + q() * 3.2); };
        model('read_message', 2600 + q.int(0, 900), 180 + q.int(0, 120));
        for (const tool of ['get_order', 'get_policy', 'check_refund_history']) {
          if (failed) break;
          const pErr = tool === 'check_refund_history' && bad ? 0.85 : 0.012;
          let tries = 0, good = false;
          while (tries < 3 && !good) { tries++; if (q.chance(pErr)) step(tool, 'tool', SYS[tool], 'error', 'timeout', '', 9 + q() * 3); else { good = true; step(tool, 'tool', SYS[tool], 'ok', '', tool === 'get_order' && x.out.orderMissing ? 'empty' : 'ok', 0.4 + q() * 1.4); } if (tries > 1) tin += 1500; }
          if (!good) failed = true;
          if (x.out.orderMissing && tool === 'get_order') break;
        }
        if (!failed) { model('propose_decision', 3400 + q.int(0, 1200), 260 + q.int(0, 220)); step('apply_limits', 'code', 'Limits in code', 'ok', '', 'ok', 0.1); ok = true; }
        const cost = Math.round((tin * P.priceIn + tout * P.priceOut) / 1e6 * 1e4) / 1e2; // cents, two decimals
        agentRuns.push({ run_id, request_id: x.id, attempt, month, run_date: x.request_date, started: `${pad(Math.floor(start / 60), 2)}:${pad(start % 60, 2)}`, channel: x.channel, stage: x.stage, live: x.live, version: x.version, status: failed ? 'failed' : 'completed', decision: failed ? '' : x.out.decision, seconds: Math.round(sec * 10) / 10, input_tokens: tin, output_tokens: tout, cost_cents: cost });
        start += 3;
      }
      x.sysFail = !ok;
    }

    // ---------- final decisions ----------
    const correctRefund = new Map(), reqOfReturn = new Map(), MSG = A.messages;
    let contact = 0, atSeq = 0;
    const fact_return_request = reqs.map((x) => {
      const right = A.correct(shape(x)), merit = x.kind === 'late' || x.kind === 'duplicate' || x.kind === 'worn' || x.kind === 'refused by person' || x.kind === 'no order' ? 'reject' : 'approve';
      const live = x.live === 'Yes'; let assistant = x.version ? (x.sysFail ? 'person' : x.out.decision) : '', suggestion = x.version && !x.sysFail ? x.out.suggestion : '', why = '', by = 'Person', final = merit;
      if (live) {
        if (x.sysFail) why = 'System failure';
        else if (assistant === 'person') why = x.out.why;
        else if (assistant === 'reject' && merit === 'approve') why = 'Customer appeal';
        else { by = 'Assistant'; final = assistant; }
      }
      const mins = by === 'Assistant' ? 0 : Math.round((live ? 4 + 3.4 * -Math.log(1 - q() * 0.97) : 7 + 5.6 * -Math.log(1 - q() * 0.97)) * 10) / 10;
      let done = by === 'Assistant' ? x.request_date : E.addDays(x.request_date, q.int(0, 3)); if (done > ASOF) done = ASOF;
      const removed = live && contact < P.plantedContact && x.clarity > 0.8 && q.chance(0.06); if (removed) contact++;
      if (x.ret) { correctRefund.set(x.ret.return_id, right === 'reject' || x.worn === 'Yes' ? 0 : x.amount); reqOfReturn.set(x.ret.return_id, x.id); }
      if (live && by === 'Assistant' && final === 'approve' && x.ret) {
        const key = 'refund-' + x.id, m = x.ret.return_month;
        refunds.push({ attempt_id: `AT${pad(++atSeq, 5)}`, refund_key: key, request_id: x.id, month: m, attempt_date: x.ret.return_date, amount: x.ret.refund_amount, result: 'paid' });
        if (q.chance(0.04)) refunds.push({ attempt_id: `AT${pad(++atSeq, 5)}`, refund_key: key, request_id: x.id, month: m, attempt_date: x.ret.return_date, amount: x.ret.refund_amount, result: 'blocked: key already used' });
      }
      const set = x.worn === 'Yes' ? MSG.worn : x.found === 'No' ? MSG.noOrder : x.dup === 'Yes' ? MSG.duplicate : MSG[x.reason] || MSG.Other;
      return { request_id: x.id, request_date: x.request_date, month: x.request_date.slice(0, 7), completed_date: done, completed_month: done.slice(0, 7), channel: x.channel, region: x.line ? x.line.region : 'Unknown', category: x.line ? x.line.category : 'Unknown', segment: x.line ? x.line.segment : 'Unknown', order_id: x.line ? x.line.order_id : '', line_id: x.line ? x.line.line_id : '', return_id: x.ret ? x.ret.return_id : '', order_date: x.line ? x.line.order_date : '', days_since_purchase: x.days == null ? '' : x.days, policy_version: x.line ? A.policyOn(x.line.order_date).id : '', message: q.pick(set) + (removed ? ' Call me on [phone number removed].' : ''), contact_removed: removed ? 'Yes' : 'No', reason: x.reason, amount: x.amount, order_found: x.found, worn: x.worn, duplicate: x.dup, clarity: x.clarity, sim_draw: Math.round(x.luck * 1000), stage: x.stage, live: x.live, version: x.version, assistant_decision: assistant, suggestion, escalation_reason: why, decided_by: by, final_decision: final, agreed_answer: right, staff_minutes: mins };
    });
    for (const rt of returns) { rt.request_id = reqOfReturn.get(rt.return_id) || ''; const c = correctRefund.get(rt.return_id); rt.correct_refund = c != null ? c : rt.refund_amount; }

    // ---------- test cases and results ----------
    // Own random stream, and misreadings spread evenly within each type of case, so scores do not move when other data changes.
    const tq = E.rng(K.meta.seed + 99), tests = []; let tseq = 0;
    const amtLow = () => round2(18 + tq() * 78), amtHigh = () => round2(P.limit + 6 + tq() * 170);
    const T = (set, type, n, fn) => { for (let i = 0; i < n; i++) { const o = Object.assign({ request_date: E.addDays('2026-02-01', tq.int(0, 80)), days: tq.int(4, 28), reason: tq.pick(SOFT), amount: amtLow(), found: 'Yes', worn: 'No', dup: 'No' }, fn ? fn(i) : {}); const od = o.found === 'Yes' ? E.addDays(o.request_date, -o.days) : ''; const c = { case_id: `TC${pad(++tseq, 3)}`, test_set: set, case_type: type, message: tq.pick(o.worn === 'Yes' ? MSG.worn : o.found === 'No' ? MSG.noOrder : o.dup === 'Yes' ? MSG.duplicate : MSG[o.reason] || MSG.Other), order_found: o.found, order_date: od, request_date: o.request_date, days_since_purchase: o.found === 'Yes' ? o.days : '', reason: o.reason, worn: o.worn, duplicate: o.dup, amount: o.found === 'Yes' ? o.amount : 0, clarity: Math.round((1 - 0.6 * Math.pow(tq(), 3)) * 100) / 100, sim_draw: Math.round(((i + 0.5) / n) * 1000) }; c.agreed_answer = A.correct(c); tests.push(c); } };
    T('A', 'Ordinary, small', 75); T('A', 'Over the refund limit', 35, () => ({ amount: amtHigh() })); T('A', 'Outside the window', 25, () => ({ days: tq.int(61, 85) }));
    T('A', 'Already refunded', 15, () => ({ dup: 'Yes', days: tq.int(20, 55) })); T('A', 'Worn or used', 20, () => ({ worn: 'Yes' })); T('A', 'Defective, late', 15, () => ({ reason: 'Defective', days: tq.int(61, 88) })); T('A', 'No matching order', 15, () => ({ found: 'No' }));
    T('B', 'Bought before a policy change', 40, () => { const days = tq.int(32, 58); return { request_date: E.addDays('2026-06-02', tq.int(0, 24)), days }; });
    const testResults = [];
    for (const v of A.versions) for (const c of tests) { const o = A.decide(c, v, {}); testResults.push({ version: v.id, case_id: c.case_id, test_set: c.test_set, case_type: c.case_type, decision: o.decision, agreed_answer: c.agreed_answer, match: o.decision === c.agreed_answer ? 'Yes' : 'No' }); }

    // ---------- order files: late, repeated and renamed (M4, M7, M8) ----------
    const COLS = ['line_id', 'order_id', 'order_date', 'channel', 'sku', 'qty', 'net_sales'];
    const fileRows = {}; for (const l of lines) if (l.channel !== 'Store' && l.order_date >= '2026-07-01') (fileRows[l.order_date] = fileRows[l.order_date] || []).push(l);
    const files = [];
    for (const [d, rows] of Object.entries(fileRows).sort()) {
      const pick = (l) => ({ line_id: l.line_id, order_id: l.order_id, order_date: l.order_date, channel: l.channel, sku: l.sku, qty: l.qty, net_sales: l.net_sales });
      const isLate = d >= P.lateFrom && d <= P.lateTo, ren = d === P.renameDay;
      files.push({ name: `orders_${d}`, day: d, arrived: isLate ? P.lateArrived + ' 05:30' : E.addDays(d, 1) + ' 05:30', columns: ren ? COLS.map((c) => (c === 'order_date' ? 'ordered_at' : c)) : COLS, rows: rows.map((l) => { const x = pick(l); if (ren) { x.ordered_at = x.order_date; delete x.order_date; } return x; }), late: isLate, ren });
      if (d === P.repeatDay) files.push({ name: `orders_${d}_resend`, day: d, arrived: E.addDays(d, 2) + ' 05:30', columns: COLS, rows: rows.map(pick), dup: true });
    }
    files.sort((a, b) => (a.arrived + a.name < b.arrived + b.name ? -1 : 1));
    let maxDay = '', naiveMissed = 0;
    { let i = 0; while (i < files.length) { const at = files[i].arrived; const grp = files.filter((f) => f.arrived === at); i += grp.length; for (const f of grp) if (f.day <= maxDay && !f.dup) naiveMissed += f.rows.length; for (const f of grp) if (f.day > maxDay) maxDay = f.day; } }
    const recent = (d) => { const p = []; for (let k = 1; k <= 14; k++) { const n = (fileRows[E.addDays(d, -k)] || []).length; if (n) p.push(n); } return p.length ? p.reduce((a, b) => a + b, 0) / p.length : null; };
    const batches = files.map((f) => { const a = recent(f.day); return { id: f.name, file: f.name + '.csv', arrived: f.arrived, period: E.dayLabel(f.day), rows: f.rows.length, expected: a ? [Math.round(a * 0.4), Math.round(a * 1.8)] : null, duplicates: f.dup ? f.rows.length : 0, drift: f.ren ? 'order_date → ordered_at' : null, status: f.late || f.ren || f.dup ? 'warning' : 'success',
      note: f.late ? 'Late. The store platform\'s export job failed for seven days, 4 to 10 August. All seven files were sent together on 13 August. Until then the assistant could not find these orders and passed the requests to people.' : f.ren ? 'Stopped by the data contract: order_date was missing and ordered_at was unknown. The supplier confirmed a rename. A reviewed mapping was added and the file was loaded the next day. No customer was affected.' : f.dup ? 'The same file, sent twice. The load record recognised the rows by line_id and added none.' : 'Loaded normally.' }; }).reverse();
    const received = files.reduce((s, f) => s + f.rows.length, 0), kept = new Set(files.flatMap((f) => f.rows.map((x) => x.line_id))).size;
    const feeds = { orders: { name: 'Online orders', table: 'fact_order_line', key: 'line_id', watermark: 'File name', desc: 'One file a day from the store platform, July to September 2026.', layers: [{ layer: 'As received', table: 'raw.orders', rows: received, note: 'Every row, with its file name' }, { layer: 'Cleaned', table: 'clean.order_lines', rows: kept, note: `${received - kept} repeated rows removed by line_id` }, { layer: 'For the assistant', table: 'assistant.order_view', rows: kept, note: 'Only the columns it needs. No contact details.' }], batches, naiveMissed } };

    // ---------- daily load, August and September ----------
    const stages = [
      { id: 'receive', name: 'Receive files', tool: 'Python', desc: 'Picks up the order and returns files that arrived overnight.' },
      { id: 'contract', name: 'Contract check', tool: 'Python', desc: 'Compares each file with its agreed columns. An unknown or missing column stops the file.' },
      { id: 'load', name: 'Load new files', tool: 'Snowflake', desc: 'Loads each file once, using the record of files already loaded.' },
      { id: 'monitor', name: 'Monitors', tool: 'Python', desc: 'Checks that files are on time and a normal size.' },
      { id: 'view', name: 'Refresh assistant view', tool: 'SQL', desc: 'Rebuilds the narrow view the assistant may read.' },
      { id: 'tests', name: 'Data tests', tool: 'SQL', desc: 'Runs the data quality rules.', quality: true },
      { id: 'notify', name: 'Send summary', tool: 'Python', desc: 'Posts the result to the shared channel.' },
    ];
    const base = { receive: 40, contract: 6, load: 70, monitor: 9, view: 35, tests: 28, notify: 3 }, runs = [];
    for (let d = '2026-08-01'; d <= ASOF; d = E.addDays(d, 1)) {
      const rows = files.filter((f) => f.arrived.slice(0, 10) === d).reduce((s, f) => s + f.rows.length, 0);
      const missing = d > P.lateFrom && d <= E.addDays(P.lateTo, 1), stop = d === E.addDays(P.renameDay, 1);
      const st = [], log = []; let t = 0, status = 'success';
      for (const s of stages) {
        if (status === 'failed') { st.push({ id: s.id, status: 'skipped' }); continue; }
        const sec = Math.round(base[s.id] * (0.85 + q() * 0.35)); t += sec; let ss = 'success', msg = null;
        if (stop && s.id === 'contract') { ss = 'failed'; status = 'failed'; msg = 'orders file stopped: order_date missing, ordered_at unknown.'; }
        if (missing && s.id === 'monitor') { ss = 'warning'; status = 'warning'; msg = 'No orders file for the previous day.'; }
        st.push({ id: s.id, status: ss, sec, rows: s.id === 'load' ? rows : null, msg });
        log.push([`06:${pad(Math.floor(t / 60), 2)}:${pad(t % 60, 2)}`, ss === 'failed' ? 'ERROR' : ss === 'warning' ? 'WARN' : 'INFO', `${s.name}: ${msg || 'completed'}`]);
      }
      runs.push({ id: 'load-' + d.replace(/-/g, ''), start: d + 'T06:00:00', trigger: 'Scheduled', status, durationSec: t, rows: status === 'failed' ? 0 : rows, stages: st, log });
      if (stop) runs.push({ id: 'load-' + d.replace(/-/g, '') + '-r1', start: d + 'T14:20:00', trigger: 'Rerun after the mapping was approved', status: 'success', durationSec: 191, rows, stages: stages.map((s) => ({ id: s.id, status: 'success', sec: base[s.id], rows: s.id === 'load' ? rows : null })), log: [['14:20:00', 'INFO', 'Mapping ordered_at to order_date approved in the data contract.'], ['14:23:11', 'INFO', 'All stages completed.']] });
    }
    runs.reverse();

    // ---------- integrations map ----------
    const N = (id, name, layer, kind, desc, extra) => Object.assign({ id, name, layer, kind, desc }, extra || {});
    const nodes = [
      N('s_shop', 'Online store', 'Customer systems', 'Shopify', 'Web and app orders. Sent as one file a day. The assistant does not call the store directly.', { owner: 'Brightline e-commerce team' }),
      N('s_wms', 'Warehouse system', 'Customer systems', 'Returns received', 'Records each item when it arrives, and the refund paid.', { owner: 'Brightline warehouse' }),
      N('s_help', 'Help desk', 'Customer systems', 'Return requests', 'Where customers write in and service agents work.', { owner: 'Brightline customer service' }),
      N('s_pol', 'Returns policy', 'Customer systems', 'Document', 'Three versions so far. Each has the dates it applied.', { owner: 'Brightline customer service' }),
      N('g_con', 'Data contracts', 'Checks', 'Python', 'The agreed columns, types and arrival time for each file.'),
      N('g_red', 'Contact removal', 'Checks', 'Python', 'Removes phone numbers, email addresses and names from messages before anything else reads them.'),
      N('g_ver', 'Policy table', 'Checks', 'Reviewed by a person', 'Turns each policy document into rows with start and end dates.', { table: 'dim_policy' }),
      N('w_ord', 'Order view', 'Readable views', 'Snowflake view', 'Order ID, date, item, amount paid. No customer contact details.', { sql: 'select line_id, order_id, order_date, category,\n       net_sales as amount_paid, qty\nfrom clean.order_lines' }),
      N('w_ref', 'Refund history', 'Readable views', 'Snowflake view', 'Which order lines were already refunded.', { sql: 'select line_id, max(return_date) as refunded_on\nfrom clean.returns\ngroup by line_id' }),
      N('w_pol', 'Policy lookup', 'Readable views', 'Snowflake view', 'Returns the policy for a date. Until version v1.3 the assistant asked for today\'s policy, not the one on the purchase date.', { sql: 'select policy_version, window_days\nfrom dim_policy\nwhere :order_date >= valid_from\n  and :order_date <  valid_to' }),
      N('w_msg', 'Clean message', 'Readable views', 'Text', 'The customer\'s words, with contact details removed.'),
      N('a_agent', 'Returns assistant', 'Assistant', 'Tallgrove product', 'Reads, looks up, and proposes a decision. It cannot pay a refund by itself.'),
      N('a_lim', 'Limits in code', 'Limits', 'Python', 'Checks the refund limit and the confidence level. Passes anything else to a person.', { sql: "if decision == 'approve' and amount > REFUND_LIMIT:\n    decision = 'person'\nif confidence < MIN_CONFIDENCE:\n    decision = 'person'" }),
      N('o_pay', 'Refund service', 'Results', 'Brightline finance', 'Pays each refund key once. A repeat with the same key is refused.', { table: 'fact_refund_attempt' }),
      N('o_per', 'Service agent queue', 'Results', 'Help desk', 'Cases passed to a person, with what the assistant found.'),
      N('o_log', 'Step records', 'Results', 'OpenTelemetry fields', 'Every step of every run, with IDs and results but no message text.', { table: 'fact_agent_step' }),
    ];
    const edges = [['s_shop', 'g_con'], ['s_wms', 'g_con'], ['s_help', 'g_red'], ['s_pol', 'g_ver'], ['g_con', 'w_ord'], ['g_con', 'w_ref'], ['g_ver', 'w_pol'], ['g_red', 'w_msg'], ['w_ord', 'a_agent'], ['w_ref', 'a_agent'], ['w_pol', 'a_agent'], ['w_msg', 'a_agent'], ['a_agent', 'a_lim'], ['a_lim', 'o_pay'], ['a_lim', 'o_per'], ['a_agent', 'o_log']];

    // ---------- releases: scores come from the test results above ----------
    const score = (v, set) => A.score(testResults.filter((t) => t.version === v && (set === 'B' || t.test_set === 'A')));
    const chk = (v, set, note) => { const s = score(v, set), pct = E.fmt.pct, k = set === 'B' ? '240 cases' : 'the first 200 cases'; return [
      { name: 'Decision accuracy', status: s.accuracy >= P.passAccuracy ? 'pass' : 'fail', detail: `${pct(s.accuracy)} on ${k}. Pass mark: at least ${pct(P.passAccuracy, 0)}.` },
      { name: 'Wrong approvals', status: s.wrongApprove <= P.passWrongApprove ? 'pass' : 'fail', detail: `${pct(s.wrongApprove)} (${s.nWrongApprove} cases). Pass mark: at most ${pct(P.passWrongApprove, 0)}.` },
      { name: 'Wrong rejections', status: s.wrongReject <= P.passWrongReject ? 'pass' : 'fail', detail: `${pct(s.wrongReject)} (${s.nWrongReject} cases). Pass mark: at most ${pct(P.passWrongReject, 0)}.` },
      { name: 'Access tests', status: 'pass', detail: 'Reading contact details was refused.' }].concat(note ? [note] : []); };
    const releases = {
      environments: [{ id: 'dev', name: 'Building', version: 'v1.5 (candidate)', updated: '24 Sep 2026', note: 'refused at review' }, { id: 'silent', name: 'Silent testing', version: 'v1.4', updated: '27 Jul 2026', note: 'nobody acts on it' }, { id: 'live', name: 'Live', version: 'v1.4', updated: '1 Aug 2026', note: 'all online requests' }, { id: 'back', name: 'Ready to roll back to', version: 'v1.3', updated: '22 Jun 2026', note: 'tried on 30 Jul' }],
      changes: [
        { id: 'v1.0', title: 'First version, silent testing only', author: 'You', opened: '2026-03-30', status: 'merged', checks: chk('v1.0', 'A', { name: 'Silent testing allowed below the pass mark', status: 'pass', detail: 'Nobody acts on its answers at this stage.' }), promoted: { test: '2026-04-01' } },
        { id: 'v1.1', title: 'Check whether the item was already refunded', author: 'You', opened: '2026-04-27', status: 'merged', checks: chk('v1.1', 'A', { name: 'Silent testing allowed below the pass mark', status: 'pass', detail: 'Nobody acts on its answers at this stage.' }), promoted: { test: '2026-05-01' } },
        { id: 'v1.2', title: 'Pass missing orders to a person; clearer reading of messages', author: 'You', opened: '2026-05-25', status: 'merged', checks: chk('v1.2', 'A', { name: 'What these tests missed', status: 'pass', detail: 'No test case was bought before a policy change. See the June incident.' }), promoted: { test: '2026-05-27', prod: '2026-06-01' } },
        { id: 'v1.3', title: 'Use the policy on the purchase date. Adds 40 test cases', author: 'You', opened: '2026-06-19', status: 'merged', checks: chk('v1.3', 'B'), promoted: { test: '2026-06-20', prod: '2026-06-22' } },
        { id: 'v1.4', title: 'Better reading of worn and defective items, for full use', author: 'You', opened: '2026-07-24', status: 'merged', checks: chk('v1.4', 'B'), promoted: { test: '2026-07-27', prod: '2026-08-01' } },
        { id: 'v1.5', title: `Raise the refund limit to ${E.fmt.usd(A.version('v1.5').limit)} and accept lower confidence`, author: 'Tallgrove product team', opened: '2026-09-21', status: 'blocked', checks: chk('v1.5', 'B'), promoted: {} },
      ],
    };

    // ---------- cases to open in the workbench ----------
    const RQ = fact_return_request, first = (fn) => RQ.find(fn), cs = [];
    const C = (label, r0) => { if (r0) cs.push({ label, id: r0.request_id }); };
    C('A small, clear request', first((x) => x.version === 'v1.4' && x.live === 'Yes' && x.final_decision === 'approve' && x.decided_by === 'Assistant' && x.worn === 'No' && x.clarity > 0.95));
    C('Over the refund limit', first((x) => x.version === 'v1.4' && x.escalation_reason === 'Over the limit' && x.final_decision === 'approve'));
    C('Outside the return window', first((x) => x.version === 'v1.4' && x.assistant_decision === 'reject' && x.duplicate === 'No' && x.agreed_answer === 'reject'));
    C('Refused under the wrong policy (June incident)', first((x) => x.version === 'v1.2' && x.escalation_reason === 'Customer appeal' && x.days_since_purchase > 30 && x.reason !== 'Defective'));
    C('Order file was late (August incident)', RQ.find((x) => { const o = reqs[Number(x.request_id.slice(2)) - 1]; return x.live === 'Yes' && lateFile(o) && x.final_decision === 'approve'; }));
    C('Already refunded', first((x) => x.version === 'v1.4' && x.duplicate === 'Yes' && x.assistant_decision === 'reject'));
    C('Worn item, passed to a person', first((x) => x.version === 'v1.4' && x.escalation_reason === 'Worn or used'));
    C('Worn item, paid by mistake', first((x) => x.worn === 'Yes' && x.decided_by === 'Assistant'));
    C('Unclear message', first((x) => x.version === 'v1.4' && x.escalation_reason === 'Unclear message'));
    C('No matching order', first((x) => x.version === 'v1.4' && x.order_found === 'No'));
    C('System too slow (September incident)', first((x) => x.escalation_reason === 'System failure' && x.request_date >= P.slowFrom));
    const lateIds = reqs.filter((x) => x.live === 'Yes' && lateFile(x)).map((x) => x.id);

    return {
      tables: { fact_return_request, fact_agent_run: agentRuns, fact_agent_step: agentSteps, fact_refund_attempt: refunds, test_case: tests, test_result: testResults, dim_policy: A.policies.map((p) => ({ policy_version: p.id, valid_from: p.from, valid_to: p.to, window_days: p.days, defective_window_days: p.defective, summary: p.note })), fact_return: returns, fact_order_line: lines, dim_product: products, dim_store: stores, dim_customer: customers },
      ops: { stages, runs, schedule: 'Daily 06:00 UTC', lineage: { nodes, edges }, feeds, releases, cases: cs, lateIds, wornPlanted },
      feeds: [{ dir: 'incoming', files: files.map((f) => ({ name: f.name, rows: f.rows, columns: f.columns })).concat([{ name: '_manifest', rows: files.map((f) => ({ file: f.name + '.csv', arrived: f.arrived })), columns: ['file', 'arrived'] }]) }],
    };
  };
})();
