/* DEMO KIT configuration: Brightline Outfitters, Analytics Engineer (Snowflake, dbt, Airflow, Tableau).
 * The build file (BUILD-KIT.md, stage 5) rewrites this file, generator.js and learn.js for each student's job description.
 * Everything here is content; the engine in js/engine/ draws it. Contract: preview-template/README.md. */
(function () {
  const E = globalThis.ENGINE;
  const inMonths = (f, col) => { const s = new Set(f.months); return (r) => s.has(r[col]) && E.matchDims(r, f); };

  globalThis.KIT = {
    meta: {
      product: 'Brightline Data Platform', company: 'Brightline Outfitters', brandLetter: 'B',
      industry: 'outdoor clothing retail (online nationwide and 6 stores)',
      role: 'Analytics Engineer', roleFamily: 'analytics-engineer',
      stack: { Ingestion: 'Fivetran', Warehouse: 'Snowflake', Transformation: 'dbt Core', Orchestration: 'Airflow', Dashboards: 'Tableau', 'Version control': 'GitHub' },
      asOf: '2026-09-30', asOfMonth: '2026-09', seed: 20260930, version: '1.0',
      jobDescription: 'job-description/examples/analytics-engineer-ecommerce-snowflake.md',
    },

    dims: {
      channel: { label: 'Channel', values: ['Web', 'App', 'Store'] },
      region: { label: 'Region', values: ['West', 'Mountain', 'Midwest', 'South', 'Northeast'] },
      category: { label: 'Category', values: ['Jackets', 'Footwear', 'Packs', 'Base layers', 'Camping', 'Accessories'] },
      segment: { label: 'Customer', values: ['Loyalty', 'Standard', 'Walk-in'] },
    },

    // calc(V, f): V holds the tables filtered by the period and dimension filters; f is the filter itself.
    metrics: {
      gross_sales: { label: 'Gross sales', fmt: 'money', good: 'up', definition: 'List price times quantity for every order line, before any discount or return.', formula: 'SUM(fact_order_line.gross_sales)', calc: (V) => E.sum(V.fact_order_line, 'gross_sales') },
      discounts: { label: 'Discounts', fmt: 'money', good: 'down', definition: 'Promotions and markdowns taken off gross sales.', formula: 'SUM(fact_order_line.discount)', calc: (V) => E.sum(V.fact_order_line, 'discount') },
      net_sales: { label: 'Net sales', fmt: 'money', good: 'up', owner: 'Finance', definition: 'What customers paid at checkout: gross sales less discounts, counted in the month of the order. Before returns.', formula: 'SUM(fact_order_line.net_sales)', basis: 'Order month.', trap: 'Merchandising often says "sales" meaning gross sales; finance means net revenue (after returns). Always ask which one.', calc: (V) => E.sum(V.fact_order_line, 'net_sales') },
      refunds_processed: { label: 'Refunds processed', fmt: 'money', good: 'down', owner: 'Finance', definition: 'Refunds for returns received in the period, whatever month the item was sold in. This is how finance books returns.', formula: 'SUM(fact_return.refund_amount) by return_month', basis: 'Return month.', calc: (V, f) => E.sum(V.__all.fact_return.filter(inMonths(f, 'return_month')), 'refund_amount') },
      refunds_by_sale_month: { label: 'Refunds (sale-month basis)', fmt: 'money', good: 'down', definition: 'Refunds for items sold in the period, whenever they came back. Used to measure how much of each month\'s sales is returned.', formula: 'SUM(fact_return.refund_amount) by sale month', basis: 'Sale month (cohort).', trap: 'Recent months are incomplete: returns keep arriving for up to 90 days. September looks better than it will end up.', calc: (V) => E.sum(V.fact_return, 'refund_amount') },
      net_revenue: { label: 'Net revenue', fmt: 'money', good: 'up', owner: 'Finance', definition: 'Net sales less refunds processed in the same period. This is the revenue line in the month-end pack and must tie to the general ledger.', formula: 'net_sales − refunds_processed', basis: 'Order month for sales, return month for refunds (finance basis).', trap: 'The Tableau trading dashboard used to subtract refunds by sale month instead. Both are "right", but only this one ties to finance.', calc: (V, f) => E.sum(V.fact_order_line, 'net_sales') - E.sum(V.__all.fact_return.filter(inMonths(f, 'return_month')), 'refund_amount') },
      cogs_net: { label: 'Cost of goods sold (net of returns)', fmt: 'money', good: 'down', definition: 'Unit cost of items sold, less the cost of returned items put back into stock. Defective returns are not restocked, so their cost stays in.', formula: 'SUM(cogs) − SUM(cogs_returned by return_month)', calc: (V, f) => E.sum(V.fact_order_line, 'cogs') - E.sum(V.__all.fact_return.filter(inMonths(f, 'return_month')), 'cogs_returned') },
      gross_margin: { label: 'Gross margin', fmt: 'money', good: 'up', owner: 'Finance', definition: 'Net revenue less net cost of goods sold.', formula: 'net_revenue − cogs_net', calc: (V, f) => { const M = globalThis.KIT.metrics; return M.net_revenue.calc(V, f) - M.cogs_net.calc(V, f); } },
      gm_pct: { label: 'Gross margin %', fmt: 'pct', good: 'up', owner: 'Finance', definition: 'Gross margin as a share of net revenue.', formula: 'gross_margin ÷ net_revenue', trap: 'Some teams divide by net sales (before returns), which gives a lower %. Finance divides by net revenue.', calc: (V, f) => { const M = globalThis.KIT.metrics; return E.div(M.gross_margin.calc(V, f), M.net_revenue.calc(V, f)); } },
      orders: { label: 'Orders', fmt: 'num', good: 'up', definition: 'Distinct orders. One order can have several lines.', formula: 'COUNT(DISTINCT order_id)', trap: 'Counting rows of fact_order_line gives lines, not orders: about 1.6 times too many.', calc: (V) => E.distinct(V.fact_order_line, 'order_id') },
      units: { label: 'Units sold', fmt: 'num', good: 'up', definition: 'Items sold.', formula: 'SUM(qty)', calc: (V) => E.sum(V.fact_order_line, 'qty') },
      aov: { label: 'Average order value', fmt: 'usd2', good: 'up', definition: 'Net sales per order.', formula: 'net_sales ÷ orders', trap: 'Dividing by order lines instead of orders understates it by about 40%.', calc: (V) => E.div(E.sum(V.fact_order_line, 'net_sales'), E.distinct(V.fact_order_line, 'order_id')) },
      return_rate: { label: 'Return rate', fmt: 'pct', good: 'down', owner: 'Merchandising', definition: 'Refunds on items sold in the period, as a share of their net sales (sale-month basis).', formula: 'refunds_by_sale_month ÷ net_sales', trap: 'For the latest two or three months this is understated, because many returns have not arrived yet. Compare mature months only.', calc: (V) => E.div(E.sum(V.fact_return, 'refund_amount'), E.sum(V.fact_order_line, 'net_sales')) },
      discount_rate: { label: 'Discount rate', fmt: 'pct', good: 'down', definition: 'Discounts as a share of gross sales.', formula: 'discounts ÷ gross_sales', calc: (V) => E.div(E.sum(V.fact_order_line, 'discount'), E.sum(V.fact_order_line, 'gross_sales')) },
      customers: { label: 'Active customers', fmt: 'num', good: 'up', definition: 'Distinct identified customers who ordered in the period. Store walk-ins without a loyalty card are not identified and not counted.', formula: "COUNT(DISTINCT customer_id) where customer_id <> ''", calc: (V) => E.distinct(V.fact_order_line, 'customer_id') },
    },

    // Data quality rules (shown as dbt tests). test(row) returns true when the row is fine.
    rules: [
      { id: 'DQ-01', name: 'order_id is never empty', table: 'fact_order_line', kind: 'not_null', severity: 'error', owner: 'Analytics engineering', why: 'Every line must belong to an order, or order counts and average order value break.', test: (r) => !!r.order_id },
      { id: 'DQ-02', name: 'line_id is unique', table: 'fact_order_line', kind: 'unique', severity: 'error', owner: 'Analytics engineering', why: 'A duplicate line double-counts sales. Fivetran re-syncs can create duplicates in RAW; staging removes them.', setup: (D) => { const c = new Map(); for (const r of D.tables.fact_order_line) c.set(r.line_id, (c.get(r.line_id) || 0) + 1); return c; }, test: (r, c) => c.get(r.line_id) === 1, sql: 'select line_id, count(*) from fact_order_line group by 1 having count(*) > 1' },
      { id: 'DQ-03', name: 'channel is Web, App or Store', table: 'fact_order_line', kind: 'accepted_values', severity: 'error', owner: 'Analytics engineering', why: 'A new channel (for example a marketplace) must be added on purpose, not appear silently.', test: (r) => ['Web', 'App', 'Store'].includes(r.channel) },
      { id: 'DQ-04', name: 'every sku exists in dim_product', table: 'fact_order_line', kind: 'relationships', severity: 'error', owner: 'Merchandising', why: 'Sales on an unknown product fall out of category reports.', setup: (D) => new Set(D.tables.dim_product.map((p) => p.sku)), test: (r, s) => s.has(r.sku) },
      { id: 'DQ-05', name: 'every return matches an order line', table: 'fact_return', kind: 'relationships', severity: 'error', owner: 'Customer service', why: 'An unmatched return cannot be given a category or sale month.', setup: (D) => new Set(D.tables.fact_order_line.map((l) => l.line_id)), test: (r, s) => s.has(r.line_id) },
      { id: 'DQ-06', name: 'refund is not more than the line paid', table: 'fact_return', kind: 'expression', severity: 'warn', owner: 'Customer service', why: 'Refunds above what the customer paid usually mean shipping was refunded on the item line. Finance books shipping separately, so these lines overstate product refunds. Ask customer service to code shipping refunds correctly.', setup: (D) => new Map(D.tables.fact_order_line.map((l) => [l.line_id, l])), test: (r, m) => { const l = m.get(r.line_id); return !l || r.refund_amount <= (l.net_sales * r.qty) / l.qty + 0.01; }, sql: 'select r.* from fact_return r join fact_order_line l using (line_id)\nwhere r.refund_amount > l.net_sales * r.qty / l.qty + 0.01' },
      { id: 'DQ-07', name: 'unit cost below list price', table: 'dim_product', kind: 'expression', severity: 'warn', owner: 'Merchandising', why: 'A product costing more than its price sells at a loss. Here they are two clearance items: real, but merchandising should confirm.', test: (r) => r.unit_cost < r.list_price },
      { id: 'DQ-08', name: 'store sales without a customer (walk-ins)', table: 'fact_order_line', kind: 'not_null (store only)', severity: 'info', owner: 'Retail operations', why: 'About 30% of store sales have no loyalty card. That is expected, but those sales cannot be used in customer counts or retention.', test: (r) => r.channel !== 'Store' || !!r.customer_id },
      { id: 'DQ-09', name: 'net sales not negative', table: 'fact_order_line', kind: 'expression', severity: 'error', owner: 'Analytics engineering', why: 'Negative sales on an order line mean a discount larger than the price.', test: (r) => r.net_sales >= 0 },
      { id: 'DQ-10', name: 'no orders after the as-of date', table: 'fact_order_line', kind: 'expression', severity: 'error', owner: 'Analytics engineering', why: 'Future-dated orders mean a time zone or parsing bug.', test: (r) => r.order_date <= '2026-09-30' },
    ],

    // Integrity checks: prove the generated data hangs together. Also run by tools/export-kit.js.
    checks: [
      { id: 'C01', name: 'Net sales = gross sales − discount on every line', run: (D) => { let worst = 0; for (const l of D.tables.fact_order_line) worst = Math.max(worst, Math.abs(l.gross_sales - l.discount - l.net_sales)); return { pass: worst < 0.011, detail: `largest difference $${worst.toFixed(2)}` }; } },
      { id: 'C02', name: 'Every return links to an order line', run: (D) => { const s = new Set(D.tables.fact_order_line.map((l) => l.line_id)); const n = D.tables.fact_return.filter((r) => !s.has(r.line_id)).length; return { pass: n === 0, detail: `${n} unmatched returns` }; } },
      { id: 'C03', name: 'Returned quantity is not more than sold', run: (D) => { const m = new Map(D.tables.fact_order_line.map((l) => [l.line_id, l.qty])); const n = D.tables.fact_return.filter((r) => r.qty > m.get(r.line_id)).length; return { pass: n === 0, detail: `${n} over-returned lines` }; } },
      { id: 'C04', name: 'Returns are dated after the sale and not after the as-of date', run: (D) => { const m = new Map(D.tables.fact_order_line.map((l) => [l.line_id, l.order_date])); const n = D.tables.fact_return.filter((r) => r.return_date < m.get(r.line_id) || r.return_date > '2026-09-30').length; return { pass: n === 0, detail: `${n} badly dated returns` }; } },
      { id: 'C05', name: 'Monthly net sales add up to the 12-month total', run: (D, E) => { const tot = E.metric('net_sales', { months: E.periodMonths('L12') }); const sum = E.periodMonths('L12').reduce((s, m) => s + E.metric('net_sales', { months: [m] }), 0); return { pass: Math.abs(tot - sum) < 1, detail: `difference $${Math.abs(tot - sum).toFixed(2)}` }; } },
      { id: 'C06', name: 'Channels add up to the total (no line in two channels)', run: (D, E) => { const f = { months: E.periodMonths('L12') }; const tot = E.metric('net_sales', f); const parts = ['Web', 'App', 'Store'].reduce((s, c) => s + E.metric('net_sales', Object.assign({}, f, { channel: c })), 0); return { pass: Math.abs(tot - parts) < 1, detail: `difference $${Math.abs(tot - parts).toFixed(2)}` }; } },
      { id: 'C07', name: 'Store lines carry a store ID; web and app lines do not', run: (D) => { const n = D.tables.fact_order_line.filter((l) => (l.channel === 'Store') !== !!l.store_id).length; return { pass: n === 0, detail: `${n} inconsistent lines` }; } },
      { id: 'C08', name: 'Gross margin % is in a believable range for apparel (35% to 60%)', run: (D, E) => { const v = E.metric('gm_pct', { months: E.periodMonths('L12') }); return { pass: v > 0.35 && v < 0.6, detail: E.fmt.pct(v) }; } },
      { id: 'C09', name: 'Return rate is in a believable range for online apparel (5% to 20%)', run: (D, E) => { const v = E.metric('return_rate', { months: E.periodMonths('P12') }); return { pass: v > 0.05 && v < 0.2, detail: `${E.fmt.pct(v)} on the prior 12 months (mature)` }; } },
    ],

    // The figures the student's real build must reproduce (written to expected-totals.json by tools/export-kit.js).
    answerKey: [
      { metric: 'net_sales', period: 'L12' }, { metric: 'net_sales', period: 'M' },
      { metric: 'refunds_processed', period: 'L12' }, { metric: 'net_revenue', period: 'L12' },
      { metric: 'gross_margin', period: 'L12' }, { metric: 'gm_pct', period: 'L12' },
      { metric: 'orders', period: 'L12' }, { metric: 'units', period: 'L12' }, { metric: 'aov', period: 'L12' },
      { metric: 'return_rate', period: 'P12', label: 'Return rate (mature months)' },
      { metric: 'customers', period: 'L12' },
      { metric: 'net_sales', period: 'L12', filter: { channel: 'Web' } },
      { metric: 'net_sales', period: 'L12', filter: { category: 'Jackets' } },
    ],

    tables: {
      fact_order_line: { desc: 'One row per order line from web, app and stores.', grain: 'order line', columns: { order_id: 'Order number', line_id: 'Order line number (unique)', order_date: 'Date ordered', month: 'Order month (YYYY-MM)', channel: 'Web, App or Store', region: 'Where the sale happened: store region for store sales, customer home region online', store_id: 'Store, for store sales only', customer_id: 'Customer ID; empty for store walk-ins', segment: 'Loyalty, Standard or Walk-in', sku: 'Product code', category: 'Product category', qty: 'Units', gross_sales: 'List price × qty', discount: 'Promotion or markdown', net_sales: 'Gross sales − discount', cogs: 'Unit cost × qty' } },
      fact_return: { desc: 'One row per returned order line.', grain: 'returned line', columns: { return_id: 'Return number', line_id: 'Original order line', order_id: 'Original order', return_date: 'Date the item was received back', return_month: 'Month of return_date (finance basis)', month: 'Month of the original sale (cohort basis)', qty: 'Units returned', refund_amount: 'Refund paid', cogs_returned: 'Cost put back into stock (0 for defective items)', reason: 'Return reason' } },
      dim_product: { desc: 'Products: 240 items in 6 categories.', grain: 'product', columns: { sku: 'Product code', product_name: 'Name', category: 'Category', list_price: 'Current list price', unit_cost: 'Current unit cost', launched_month: 'Launch month' } },
      dim_store: { desc: 'The 6 stores (4 in the Mountain region, 2 in the West).', grain: 'store', columns: { store_id: 'Store code', store_name: 'Name', region: 'Region', opened_month: 'Opening month' } },
      dim_customer: { desc: 'Customers by ID only. Analytics never holds names or contact details.', grain: 'customer', columns: { customer_id: 'Customer ID', home_region: 'Region', loyalty_member: 'Yes or No', first_order_month: 'First order in the data (empty if none in the last 24 months)' } },
    },

    // The model behind the dashboards. Here: dbt marts in Snowflake with metrics defined once in SQL, read by Tableau.
    // In a Power BI kit this would be the semantic model with DAX measures; in Fabric, the semantic model on the Lakehouse.
    semantic: {
      tool: 'dbt marts in Snowflake, published to Tableau as one data source', language: 'SQL (Snowflake)',
      desc: 'Defined once in dbt, so the Trading, Returns and month-end views all use the same formulas.',
      tables: [
        { name: 'fact_order_line', role: 'fact', grain: 'order line', key: 'line_id', desc: 'Every line of every order: what was sold, where, at what price and cost.' },
        { name: 'fact_return', role: 'fact', grain: 'returned line', key: 'return_id', desc: 'Every returned line, with both the sale month and the return month.' },
        { name: 'dim_product', role: 'dimension', grain: 'product', key: 'sku', desc: 'Products, categories, prices and costs.' },
        { name: 'dim_store', role: 'dimension', grain: 'store', key: 'store_id', desc: 'The 6 stores.' },
        { name: 'dim_customer', role: 'dimension', grain: 'customer', key: 'customer_id', desc: 'Customers by ID, region and loyalty status.' },
      ],
      relationships: [
        { from: 'fact_order_line', fromCol: 'sku', to: 'dim_product', toCol: 'sku', card: 'many-to-one', active: true, note: 'Category and price for every line' },
        { from: 'fact_order_line', fromCol: 'store_id', to: 'dim_store', toCol: 'store_id', card: 'many-to-one', active: true, note: 'Store sales only; web and app lines have no store' },
        { from: 'fact_order_line', fromCol: 'customer_id', to: 'dim_customer', toCol: 'customer_id', card: 'many-to-one', active: true, note: 'Walk-in store sales have no customer' },
        { from: 'fact_return', fromCol: 'line_id', to: 'fact_order_line', toCol: 'line_id', card: 'many-to-one', active: true, note: 'Each return points to the line it refunds' },
      ],
      measures: [
        { metric: 'gross_sales', folder: 'Sales', expression: 'SUM(fact_order_line.gross_sales)' },
        { metric: 'discounts', folder: 'Sales', expression: 'SUM(fact_order_line.discount)' },
        { metric: 'net_sales', folder: 'Sales', expression: 'SUM(fact_order_line.net_sales)' },
        { metric: 'orders', folder: 'Sales', expression: 'COUNT(DISTINCT fact_order_line.order_id)' },
        { metric: 'units', folder: 'Sales', expression: 'SUM(fact_order_line.qty)' },
        { metric: 'aov', folder: 'Sales', expression: 'SUM(net_sales) / COUNT(DISTINCT order_id)' },
        { metric: 'discount_rate', folder: 'Sales', expression: 'SUM(discount) / SUM(gross_sales)' },
        { metric: 'customers', folder: 'Customers', expression: "COUNT(DISTINCT customer_id) WHERE customer_id IS NOT NULL" },
        { metric: 'refunds_processed', folder: 'Returns', expression: 'SUM(fact_return.refund_amount) by return_month' },
        { metric: 'refunds_by_sale_month', folder: 'Returns', expression: 'SUM(fact_return.refund_amount) by month (sale month)' },
        { metric: 'return_rate', folder: 'Returns', expression: 'SUM(refund_amount by sale month) / SUM(net_sales)' },
        { metric: 'net_revenue', folder: 'Finance', expression: '[Net sales] − [Refunds processed]' },
        { metric: 'cogs_net', folder: 'Finance', expression: 'SUM(fact_order_line.cogs) − SUM(fact_return.cogs_returned by return_month)' },
        { metric: 'gross_margin', folder: 'Finance', expression: '[Net revenue] − [Cost of goods sold (net of returns)]' },
        { metric: 'gm_pct', folder: 'Finance', expression: '[Gross margin] / [Net revenue]' },
      ],
    },

    // Guided tour: Next / Back through the preview. Bodies may use {{metric:...}} placeholders.
    tour: {
      title: 'Brightline preview tour',
      intro: 'You are the new Analytics Engineer at Brightline Outfitters. This preview shows the data platform you will run and the reports it feeds, on synthetic data. Net sales over the last 12 months: {{metric:net_sales}}.',
      steps: [
        { page: 'overview', sel: '.big-status', title: 'Start every day here', body: 'Did last night\'s pipeline run finish, and are any data quality warnings open? This is the first thing you check each morning.' },
        { page: 'overview', sel: '.grid.g4', title: 'The headline numbers', body: 'Net revenue, gross margin %, orders and average order value for the last 12 months, against the 12 months before. Click a card for its definition.' },
        { page: 'overview', sel: '.card', text: 'Needs attention', title: 'What needs a person', body: 'Open warnings, each with an owner. Two are planted on purpose so you learn to deal with them.' },
        { page: 'pipeline', sel: '.stagebar', title: 'The nightly pipeline', body: 'Fivetran loads the sources into Snowflake, dbt builds and tests the models, Tableau refreshes. Each box is one stage.' },
        { page: 'pipeline', sel: '.card', text: 'Run history', title: 'When a run fails', body: 'The 12 September run failed when the store system was down, and was rerun by hand. Click any run to read its log.' },
        { page: 'quality', sel: '.card', text: 'Rules', title: 'Data quality rules', body: 'dbt tests checked against the data. Warnings do not stop the pipeline, but someone must own each one.' },
        { page: 'quality', q: { d: 'rule:DQ-06' }, sel: '.drawer', title: 'Look at the failing rows', body: 'Refunds larger than what the customer paid: shipping refunded on the item line. The data is real; the coding is wrong.' },
        { page: 'lineage', q: { sel: 'fct_returns', d: 'node:fct_returns' }, sel: '.lineage-wrap', title: 'Trace a table', body: 'Orange feeds the selected table; blue is what breaks if it breaks. The panel shows the dbt code behind it.' },
        { page: 'semantic', sel: '.lineage-wrap', title: 'The model behind the dashboards', body: 'Two fact tables and three dimensions. Every dashboard reads this model, so a number is defined once.' },
        { page: 'semantic', sub: 'measures', sel: '.card', title: 'Every measure and its formula', body: 'Each KPI with its formula, description and current value. Click one for its history.' },
        { page: 'trading', sel: '.filters', title: 'A dashboard', body: 'The Monday trading view (built in Tableau in the real job). Change the period and filters, or click a bar to filter.' },
        { page: 'returns', sel: '.card', text: 'Return rate by sale month', title: 'A trap you will meet', body: 'September looks great at {{metric:return_rate:M}}, but its returns have not arrived yet. Mature months run at about {{metric:return_rate:P12}}.' },
        { page: 'close', sel: '.card', text: 'Sales and margin by category', title: 'Month end', body: 'The pack finance ties to the ledger. Refunds are counted in the month they were processed.' },
        { page: 'metrics', sel: '.card', title: 'One definition per number', body: 'Definitions, formulas, the date basis and the trap for every metric.' },
        { page: 'verify', sel: '.card', text: 'Answer key', title: 'Your answer key', body: 'Your real build must reproduce these figures. That is how you prove it is right.' },
        { page: 'business', sel: '.card', title: 'Now read', body: 'The Learn pages explain how Brightline makes money, your role and why numbers disagree. Then the glossary, then the quiz.' },
      ],
    },

    pages: [
      { id: 'overview', group: 'Platform', icon: '◎', title: 'Overview', type: 'overview', intro: 'The state of the data platform and the business this morning.', kpis: ['net_revenue', 'gm_pct', 'orders', 'aov'], charts: [{ kind: 'trend', title: 'Net sales and net revenue', metrics: ['net_sales', 'net_revenue'] }] },
      { id: 'pipeline', group: 'Platform', icon: '⇉', title: 'Pipeline monitor', type: 'pipeline', intro: 'The nightly Airflow run: Fivetran loads, dbt builds and tests, Tableau refreshes. Press "Run pipeline" to watch a run.' },
      { id: 'quality', group: 'Platform', icon: '✓', title: 'Data quality', type: 'quality', intro: 'dbt tests on the marts. Warnings do not stop the pipeline, but someone must own them.' },
      { id: 'lineage', group: 'Platform', icon: '⑂', title: 'Lineage', type: 'lineage', intro: 'Where every table and dashboard gets its data. Click a node to trace it upstream and downstream.', layers: ['Sources', 'Raw', 'Staging', 'Intermediate', 'Marts', 'Dashboards'] },
      { id: 'trading', group: 'Dashboards', icon: '▤', title: 'Trading', type: 'dashboard', look: 'Tableau', intro: 'The Monday trading meeting view. Click a bar to filter.', filters: ['channel', 'region', 'category', 'segment'], kpis: ['net_sales', 'orders', 'aov', 'discount_rate'], charts: [{ kind: 'trend', title: 'Net sales by month', metrics: ['net_sales'], wide: true }, { kind: 'bars', metric: 'net_sales', by: 'category' }, { kind: 'bars', metric: 'net_sales', by: 'channel' }, { kind: 'bars', metric: 'net_sales', by: 'region' }, { kind: 'bars', metric: 'aov', by: 'channel', title: 'Average order value by channel' }] },
      { id: 'returns', group: 'Dashboards', icon: '↺', title: 'Returns', type: 'dashboard', look: 'Tableau', intro: 'How much of what is sold comes back, and why the latest months look better than they are.', filters: ['channel', 'category'], kpis: ['return_rate', 'refunds_by_sale_month', 'refunds_processed'], charts: [{ kind: 'trend', title: 'Return rate by sale month', sub: 'The last two or three months are not finished: returns are still arriving', metrics: ['return_rate'], wide: true }, { kind: 'bars', metric: 'return_rate', by: 'category' }, { kind: 'bars', metric: 'return_rate', by: 'channel' }, { kind: 'note', title: 'Two refund figures, both correct', html: '<p>Refunds on items <b>sold</b> in the last 12 months: {{metric:refunds_by_sale_month}}. Refunds <b>processed</b> in the last 12 months: {{metric:refunds_processed}}. Merchandising uses the first to judge products. Finance uses the second, because that is when the money went out. Always say which one you are showing.</p>' }] },
      { id: 'close', group: 'Dashboards', icon: '☰', title: 'Month-end sales pack', type: 'dashboard', look: 'Snowflake → Excel', period: 'M', intro: 'The table finance ties to the general ledger at month end. Finance basis: refunds by return month.', filters: ['channel'], kpis: ['net_sales', 'refunds_processed', 'net_revenue', 'gm_pct'], charts: [{ kind: 'table', by: 'category', metrics: ['gross_sales', 'discounts', 'net_sales', 'refunds_processed', 'net_revenue', 'cogs_net', 'gross_margin', 'gm_pct'], wide: true, title: 'Sales and margin by category' }, { kind: 'table', by: 'region', metrics: ['net_sales', 'refunds_processed', 'net_revenue', 'gross_margin'], wide: true, title: 'By region' }] },
      { id: 'model', group: 'Data science view', icon: '◔', title: 'Return-risk model', type: 'model', model: 'return_risk', intro: 'What a data scientist would build on the same marts.' },
      { id: 'semantic', group: 'Data', icon: '⧉', title: 'Semantic model', type: 'semantic', intro: 'The model behind the dashboards: tables, relationships and every measure with its formula.' },
      { id: 'explorer', group: 'Data', icon: '⊞', title: 'Data explorer', type: 'explorer', intro: 'The marts your real build loads, with a column dictionary.' },
      { id: 'metrics', group: 'Data', icon: '∑', title: 'Metric dictionary', type: 'metrics', intro: 'Every number on these pages: definition, formula, basis and trap. Click a metric for its history.' },
      { id: 'verify', group: 'Data', icon: '⚑', title: 'Verification', type: 'checks', intro: 'Integrity checks on the practice data, and the answer key your real build must match.' },
      { id: 'business', group: 'Learn', icon: '◧', title: 'How Brightline makes money', type: 'learn', sections: ['business', 'stakeholders'] },
      { id: 'role', group: 'Learn', icon: '◨', title: 'Your role', type: 'learn', sections: ['day', 'month', 'first90'] },
      { id: 'confused', group: 'Learn', icon: '?', title: 'When numbers disagree', type: 'learn', sections: ['confused'] },
      { id: 'glossary', group: 'Learn', icon: 'Aa', title: 'Glossary', type: 'glossary' },
      { id: 'quiz', group: 'Learn', icon: '✎', title: 'Quiz', type: 'quiz', intro: 'Check you can explain the numbers, not just find them.' },
    ],
  };
})();
