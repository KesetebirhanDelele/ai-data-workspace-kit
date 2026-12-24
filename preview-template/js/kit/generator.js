/* DEMO KIT generator: Brightline Outfitters (fictional outdoor clothing retailer).
 * This is the single source of numbers for the preview, the CSV export and the student's real build.
 * Contract (see preview-template/README.md):
 *   KIT.build() returns { tables: { name: [row objects] }, ops: { stages, runs, schedule, lineage: {nodes, edges}, models } }
 *   Every fact row carries `month` ('YYYY-MM') so the engine can filter by period.
 * Same seed, same output, every time. Never use Math.random() or the current date here. */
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

    // ---------- ops: pipeline stages and 30 daily runs ----------
    const stages = [
      { id: 'extract', name: 'Fivetran sync', tool: 'Fivetran', desc: 'Copies new orders (Shopify), store sales (POS) and returns (WMS) into Snowflake RAW.' },
      { id: 'raw', name: 'Land in RAW', tool: 'Snowflake', desc: 'Raw tables, unchanged from the source. Never reported on directly.' },
      { id: 'staging', name: 'dbt staging', tool: 'dbt', desc: 'Renames columns, fixes types, removes duplicate rows from re-syncs.' },
      { id: 'snapshot', name: 'dbt snapshots', tool: 'dbt', desc: 'Keeps the history of product prices and costs (slowly changing dimension).' },
      { id: 'marts', name: 'dbt marts', tool: 'dbt', desc: 'Builds fact_order_line, fact_return and the dimensions the dashboards use.' },
      { id: 'tests', name: 'dbt tests', tool: 'dbt', desc: 'Runs the data quality rules. Warnings do not stop the run; errors do.', quality: true },
      { id: 'tableau', name: 'Tableau refresh', tool: 'Tableau', desc: 'Refreshes the Trading and Returns dashboard extracts.' },
      { id: 'notify', name: 'Slack summary', tool: 'Airflow', desc: 'Posts the run result to #data-alerts.' },
    ];
    const base = { extract: 420, raw: 35, staging: 140, snapshot: 45, marts: 310, tests: 95, tableau: 260, notify: 4 };
    const runs = [];
    const septDays = E.daysIn('2026-09');
    const dayRows = {}; for (const l of lines) if (l.month === '2026-09' || l.month === '2026-08') dayRows[l.order_date] = (dayRows[l.order_date] || 0) + 1;
    for (let d = septDays; d >= 1; d--) {
      const date = E.day('2026-09', d), prev = E.addDays(date, -1);
      const rows = dayRows[prev] || 300;
      const fail = d === 12, warn = d >= 26 || d === 19 || d === 5;
      const mk = (id) => Math.round(base[id] * (0.85 + r() * 0.35) * (id === 'extract' || id === 'marts' ? rows / 330 : 1));
      const st = [], log = []; let t = 0, status = 'success';
      for (const s of stages) {
        if (status === 'failed') { st.push({ id: s.id, status: 'skipped' }); continue; }
        const sec = mk(s.id); t += sec;
        let ss = 'success', msg = null;
        if (fail && s.id === 'extract') { ss = 'failed'; msg = 'POS connector timed out after 3 retries (vendor maintenance window).'; status = 'failed'; }
        if (!fail && warn && s.id === 'tests') { ss = 'warning'; msg = 'DQ-06 warned: refund greater than line net sales.'; status = 'warning'; }
        st.push({ id: s.id, status: ss, sec, rows: s.id === 'extract' || s.id === 'raw' || s.id === 'marts' ? rows : null, msg });
        const hh = `06:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
        log.push([hh, ss === 'failed' ? 'ERROR' : ss === 'warning' ? 'WARN' : 'INFO', `${s.name}: ${msg || 'completed'}${s.id === 'extract' && ss !== 'failed' ? `, ${rows} new order lines` : ''}`]);
      }
      runs.push({ id: `run-${date.replace(/-/g, '')}`, start: `${date}T06:00:00`, trigger: 'Scheduled (Airflow)', status, durationSec: t, rows: status === 'failed' ? 0 : rows, stages: st, log });
      if (fail) {
        const st2 = stages.map((s) => ({ id: s.id, status: 'success', sec: mk(s.id), rows: s.id === 'extract' || s.id === 'raw' || s.id === 'marts' ? rows : null }));
        const tt = st2.reduce((a, b) => a + b.sec, 0);
        runs.splice(runs.length - 1, 0, { id: `run-${date.replace(/-/g, '')}-r1`, start: `${date}T09:40:00`, trigger: 'Manual rerun (on-call)', status: 'success', durationSec: tt, rows, stages: st2, log: [['09:40:00', 'INFO', 'Rerun after POS vendor maintenance ended.'], ['09:58:10', 'INFO', 'All stages completed.']] });
      }
    }

    // ---------- ops: lineage ----------
    const N = (id, name, layer, kind, desc, extra) => Object.assign({ id, name, layer, kind, desc }, extra || {});
    const nodes = [
      N('src_shopify', 'Shopify', 'Sources', 'Web and app orders', 'The online store. Orders and refunds arrive every 15 minutes.'),
      N('src_pos', 'Store POS', 'Sources', 'Point of sale', 'Store tills. Sent once a night after stores close.'),
      N('src_wms', 'Warehouse system', 'Sources', 'Returns and stock', 'Records returned items when they are received and inspected.'),
      N('src_pim', 'Product catalog', 'Sources', 'Products and costs', 'Merchandising keeps prices and unit costs here.'),
      N('raw_orders', 'raw.shopify_orders', 'Raw', 'Snowflake table', 'Unchanged copy of Shopify orders. Can contain duplicates after a re-sync.'),
      N('raw_pos', 'raw.pos_transactions', 'Raw', 'Snowflake table', 'Unchanged copy of store sales.'),
      N('raw_returns', 'raw.wms_returns', 'Raw', 'Snowflake table', 'Unchanged copy of returns.'),
      N('raw_products', 'raw.product_catalog', 'Raw', 'Snowflake table', 'Unchanged copy of the catalog.'),
      N('stg_orders', 'stg_order_lines', 'Staging', 'dbt model (view)', 'One row per order line from web, app and stores, with consistent column names. Duplicates removed.', { sql: "with web as (\n  select * from {{ source('shopify', 'orders') }}\n), pos as (\n  select * from {{ source('pos', 'transactions') }}\n)\nselect line_id, order_id, order_date, channel, sku, qty,\n       gross_sales, discount, gross_sales - discount as net_sales\nfrom web\nunion all\nselect line_id, order_id, order_date, 'Store', sku, qty,\n       gross_sales, discount, gross_sales - discount\nfrom pos\nqualify row_number() over (partition by line_id order by _loaded_at desc) = 1" }),
      N('stg_returns', 'stg_returns', 'Staging', 'dbt model (view)', 'Returns with the original line ID and the date the item was received.'),
      N('stg_products', 'stg_products', 'Staging', 'dbt model (view)', 'Products with current price and cost.'),
      N('snap_products', 'snap_products', 'Staging', 'dbt snapshot', 'History of price and cost changes, so margin uses the cost at the time of sale.'),
      N('int_lines', 'int_order_lines_costed', 'Intermediate', 'dbt model', 'Order lines joined to the cost that was valid on the order date.'),
      N('fct_lines', 'fact_order_line', 'Marts', 'dbt model (table)', 'One row per order line. Net sales {{metric:net_sales}} over the last 12 months.', { table: 'fact_order_line', owner: 'Analytics engineering' }),
      N('fct_returns', 'fact_return', 'Marts', 'dbt model (table)', 'One row per returned line, with the sale month and the return month.', { table: 'fact_return', owner: 'Analytics engineering', sql: "select r.return_id, r.line_id, l.order_id,\n       r.received_date as return_date,\n       date_trunc('month', l.order_date) as sale_month,\n       date_trunc('month', r.received_date) as return_month,\n       r.qty, r.refund_amount,\n       iff(r.reason = 'Defective', 0, r.qty * l.unit_cost) as cogs_returned\nfrom {{ ref('stg_returns') }} r\njoin {{ ref('int_order_lines_costed') }} l using (line_id)" }),
      N('dim_prod', 'dim_product', 'Marts', 'dbt model (table)', 'Products and categories.', { table: 'dim_product' }),
      N('dim_cust', 'dim_customer', 'Marts', 'dbt model (table)', 'Customers by ID only (no names in analytics).', { table: 'dim_customer' }),
      N('dim_store', 'dim_store', 'Marts', 'dbt model (table)', 'Stores and regions.', { table: 'dim_store' }),
      N('bi_trading', 'Trading dashboard', 'Dashboards', 'Tableau workbook', 'Weekly trading meeting, Monday 9am.'),
      N('bi_returns', 'Returns dashboard', 'Dashboards', 'Tableau workbook', 'Used by merchandising and customer service.'),
      N('bi_close', 'Month-end sales pack', 'Dashboards', 'Excel export for finance', 'Must tie to the general ledger to the dollar.'),
    ];
    const edges = [['src_shopify', 'raw_orders'], ['src_pos', 'raw_pos'], ['src_wms', 'raw_returns'], ['src_pim', 'raw_products'], ['raw_orders', 'stg_orders'], ['raw_pos', 'stg_orders'], ['raw_returns', 'stg_returns'], ['raw_products', 'stg_products'], ['raw_products', 'snap_products'], ['stg_orders', 'int_lines'], ['snap_products', 'int_lines'], ['int_lines', 'fct_lines'], ['stg_returns', 'fct_returns'], ['int_lines', 'fct_returns'], ['stg_products', 'dim_prod'], ['stg_orders', 'dim_cust'], ['raw_pos', 'dim_store'], ['fct_lines', 'bi_trading'], ['dim_prod', 'bi_trading'], ['dim_store', 'bi_trading'], ['fct_returns', 'bi_returns'], ['fct_lines', 'bi_returns'], ['fct_lines', 'bi_close'], ['fct_returns', 'bi_close']];

    // ---------- ops: a return-risk model (data science view) ----------
    const logit = (p) => Math.log(p / (1 - p)), sig = (x) => 1 / (1 + Math.exp(-x));
    const scores = scoreBank.filter((_, i) => i % 9 === 0).map((s) => ({ p: Math.round(sig(logit(s.pTrue) + 0.55 * s.noise) * 1000) / 1000, y: s.y }));
    const models = {
      return_risk: {
        name: 'Return-risk score', target: 'Line returned within 90 days', threshold: 0.2,
        desc: `Scores each order line on how likely it is to be returned. Test set: order lines from Jan to Jun 2026 (old enough for returns to have arrived), ${E.fmt.num(scores.length)} lines.`,
        features: [{ name: 'Category', importance: 0.38, note: 'Footwear and jackets are returned most (size and fit)' }, { name: 'Channel', importance: 0.29, note: 'Web returns are about twice store returns' }, { name: 'Order has 3+ lines', importance: 0.12, note: 'Customers buy two sizes and return one' }, { name: 'Discount depth', importance: 0.11 }, { name: 'Loyalty member', importance: 0.1 }],
        scores,
        notes: '<ul><li>Only lines at least 90 days old are scored, because a newer line may still be returned. Scoring recent lines would make the model look better than it is.</li><li>Importance figures describe how the practice data was generated. In a real job they come from the trained model and must be re-checked after every retrain.</li><li>A score is a probability for a group of similar lines, not a prediction about one customer.</li></ul>',
      },
    };

    return {
      tables: { dim_product: products, dim_store: stores, dim_customer: customers, fact_order_line: lines, fact_return: returns },
      ops: { stages, runs, schedule: 'Daily 06:00 UTC', lineage: { nodes, edges }, models },
    };
  };
})();
