/* Forward Deployed Engineer example: configuration.
 * Fictional employer Tallgrove AI, placed at the fictional retailer Brightline Outfitters.
 * This is a separate console. The original retail example in preview-template/ is unchanged.
 * The assistant is simulated by plain code (KIT.agent.decide). No AI model is called. */
(function () {
  const E = globalThis.ENGINE;
  const inMonths = (f, col) => { const s = new Set(f.months); return (r) => s.has(r[col]) && E.matchDims(r, f); };

  // ---------- assumptions, in one place ----------
  const assume = {
    limit: 100,            // dollars the assistant may refund without a person
    staffCost: 0.55,       // assumed staff cost, dollars per minute
    priceIn: 4, priceOut: 20, // assumed model price, dollars per million tokens
    passAccuracy: 0.85, passWrongApprove: 0.03, passWrongReject: 0.03,
    silentFrom: '2026-04-01', pilotFrom: '2026-06-01', fullFrom: '2026-08-01', pilotShare: 0.4,
    lateFrom: '2026-08-04', lateTo: '2026-08-10', lateArrived: '2026-08-13',
    renameDay: '2026-09-08', repeatDay: '2026-08-19',
    slowFrom: '2026-09-14', slowTo: '2026-09-16',
    plantedWorn: 6, plantedContact: 4,
  };

  // ---------- the simulated assistant ----------
  const policies = [
    { id: 'P1', from: '2024-01-01', to: '2025-11-01', days: 45, defective: 90, note: '45 days to return an item. 90 days if it is defective.' },
    { id: 'P2', from: '2025-11-01', to: '2026-06-01', days: 60, defective: 90, note: 'Extended for the holidays and kept until spring: 60 days. 90 days if defective.' },
    { id: 'P3', from: '2026-06-01', to: '9999-12-31', days: 30, defective: 90, note: 'Shortened to 30 days for new purchases. 90 days if defective.' },
  ];
  // wornMiss, defectMiss and slip are the share of cases this version misreads. They stand in for a real model's mistakes.
  const versions = [
    { id: 'v1.0', from: '2026-04-01', limit: 100, minConf: 0.7, dupCheck: false, missingToPerson: false, purchasePolicy: false, wornMiss: 0.45, defectMiss: 0.5, slip: 0.05, note: 'First version. Silent testing only.' },
    { id: 'v1.1', from: '2026-05-01', limit: 100, minConf: 0.7, dupCheck: true, missingToPerson: false, purchasePolicy: false, wornMiss: 0.35, defectMiss: 0.4, slip: 0.04, note: 'Checks whether the item was already refunded.' },
    { id: 'v1.2', from: '2026-05-27', limit: 100, minConf: 0.62, dupCheck: true, missingToPerson: true, purchasePolicy: false, wornMiss: 0.12, defectMiss: 0.1, slip: 0.01, note: 'Passes missing orders to a person. Reads messages better.' },
    { id: 'v1.3', from: '2026-06-22', limit: 100, minConf: 0.62, dupCheck: true, missingToPerson: true, purchasePolicy: true, wornMiss: 0.12, defectMiss: 0.1, slip: 0.01, note: 'Uses the policy on the purchase date.' },
    { id: 'v1.4', from: '2026-08-01', limit: 100, minConf: 0.6, dupCheck: true, missingToPerson: true, purchasePolicy: true, wornMiss: 0.05, defectMiss: 0.04, slip: 0.005, note: 'Reads worn and defective items better. Live now.' },
    { id: 'v1.5', from: '', limit: 250, minConf: 0.45, dupCheck: true, missingToPerson: true, purchasePolicy: true, wornMiss: 0.05, defectMiss: 0.04, slip: 0.005, note: 'Candidate. Higher refund limit and lower confidence level.' },
  ];
  const agent = {
    policies, versions,
    version: (id) => versions.find((v) => v.id === id),
    policyOn: (d) => policies.find((p) => d >= p.from && d < p.to),
    window: (p, defective) => (defective ? p.defective : p.days),
    /** The answer finance and customer service agreed for a case. */
    correct(c) {
      if (c.order_found !== 'Yes') return 'person';
      if (c.duplicate === 'Yes') return 'reject';
      if (c.worn === 'Yes') return 'person';
      if (c.days_since_purchase > agent.window(agent.policyOn(c.order_date), c.reason === 'Defective')) return 'reject';
      return c.amount > assume.limit ? 'person' : 'approve';
    },
    /** What one version of the assistant does with a case. o.orderDown: the order file had not arrived. */
    decide(c, v, o) {
      const luck = c.luck != null ? c.luck : c.sim_draw / 1000;
      const out = (decision, suggestion, why, extra) => Object.assign({ decision, suggestion, why: why || '' }, extra || {});
      if (c.order_found !== 'Yes' || (o && o.orderDown)) return v.missingToPerson ? out('person', '', 'Order not found', { orderMissing: true }) : out('reject', 'reject', '', { orderMissing: true, rule: 'No order found, so it refused' });
      const wornSeen = c.worn === 'Yes' && luck >= v.wornMiss;
      const defectSeen = c.reason === 'Defective' && luck >= v.defectMiss;
      const policy = agent.policyOn(v.purchasePolicy ? c.order_date : c.request_date), win = agent.window(policy, defectSeen);
      const info = { policy: policy.id, window: win };
      let s = 'approve', rule = `Inside the ${win}-day window of policy ${policy.id}`;
      if (v.dupCheck && c.duplicate === 'Yes') { s = 'reject'; rule = 'Already refunded'; }
      else if (c.days_since_purchase > win) { s = 'reject'; rule = `Outside the ${win}-day window of policy ${policy.id}`; }
      else if (wornSeen) { s = 'reject'; rule = 'The message says the item was used'; }
      else if (c.worn !== 'Yes' && luck < v.slip) { s = 'reject'; rule = 'Misread the message'; }
      info.rule = rule;
      if (c.clarity < v.minConf) return out('person', s, 'Unclear message', info);
      if (wornSeen && rule.startsWith('The message')) return out('person', s, 'Worn or used', info);
      if (s === 'approve' && c.amount > v.limit) return out('person', s, 'Over the limit', info);
      return out(s, s, '', info);
    },
    score(rows) {
      const no = rows.filter((r) => r.agreed_answer !== 'approve'), yes = rows.filter((r) => r.agreed_answer === 'approve');
      const nWrongApprove = no.filter((r) => r.decision === 'approve').length, nWrongReject = yes.filter((r) => r.decision === 'reject').length;
      const nMatch = rows.filter((r) => r.decision === r.agreed_answer).length;
      return { n: rows.length, nMatch, accuracy: E.div(nMatch, rows.length), nNo: no.length, nYes: yes.length, nWrongApprove, nWrongReject, wrongApprove: E.div(nWrongApprove, no.length), wrongReject: E.div(nWrongReject, yes.length), toPerson: E.div(rows.filter((r) => r.decision === 'person').length, rows.length) };
    },
    passes: (s) => s.accuracy >= assume.passAccuracy && s.wrongApprove <= assume.passWrongApprove && s.wrongReject <= assume.passWrongReject,
    messages: {
      'Size or fit': ['These run small on me. Can I send them back?', 'Too tight across the shoulders, I would like to return it.', 'Ordered two sizes to compare. Returning this one.'],
      'Changed mind': ['I do not need this any more. Tags are still on.', 'Found something else. How do I return it?', 'Bought it for a trip that was cancelled. Never opened.'],
      'Not as described': ['The colour is nothing like the photo.', 'The page said waterproof. The label says water resistant.'],
      Defective: ['The zip broke the second time I used it.', 'A seam has split and I have hardly used it.', 'It leaks. Clearly faulty.'],
      'Arrived late': ['It came after my trip, so I no longer need it.', 'Two weeks late. Please take it back.'],
      Other: ['It was a gift and they already have one.', 'I would like to return this please.'],
      worn: ['Wore these for a few weeks of hiking and they are not for me.', 'Used it on two trips, now I would like my money back.', 'Washed it a few times and it is not my style.'],
      duplicate: ['Where is my refund for this? Please send it.', 'I returned this already and want the refund.'],
      noOrder: ['I do not have the order number but I bought it online.', 'It was a present. I do not know which account was used.'],
    },
  };

  const live = (V) => V.fact_return_request.filter((r) => r.live === 'Yes');
  const doneIn = (V, f) => V.__all.fact_return_request.filter(inMonths(f, 'completed_month'));
  const refundsIn = (V, f) => V.__all.fact_return.filter(inMonths(f, 'return_month'));
  const tests = (V, f) => (f.version ? V.test_result : V.test_result.filter((r) => r.version === 'v1.4'));
  const minutesPer = (rows) => E.div(E.sum(rows, 'staff_minutes'), rows.length);

  const K = (globalThis.KIT = {
    assume, agent,
    meta: {
      product: 'Returns Assistant', company: 'Tallgrove AI at Brightline Outfitters', brandLetter: 'T',
      industry: 'software supplier working inside an outdoor clothing retail',
      role: 'Forward Deployed Engineer', roleFamily: 'ml-engineer',
      stack: { 'AI model': 'Hosted language model (simulated here)', 'Assistant code': 'Python', 'Customer data': 'Snowflake views', 'Store platform': 'Shopify', 'Step records': 'OpenTelemetry field names', 'Releases': 'GitHub Actions' },
      asOf: '2026-09-30', asOfMonth: '2026-09', seed: 20260930, version: '1.0',
      jobDescription: 'job-description/examples/forward-deployed-engineer-retail.md',
    },

    dims: {
      channel: { label: 'Channel', values: ['Web', 'App'] },
      category: { label: 'Category', values: ['Jackets', 'Footwear', 'Packs', 'Base layers', 'Camping', 'Accessories'] },
      stage: { label: 'Stage', values: ['Pilot', 'Full use'] },
      escalation_reason: { label: 'Reason passed on', values: ['Over the limit', 'Unclear message', 'Worn or used', 'Order not found', 'Customer appeal', 'System failure'] },
      system: { label: 'System', values: ['Orders (warehouse)', 'Returns policy', 'Refund history'] },
      version: { label: 'Version', values: versions.map((v) => v.id) },
      case_type: { label: 'Type of case', values: ['Ordinary, small', 'Over the refund limit', 'Outside the window', 'Already refunded', 'Worn or used', 'Defective, late', 'No matching order', 'Bought before a policy change'] },
    },

    metrics: {
      return_requests: { label: 'Return requests', fmt: 'num', good: 'down', owner: 'Customer service', definition: 'Requests from online customers to send an item back. Each request is counted once.', formula: 'COUNT(DISTINCT request_id)', basis: 'Month the request was made. All requests, whether or not the assistant handled them.', trap: 'Counting runs instead of requests. A retry is a second run, so the workload looks larger than it is.', calc: (V) => E.distinct(V.fact_return_request, 'request_id') },
      auto_resolution_rate: { label: 'Resolved without a person', fmt: 'pct', good: 'up', owner: 'Customer service', definition: 'Of the live requests given to the assistant, the share it decided with no person involved.', formula: 'requests decided with no person ÷ live requests given to the assistant', basis: 'Month of the request. Pilot and full use only.', trap: 'It says nothing about being right. An assistant that approves everything scores 100%. Show it beside the wrong approval and wrong rejection rates.', calc: (V) => { const r = live(V); return E.div(E.count(r, (x) => x.decided_by === 'Assistant'), r.length); } },
      escalation_rate: { label: 'Passed to a person', fmt: 'pct', good: 'down', owner: 'Customer service', definition: 'Of the live requests given to the assistant, the share passed to a person. Includes cases passed on because something failed.', formula: 'requests passed to a person ÷ live requests given to the assistant', basis: 'Month of the request. Pilot and full use only.', trap: 'Lower is not always better. A fall may mean the assistant has become overconfident. Split it by reason.', calc: (V, f) => { const r = f.escalation_reason ? live({ fact_return_request: V.__all.fact_return_request.filter((x) => new Set(f.months).has(x.month) && E.matchDims(Object.assign({}, x, { escalation_reason: f.escalation_reason }), f)) }) : live(V); return E.div(E.count(r, (x) => x.decided_by === 'Person' && (!f.escalation_reason || x.escalation_reason === f.escalation_reason)), r.length); } },
      override_rate: { label: 'Override rate', fmt: 'pct', good: 'down', owner: 'Customer service', definition: 'Of the cases a person reviewed where the assistant had made a suggestion, the share where the person decided differently.', formula: 'reviewed cases with a different decision ÷ reviewed cases with a suggestion', basis: 'Month of the review. Pilot and full use only.', trap: 'It is not the assistant\'s overall error rate. People review the harder cases. A rate near zero may also mean staff approve without reading.', calc: (V, f) => { const r = doneIn(V, f).filter((x) => x.live === 'Yes' && x.decided_by === 'Person' && x.suggestion); return E.div(E.count(r, (x) => x.final_decision !== x.suggestion), r.length); } },
      refund_overpaid: { label: 'Refunds overpaid', fmt: 'usd', good: 'down', owner: 'Finance', definition: 'Refund dollars paid above the correct amount. The correct amount comes from the order and the policy on the purchase date.', formula: 'SUM(MAX(refund_amount − correct_refund, 0))', basis: 'Month the refund was processed. Paid by staff or by the assistant.', trap: 'Taking underpaid refunds away from overpaid ones. Two mistakes then look like none. Refunds that include shipping also look overpaid.', calc: (V, f) => E.sum(refundsIn(V, f), (r) => Math.max(0, r.refund_amount - r.correct_refund)) },
      handling_minutes: { label: 'Staff minutes per request', fmt: 'dec', good: 'down', owner: 'Customer service', definition: 'Average staff working time on each completed request, including requests that needed none.', formula: 'SUM(staff_minutes) ÷ COUNT(completed requests)', basis: 'Month the request was completed.', trap: 'Averaging only the cases staff touched. Confusing working time with waiting time. Comparing a quiet month with a peak month.', calc: (V, f) => minutesPer(doneIn(V, f)) },
      cost_per_request: { label: 'Running cost per request', fmt: 'usd2', good: 'down', owner: 'Tallgrove deployment team', definition: 'Model cost for each live request the assistant handled, including retries.', formula: 'SUM(cost_cents) ÷ 100 ÷ COUNT(DISTINCT request_id)', basis: 'Month of the run. Pilot and full use only.', trap: 'Dividing by runs hides the cost of retries. It also leaves out staff time, set-up work and the subscription.', calc: (V) => { const r = V.fact_agent_run.filter((x) => x.live === 'Yes'); return E.div(E.sum(r, 'cost_cents') / 100, E.distinct(r, 'request_id')); } },
      p95_latency: { label: 'Response time, 95th percentile', fmt: 'sec', good: 'down', owner: 'Tallgrove deployment team', definition: 'The time within which 95% of the assistant\'s runs finish.', formula: '95th percentile of seconds, over individual runs', basis: 'Month the run started. Silent testing included.', trap: 'Quoting the average, which hides slow cases. Waiting for a person is not included.', calc: (V) => E.pctile(V.fact_agent_run.map((r) => r.seconds), 0.95) },
      tool_failure_rate: { label: 'System lookup failure rate', fmt: 'pct', good: 'down', owner: 'Brightline Data & Analytics, with Tallgrove', definition: 'Of the assistant\'s calls to other systems, the share that ended in an error.', formula: 'calls with an error ÷ all calls, counting each retry', basis: 'Month of the call.', trap: 'A lookup that works but returns nothing is not a failure. A late file shows up as "order not found", not as an error. Track empty results too.', calc: (V) => { const s = V.fact_agent_step.filter((x) => x.kind === 'tool'); return E.div(E.count(s, (x) => x.status === 'error'), s.length); } },
      decision_accuracy: { label: 'Decision accuracy (test)', fmt: 'pct', noDelta: true, good: 'up', owner: 'Customer service and finance, jointly', definition: 'Of the test cases, the share where the assistant\'s decision matched the agreed answer.', formula: 'matching decisions ÷ all test cases', basis: 'One version on one fixed set of test cases. The live version, v1.4, unless another is named. It does not depend on a month.', trap: 'A high score can hide a serious weakness if the test set is mostly easy cases.', calc: (V, f) => agent.score(tests(V, f)).accuracy },
      wrong_approval_rate: { label: 'Wrong approval rate (test)', fmt: 'pct', noDelta: true, good: 'down', owner: 'Finance', definition: 'Of the test cases that should not have been approved, the share the assistant approved.', formula: 'approved when it should not have been ÷ cases whose agreed answer is reject or person', basis: 'One version on one fixed test set.', trap: 'Dividing by all test cases makes the rate look much smaller. Zero on a small set does not prove it never happens.', calc: (V, f) => agent.score(tests(V, f)).wrongApprove },
      wrong_rejection_rate: { label: 'Wrong rejection rate (test)', fmt: 'pct', noDelta: true, good: 'down', owner: 'Customer service', definition: 'Of the test cases that should have been approved, the share the assistant rejected.', formula: 'rejected when it should have been approved ÷ cases whose agreed answer is approve', basis: 'One version on one fixed test set. A case passed to a person is not a wrong rejection.', trap: 'It is easy to miss. Finance notices money going out, but nobody may report a fair request that was refused.', calc: (V, f) => agent.score(tests(V, f)).wrongReject },
      net_benefit: { label: 'Net benefit (estimate)', fmt: 'usd', good: 'up', owner: 'Brightline sponsor and finance', definition: 'Estimated value of staff time saved, less the assistant\'s running cost.', formula: '(minutes per request before − after) × completed requests × assumed staff cost per minute − running cost', basis: `Months in full use. "Before" is the same month last year. Staff cost is assumed at $${assume.staffCost.toFixed(2)} a minute.`, trap: 'It is an estimate, not cash. It leaves out set-up cost, the subscription and refunds overpaid.', calc: (V, f) => netBenefit(V, f, assume.staffCost) },
      net_sales: { label: 'Net sales', fmt: 'money', good: 'up', owner: 'Finance', definition: 'What customers paid at checkout, before refunds. All channels. Same figure as in the retail example.', formula: 'SUM(fact_order_line.net_sales)', basis: 'Order month.', calc: (V) => E.sum(V.fact_order_line, 'net_sales') },
      refunds_processed: { label: 'Refunds processed', fmt: 'money', good: 'down', owner: 'Finance', definition: 'Refunds paid in the period, whatever month the item was sold in.', formula: 'SUM(fact_return.refund_amount) by return_month', basis: 'Return month.', trap: 'By sale month the figure is different. Finance uses the month the money went out.', calc: (V, f) => E.sum(refundsIn(V, f), 'refund_amount') },
      net_revenue: { label: 'Net revenue', fmt: 'money', good: 'up', owner: 'Finance', definition: 'Net sales less refunds processed in the same period.', formula: 'net_sales − refunds_processed', basis: 'Order month for sales, return month for refunds.', calc: (V, f) => E.sum(V.fact_order_line, 'net_sales') - E.sum(refundsIn(V, f), 'refund_amount') },
    },

    rules: [
      { id: 'DQ-01', name: 'request_id is unique', table: 'fact_return_request', kind: 'unique', severity: 'error', owner: 'Tallgrove', why: 'A repeated request would be decided twice.', setup: (D) => count(D.tables.fact_return_request, 'request_id'), test: (r, c) => c.get(r.request_id) === 1, sql: 'select request_id, count(*) from fact_return_request group by 1 having count(*) > 1' },
      { id: 'DQ-02', name: 'each refund key is paid once', table: 'fact_refund_attempt', kind: 'unique (paid rows)', severity: 'error', owner: 'Finance', why: 'Some payment calls are repeated after a timeout. The key makes sure the second one pays nothing.', setup: (D) => count(D.tables.fact_refund_attempt.filter((r) => r.result === 'paid'), 'refund_key'), test: (r, c) => c.get(r.refund_key) === 1, sql: "select refund_key, count(*) from fact_refund_attempt\nwhere result = 'paid' group by 1 having count(*) > 1" },
      { id: 'DQ-03', name: 'the assistant never paid above the limit', table: 'fact_return_request', kind: 'expression', severity: 'error', owner: 'Finance', why: `Code enforces the $${assume.limit} limit. The prompt does not.`, test: (r) => !(r.decided_by === 'Assistant' && r.final_decision === 'approve' && r.amount > assume.limit) },
      { id: 'DQ-04', name: 'policy version matches the purchase date', table: 'fact_return_request', kind: 'as-of join', severity: 'error', owner: 'Customer service', why: 'The policy on the purchase date decides, not today\'s policy.', test: (r) => !r.order_date || agent.policyOn(r.order_date).id === r.policy_version },
      { id: 'DQ-05', name: 'no phone number or email address in a message', table: 'fact_return_request', kind: 'pattern', severity: 'error', owner: 'Security', why: 'Contact details are removed before the assistant reads the message.', test: (r) => !/\d{3}[- .]\d{3,4}|@/.test(r.message) },
      { id: 'DQ-06', name: 'refund is not more than the line paid', table: 'fact_return', kind: 'expression', severity: 'warn', owner: 'Customer service', why: 'These refunds include shipping on the item line. Finance books shipping separately, so they look overpaid. The same rows are planted in the retail example.', setup: (D) => new Map(D.tables.fact_order_line.map((l) => [l.line_id, l])), test: (r, m) => { const l = m.get(r.line_id); return r.refund_amount <= (l.net_sales * r.qty) / l.qty + 0.01; }, sql: 'select r.* from fact_return r join fact_order_line l using (line_id)\nwhere r.refund_amount > l.net_sales * r.qty / l.qty + 0.01' },
      { id: 'DQ-07', name: 'worn items are decided by a person', table: 'fact_return_request', kind: 'expression', severity: 'warn', owner: 'Tallgrove', why: 'The warehouse found signs of use, but the assistant had read these as ordinary returns and paid them. Add them to the test cases.', test: (r) => !(r.worn === 'Yes' && r.live === 'Yes' && r.decided_by === 'Assistant') },
      { id: 'DQ-08', name: 'the order was found', table: 'fact_return_request', kind: 'empty lookup', severity: 'info', owner: 'Data & Analytics', why: 'The lookup worked but returned nothing. Some customers have no order number. Others were hit by the late files in August. This is not counted as a system failure, so watch it separately.', test: (r) => r.escalation_reason !== 'Order not found' },
      { id: 'DQ-09', name: 'contact details removed from the message', table: 'fact_return_request', kind: 'privacy', severity: 'info', owner: 'Security', why: 'The customer typed a phone number. It was removed before the assistant read the message.', test: (r) => r.contact_removed !== 'Yes' },
      { id: 'DQ-10', name: 'every return matches an order line', table: 'fact_return', kind: 'relationships', severity: 'error', owner: 'Brightline warehouse', why: 'A return with no order line has no price to refund.', setup: (D) => new Set(D.tables.fact_order_line.map((l) => l.line_id)), test: (r, s) => s.has(r.line_id) },
      { id: 'DQ-11', name: 'every failed step names its error', table: 'fact_agent_step', kind: 'expression', severity: 'error', owner: 'Tallgrove', why: 'Without the type of error, nobody can tell a slow system from a refused one.', test: (r) => r.status !== 'error' || !!r.error_type },
    ],

    checks: [
      { id: 'C01', name: 'Assistant plus staff-only requests equal all requests', run: (D) => { const r = D.tables.fact_return_request, a = r.filter((x) => x.live === 'Yes').length, b = r.filter((x) => x.live === 'No').length; return { pass: a + b === r.length && a > 0, detail: `${a} + ${b} = ${r.length}` }; } },
      { id: 'C02', name: 'Resolved without a person plus passed to a person equals 100%', run: () => { const f = L12(), s = E.metric('auto_resolution_rate', f) + E.metric('escalation_rate', f); return { pass: Math.abs(s - 1) < 1e-9, detail: E.fmt.pct(s) }; } },
      { id: 'C03', name: 'Reasons passed on add up to the escalation rate', run: () => { const f = L12(), t = E.metric('escalation_rate', f), s = K.dims.escalation_reason.values.reduce((a, v) => a + E.metric('escalation_rate', Object.assign({ escalation_reason: v }, f)), 0); return { pass: Math.abs(s - t) < 1e-9, detail: `${E.fmt.pct(s)} and ${E.fmt.pct(t)}` }; } },
      { id: 'C04', name: 'Every online return has one request, and every return links to a sale', run: (D) => { const n = D.tables.fact_return.filter((r) => (r.channel !== 'Store') !== !!r.request_id).length; return { pass: n === 0, detail: `${n} unmatched` }; } },
      { id: 'C05', name: 'Request, purchase and refund dates are in order', run: (D) => { const m = new Map(D.tables.fact_return.map((r) => [r.return_id, r.return_date])); const n = D.tables.fact_return_request.filter((r) => (r.order_date && r.order_date > r.request_date) || (r.return_id && m.get(r.return_id) < r.request_date) || r.completed_date > '2026-09-30').length; return { pass: n === 0, detail: `${n} out of order` }; } },
      { id: 'C06', name: 'The live version passes the test and the candidate does not', run: (D) => { const s = (v) => agent.score(D.tables.test_result.filter((t) => t.version === v)); return { pass: agent.passes(s('v1.4')) && !agent.passes(s('v1.5')), detail: `v1.4 ${E.fmt.pct(s('v1.4').accuracy)}, v1.5 wrong approvals ${E.fmt.pct(s('v1.5').wrongApprove)}` }; } },
      { id: 'C07', name: 'Policy history (M5): v1.2 passed the old test set and failed once older purchases were added', run: (D) => { const r = D.tables.test_result.filter((t) => t.version === 'v1.2'), a = agent.score(r.filter((t) => t.test_set === 'A')), b = agent.score(r); return { pass: agent.passes(a) && !agent.passes(b), detail: `wrong rejections ${E.fmt.pct(a.wrongReject)} on set A, ${E.fmt.pct(b.wrongReject)} with set B` }; } },
      { id: 'C08', name: 'June incident is present: fair requests refused under the wrong policy', run: (D) => { const n = K.incident.june(D).length; return { pass: n >= 5, detail: `${n} requests` }; } },
      { id: 'C09', name: 'August incident is present: order files late (M4, M7)', run: (D) => { const n = D.ops.lateIds.length, f = D.ops.feeds.orders.batches.filter((b) => b.arrived.startsWith(assume.lateArrived) && /^Late/.test(b.note)).length; return { pass: n >= 8 && f === 7, detail: `${f} late files, ${n} requests affected` }; } },
      { id: 'C10', name: 'Loading by highest date would miss the late files (M4)', run: (D) => { const n = D.ops.feeds.orders.naiveMissed; return { pass: n > 0, detail: `${n} order lines missed` }; } },
      { id: 'C11', name: 'One repeated file and one renamed column (M4, M8)', run: (D) => { const b = D.ops.feeds.orders.batches, d = b.filter((x) => x.duplicates > 0), r = b.filter((x) => x.drift); return { pass: d.length === 1 && r.length === 1, detail: `${d[0] && d[0].duplicates} repeated rows; ${r[0] && r[0].drift}` }; } },
      { id: 'C12', name: 'Planted counts: worn items paid, contact details, shipping refunds', run: (D) => { const w = D.tables.fact_return_request.filter((r) => r.worn === 'Yes' && r.decided_by === 'Assistant').length, c = D.tables.fact_return_request.filter((r) => r.contact_removed === 'Yes').length, s = E.runRules().find((r) => r.id === 'DQ-06').failed; return { pass: w === assume.plantedWorn && c === assume.plantedContact && s === 9, detail: `${w}, ${c} and ${s}` }; } },
      { id: 'C13', name: 'September incident is present: refund history slow, failures up (M7)', run: (D) => { const n = K.incident.september(D).length; return { pass: n >= 5, detail: `${n} requests passed on by a system failure` }; } },
      { id: 'C14', name: 'Median response time is not above the 95th percentile', run: (D) => { const s = D.tables.fact_agent_run.map((r) => r.seconds), a = E.pctile(s, 0.5), b = E.pctile(s, 0.95); return { pass: a <= b, detail: `${a.toFixed(1)} s and ${b.toFixed(1)} s` }; } },
      { id: 'C15', name: 'Resolved without a person is believable for a small refund limit (20% to 60%)', run: () => rng('auto_resolution_rate', 0.2, 0.6) },
      { id: 'C16', name: 'Staff minutes before launch are believable (8 to 16)', run: () => rng('handling_minutes', 8, 16, { months: E.periodMonths('P12') }) },
      { id: 'C17', name: 'Override rate is believable (3% to 30%)', run: () => rng('override_rate', 0.03, 0.3) },
      { id: 'C18', name: 'Running cost per request is believable ($0.01 to $0.20)', run: () => rng('cost_per_request', 0.01, 0.2) },
      { id: 'C19', name: 'Overpaid refunds are under 3% of refunds', run: () => { const f = L12(), v = E.div(E.metric('refund_overpaid', f), E.metric('refunds_processed', f)); return { pass: v > 0 && v < 0.03, detail: E.fmt.pct(v, 2) }; } },
    ],

    answerKey: [
      { metric: 'return_requests', period: 'L12' }, { metric: 'return_requests', period: 'M' },
      { metric: 'auto_resolution_rate', period: 'L12' }, { metric: 'escalation_rate', period: 'L12' },
      { metric: 'override_rate', period: 'L12' }, { metric: 'refund_overpaid', period: 'L12' },
      { metric: 'handling_minutes', period: 'M' }, { metric: 'handling_minutes', period: 'MLY', label: 'Staff minutes per request, a year earlier' },
      { metric: 'cost_per_request', period: 'L12' }, { metric: 'p95_latency', period: 'L12' }, { metric: 'tool_failure_rate', period: 'L12' },
      { metric: 'decision_accuracy', period: 'L12', label: 'Decision accuracy, v1.4', filter: { version: 'v1.4' } },
      { metric: 'wrong_approval_rate', period: 'L12', label: 'Wrong approval rate, v1.4', filter: { version: 'v1.4' } },
      { metric: 'wrong_rejection_rate', period: 'L12', label: 'Wrong rejection rate, v1.4', filter: { version: 'v1.4' } },
      { metric: 'net_benefit', period: 'L12' }, { metric: 'net_sales', period: 'L12' }, { metric: 'refunds_processed', period: 'L12' },
    ],
  });

  // ---------- small helpers used above ----------
  E.fmt.sec = (v) => (v == null || isNaN(v) ? '–' : `${Number(v).toFixed(1)} s`);
  E.pctile = (arr, p) => { if (!arr.length) return null; const s = [...arr].sort((a, b) => a - b); return s[Math.max(0, Math.ceil(p * s.length) - 1)]; };
  function count(rows, k) { const c = new Map(); for (const r of rows) c.set(r[k], (c.get(r[k]) || 0) + 1); return c; }
  function L12() { return { months: E.periodMonths('L12') }; }
  function rng(id, lo, hi, f) { const v = E.metric(id, f || L12()); return { pass: v >= lo && v <= hi, detail: E.metricFmt(id, v) }; }
  /** Compares each month in full use with the same month last year. */
  function netBenefit(V, f, rate) {
    const ms = f.months.filter((m) => m >= assume.fullFrom.slice(0, 7)); if (!ms.length) return null;
    let v = 0;
    for (const m of ms) {
      const g = Object.assign({}, f, { months: [m] }), before = minutesPer(doneIn(V, Object.assign({}, f, { months: [E.addMonths(m, -12)] }))), now = doneIn(V, g);
      if (before == null || !now.length) continue;
      const cost = E.sum(V.__all.fact_agent_run.filter((r) => r.month === m && r.live === 'Yes' && E.matchDims(r, f)), 'cost_cents') / 100;
      v += (before - minutesPer(now)) * now.length * rate - cost;
    }
    return v;
  }
  K.netBenefitAt = (rate, f) => netBenefit(E.view(f || L12()), f || L12(), rate);
  K.incident = {
    june: (D) => D.tables.fact_return_request.filter((r) => r.live === 'Yes' && r.version === 'v1.2' && r.escalation_reason === 'Customer appeal' && r.days_since_purchase > agent.window(agent.policyOn(r.request_date), r.reason === 'Defective')),
    september: (D) => D.tables.fact_return_request.filter((r) => r.live === 'Yes' && r.escalation_reason === 'System failure' && r.request_date >= assume.slowFrom && r.request_date <= assume.slowTo),
  };
})();

/* ---------- tables, model, access, tour and pages ---------- */
(function () {
  const K = globalThis.KIT, A = K.assume;
  Object.assign(K, {
    attention: () => [
      ['info', 'Version v1.5 is waiting for your answer', 'The product team wants a higher refund limit. Read the evidence, then decide.', '#/golive/3'],
      ['info', 'Three past incidents to practise on', 'Find the cause of each one. Not all of them are the AI.', '#/workbench/incidents'],
    ],

    tables: {
      fact_return_request: { desc: 'One row per request to send an item back, for online orders.', grain: 'return request', columns: { request_id: 'Request number', request_date: 'Date the customer asked', month: 'Month of request_date', completed_date: 'Date a decision was made', completed_month: 'Month of completed_date', channel: 'Web or App', region: 'Customer region', category: 'Product category', segment: 'Loyalty or Standard', order_id: 'Order number', line_id: 'Order line', return_id: 'Return received later, if any', order_date: 'Purchase date', days_since_purchase: 'Days from purchase to request', policy_version: 'Policy that applied on the purchase date', message: 'What the customer wrote, contact details removed', contact_removed: 'Yes if a phone number was removed', reason: 'Reason for the return', amount: 'Amount the customer paid for the item', order_found: 'No if the customer gave no usable order', worn: 'Yes if the item was used', duplicate: 'Yes if it was already refunded', clarity: 'How clear the message is, 0 to 1', sim_draw: 'Simulation only: decides whether a version misreads this case', stage: 'Before, Silent testing, Pilot or Full use', live: 'Yes if the assistant\'s answer was acted on', version: 'Assistant version', assistant_decision: 'What the assistant decided', suggestion: 'What it suggested to the reviewer', escalation_reason: 'Why a person decided it', decided_by: 'Assistant or Person', final_decision: 'What happened', agreed_answer: 'What the rules say should happen', staff_minutes: 'Staff working time' } },
      fact_agent_run: { desc: 'One row per attempt by the assistant at one request.', grain: 'run', columns: { run_id: 'Run number', request_id: 'Request', attempt: '1, or 2 for a retry', month: 'Month of the run', run_date: 'Date', started: 'Start time', channel: 'Web or App', stage: 'Silent testing, Pilot or Full use', live: 'Yes if the answer was acted on', version: 'Assistant version', status: 'completed or failed', decision: 'Decision proposed', seconds: 'Run time', input_tokens: 'Text sent to the model, in tokens (pieces of words)', output_tokens: 'Text the model wrote, in tokens', cost_cents: 'Model cost in US cents, at assumed prices' } },
      fact_agent_step: { desc: 'One row per step inside a run.', grain: 'step', columns: { run_id: 'Run', step_no: 'Order of the step', month: 'Month', step_date: 'Date', tool: 'What was called', kind: 'model, tool or code', system: 'System called', status: 'ok or error', error_type: 'Type of error', result: 'ok, or empty if nothing was found', seconds: 'Time taken' } },
      fact_refund_attempt: { desc: 'One row per payment call made by the assistant.', grain: 'payment call', columns: { attempt_id: 'Call number', refund_key: 'Unique key for the refund. The same key is never paid twice.', request_id: 'Request', month: 'Month', attempt_date: 'Date', amount: 'Amount', result: 'paid, or blocked because the key was already used' } },
      test_case: { desc: 'Test cases with answers agreed by customer service and finance.', grain: 'test case', columns: { case_id: 'Case number', test_set: 'A: the first cases. B: added after the June incident.', case_type: 'Type of case', message: 'What the customer wrote', order_found: 'Yes or No', order_date: 'Purchase date', request_date: 'Request date', days_since_purchase: 'Days between them', reason: 'Reason', worn: 'Yes or No', duplicate: 'Yes or No', amount: 'Amount paid', clarity: 'How clear the message is', sim_draw: 'Simulation only', agreed_answer: 'approve, reject or person' } },
      test_result: { desc: 'What each version decided for each test case.', grain: 'version and test case', columns: { version: 'Assistant version', case_id: 'Case', test_set: 'A or B', case_type: 'Type of case', decision: 'What the version decided', agreed_answer: 'The agreed answer', match: 'Yes or No' } },
      dim_policy: { desc: 'Every version of the returns policy, with the dates it applied.', grain: 'policy version', columns: { policy_version: 'Version', valid_from: 'First purchase date covered', valid_to: 'First purchase date no longer covered', window_days: 'Days allowed', defective_window_days: 'Days allowed for a defective item', summary: 'In words' } },
      fact_return: { desc: 'One row per item sent back. Same data as the retail example, plus two columns.', grain: 'returned line', columns: { return_id: 'Return number', line_id: 'Order line', order_id: 'Order', return_date: 'Date received and refunded', return_month: 'Month of return_date', month: 'Month of the sale', qty: 'Units', refund_amount: 'Refund paid', cogs_returned: 'Cost put back into stock', reason: 'Reason', request_id: 'Return request (online only)', correct_refund: 'What should have been paid' } },
      fact_order_line: { desc: 'One row per order line. Same data as the retail example.', grain: 'order line', columns: { order_id: 'Order', line_id: 'Order line', order_date: 'Purchase date', month: 'Order month', channel: 'Web, App or Store', region: 'Region', store_id: 'Store, for store sales', customer_id: 'Customer ID', segment: 'Loyalty, Standard or Walk-in', sku: 'Product', category: 'Category', qty: 'Units', gross_sales: 'Before discount', discount: 'Discount', net_sales: 'Amount paid', cogs: 'Cost' } },
      dim_product: { desc: 'Products.', grain: 'product', columns: { sku: 'Product code', product_name: 'Name', category: 'Category', list_price: 'List price', unit_cost: 'Unit cost', launched_month: 'Launch month' } },
      dim_store: { desc: 'Stores. Not used by the assistant.', grain: 'store', columns: { store_id: 'Store', store_name: 'Name', region: 'Region', opened_month: 'Opened' } },
      dim_customer: { desc: 'Customers by ID only. The assistant cannot read this table.', grain: 'customer', columns: { customer_id: 'Customer ID', home_region: 'Region', loyalty_member: 'Yes or No', first_order_month: 'First order' } },
    },

    semantic: {
      tool: 'SQL views', language: 'SQL', desc: 'Every figure in this console comes from these tables.',
      tables: [
        { name: 'fact_agent_step', role: 'fact', grain: 'step', key: 'run_id, step_no', desc: 'Every step the assistant took.' },
        { name: 'fact_agent_run', role: 'fact', grain: 'run', key: 'run_id', desc: 'Every attempt, with time and cost.' },
        { name: 'fact_return_request', role: 'fact', grain: 'return request', key: 'request_id', desc: 'Every request and its decision.' },
        { name: 'fact_order_line', role: 'fact', grain: 'order line', key: 'line_id', desc: 'What was sold.' },
        { name: 'fact_return', role: 'fact', grain: 'returned line', key: 'return_id', desc: 'What came back and what was refunded.' },
        { name: 'test_result', role: 'fact', grain: 'version and test case', key: 'version, case_id', desc: 'Test answers for each version.' },
        { name: 'dim_policy', role: 'dimension', grain: 'policy version', key: 'policy_version', desc: 'Policy history.' },
        { name: 'dim_product', role: 'dimension', grain: 'product', key: 'sku', desc: 'Products.' },
        { name: 'test_case', role: 'dimension', grain: 'test case', key: 'case_id', desc: 'Test cases and agreed answers.' },
      ],
      relationships: [
        { from: 'fact_agent_step', fromCol: 'run_id', to: 'fact_agent_run', toCol: 'run_id', card: 'many-to-one', active: true, note: 'A run has several steps' },
        { from: 'fact_agent_run', fromCol: 'request_id', to: 'fact_return_request', toCol: 'request_id', card: 'many-to-one', active: true, note: 'A retry is a second run of the same request' },
        { from: 'fact_return_request', fromCol: 'line_id', to: 'fact_order_line', toCol: 'line_id', card: 'many-to-one', active: true, note: 'The item the customer wants to return' },
        { from: 'fact_return_request', fromCol: 'policy_version', to: 'dim_policy', toCol: 'policy_version', card: 'many-to-one', active: true, note: 'The policy on the purchase date' },
        { from: 'fact_return', fromCol: 'line_id', to: 'fact_order_line', toCol: 'line_id', card: 'many-to-one', active: true, note: 'The sale being refunded' },
        { from: 'fact_order_line', fromCol: 'sku', to: 'dim_product', toCol: 'sku', card: 'many-to-one', active: true, note: 'The product' },
        { from: 'test_result', fromCol: 'case_id', to: 'test_case', toCol: 'case_id', card: 'many-to-one', active: true, note: 'The case that was tested' },
      ],
      measures: [
        { metric: 'return_requests', folder: 'Live', expression: 'count(distinct request_id)' },
        { metric: 'auto_resolution_rate', folder: 'Live', expression: "avg(case when decided_by = 'Assistant' then 1.0 else 0 end) where live = 'Yes'" },
        { metric: 'escalation_rate', folder: 'Live', expression: "avg(case when decided_by = 'Person' then 1.0 else 0 end) where live = 'Yes'" },
        { metric: 'override_rate', folder: 'Live', expression: "avg(case when final_decision <> suggestion then 1.0 else 0 end) where live = 'Yes' and decided_by = 'Person' and suggestion <> '', by completed_month" },
        { metric: 'handling_minutes', folder: 'Live', expression: 'sum(staff_minutes) / count(*), by completed_month' },
        { metric: 'cost_per_request', folder: 'Live', expression: "sum(cost_cents) / 100 / count(distinct request_id) where live = 'Yes'" },
        { metric: 'p95_latency', folder: 'Live', expression: 'quantile_disc(seconds, 0.95)' },
        { metric: 'tool_failure_rate', folder: 'Live', expression: "avg(case when status = 'error' then 1.0 else 0 end) where kind = 'tool'" },
        { metric: 'decision_accuracy', folder: 'Test', expression: "avg(case when match = 'Yes' then 1.0 else 0 end) where version = 'v1.4'" },
        { metric: 'wrong_approval_rate', folder: 'Test', expression: "avg(case when decision = 'approve' then 1.0 else 0 end) where agreed_answer <> 'approve' and version = 'v1.4'" },
        { metric: 'wrong_rejection_rate', folder: 'Test', expression: "avg(case when decision = 'reject' then 1.0 else 0 end) where agreed_answer = 'approve' and version = 'v1.4'" },
        { metric: 'refund_overpaid', folder: 'Money', expression: 'sum(greatest(refund_amount - correct_refund, 0)), by return_month' },
        { metric: 'net_benefit', folder: 'Money', expression: `sum over months of (minutes last year - minutes now) * requests * ${A.staffCost} - running cost` },
        { metric: 'net_sales', folder: 'Context', expression: 'sum(net_sales)' },
        { metric: 'refunds_processed', folder: 'Context', expression: 'sum(refund_amount), by return_month' },
        { metric: 'net_revenue', folder: 'Context', expression: '[Net sales] - [Refunds processed]' },
      ],
    },

    access: {
      tool: 'Snowflake roles and views',
      desc: 'The assistant reads four narrow views and nothing else. It proposes decisions. Separate code, with its own permission, pays refunds. These results are simulated for practice.',
      code: "-- One role per job. The assistant never gets a table, only a view.\ncreate role returns_assistant_read;\ngrant usage  on schema assistant                to role returns_assistant_read;\ngrant select on view   assistant.order_view     to role returns_assistant_read;\ngrant select on view   assistant.refund_history to role returns_assistant_read;\ngrant select on view   assistant.policy_lookup  to role returns_assistant_read;\ngrant select on view   assistant.clean_message  to role returns_assistant_read;\n-- No grant on customer tables. No insert, update or delete anywhere.",
      roles: [
        { role: 'returns_assistant_read', who: 'The assistant', scope: 'Reads four views: orders, refund history, policy, clean messages. No contact details.' },
        { role: 'refund_service_write', who: 'The refund code, not the AI model', scope: `Pays a refund of up to $${A.limit}, once for each refund key.` },
        { role: 'service_agent', who: 'Customer service staff', scope: 'Approves or changes any decision. Sees the customer in the help desk.' },
        { role: 'fde_support', who: 'You', scope: 'Reads step records and test results. No customer contact details. Ends when the project ends.' },
        { role: 'finance_read', who: 'Finance', scope: 'Reads refunds and payment calls.' },
      ],
      tests: [
        { user: 'assistant', role: 'returns_assistant_read', expect: 'Orders, by ID', status: 'pass', note: 'Needed to check the purchase date and amount.' },
        { user: 'assistant', role: 'returns_assistant_read', expect: 'Refused: customer contact details', status: 'pass', note: 'It never needs them.' },
        { user: 'assistant', role: 'returns_assistant_read', expect: 'Refused: change an order', status: 'pass', note: 'Read only.' },
        { user: 'assistant', role: 'returns_assistant_read', expect: 'Refused: pay a refund directly', status: 'pass', note: 'Only the refund code can pay, and only below the limit.' },
        { user: 'finance', role: 'finance_read', expect: 'All refunds processed, last 12 months', metric: 'refunds_processed', status: 'pass', note: 'Must match the ledger.' },
        { user: 'you', role: 'fde_support', expect: 'All return requests, last 12 months', metric: 'return_requests', status: 'pass', note: 'IDs and decisions, with contact details already removed.' },
        { user: 'you', role: 'fde_support', expect: 'Refused: customer contact details', status: 'pass', note: 'You do not need them either.' },
      ],
    },

    tour: {
      title: 'Your first day at Brightline',
      intro: 'You are a Forward Deployed Engineer. Tallgrove AI pays you. You sit with its customer, Brightline Outfitters, and make a returns assistant work there. All data is made up, and no real AI is called.',
      steps: [
        { page: 'overview', sel: '.big-status', title: 'Start here each morning', body: 'Did last night\'s files arrive? Is anything waiting for a person?' },
        { page: 'overview', sel: '.grid.g4', title: 'Four headline numbers', body: '{{metric:auto_resolution_rate}} of live requests needed no person. That says nothing about whether the answers were right, so test accuracy sits beside it.' },
        { page: 'discovery', sel: '.tabs', title: 'First, find the real problem', body: 'Interview people, then decide what needs AI and what does not. You also practise saying no.' },
        { page: 'discovery', sub: 'needai', sel: '.card', title: 'Does this need AI?', body: 'Sort each part of the problem. Several parts need a simple rule, a report or a data fix.' },
        { page: 'integrations', sel: '.lineage-wrap', title: 'Connect the systems', body: 'Four customer systems feed four narrow views. The assistant can read only those views.' },
        { page: 'feeds', sel: '.card', text: 'Files received', title: 'Files come late, twice, or changed', body: 'All three happened. The August files that came late looked like an AI failure.' },
        { page: 'workbench', sel: '.card', text: 'Pick a request', title: 'Watch the assistant think', body: 'Choose a request and see every step: what it read, what it looked up and why it decided.' },
        { page: 'workbench', sel: '.card', text: 'Same request, every version', title: 'Same request, every version', body: 'Run one request through all six versions. This is how you see whether a fix worked.' },
        { page: 'workbench', sub: 'incidents', sel: '.tabs', title: 'Something went wrong', body: 'Three real-looking incidents. Open the evidence first, then name the cause.' },
        { page: 'workbench', sub: 'safety', sel: '.card', title: 'Try to break it', body: 'Ask for too much money, pay twice, or slip an instruction into a message. Code stops you, not the prompt.' },
        { page: 'quality', sel: '.card', text: 'Scores by version', title: 'Is it good enough?', body: 'The live version is right on {{metric:decision_accuracy}} of test cases. Compare all six versions with the pass marks.' },
        { page: 'quality', sub: 'tune', sel: '.card', title: 'Move the limits', body: 'Raise the refund limit and watch wrong approvals. Every setting is a trade.' },
        { page: 'golive', sel: '.card', title: 'Go or no-go', body: 'Three launch decisions. You see the evidence, then you decide.' },
        { page: 'live', sel: '.filters', title: 'After launch', body: 'Quality, speed and failures by month. Look for sudden changes.' },
        { page: 'value', sel: '.card', title: 'Was it worth it?', body: 'The estimate is {{metric:net_benefit}} for two months of full use, before the subscription. Change the assumptions and see if the answer holds.' },
        { page: 'field', sel: '.card', title: 'Bring lessons home', body: 'What you learned at one customer should make the next launch easier.' },
        { page: 'business', sel: '.card', title: 'Now read', body: 'The Learn pages explain both companies, your role and why numbers disagree. Finish with the quiz.' },
      ],
    },

    pages: [
      { id: 'overview', group: 'Today', icon: '◎', title: 'Today', type: 'overview', intro: 'The assistant and its data this morning.', kpis: ['return_requests', 'auto_resolution_rate', 'decision_accuracy', 'handling_minutes'], charts: [{ kind: 'trend', title: 'Staff minutes per request', sub: 'By month completed. The assistant started real decisions in June 2026 and took all online requests from August.', metrics: ['handling_minutes'] }] },
      { id: 'discovery', group: '1. Discover', icon: '?', title: 'Discovery room', type: 'discovery', intro: 'Brightline asked for "AI for returns". Find out what they really need.' },
      { id: 'integrations', group: '2. Connect', icon: '⑂', title: 'Integrations', type: 'lineage', intro: 'How customer systems reach the assistant, and where its answers go. Click a box to trace it.', colW: 184, nodeW: 152, layers: ['Customer systems', 'Checks', 'Readable views', 'Assistant', 'Limits', 'Results'] },
      { id: 'feeds', group: '2. Connect', icon: '⇣', title: 'Data feeds', type: 'feeds', feed: 'orders', intro: 'Daily order files from the store platform. Three things went wrong here.',
        notes: '<h4>Three habits</h4><ul><li><b>Load by file name, not by highest date.</b> Late files carry older dates. A loader that keeps only newer dates would skip them.</li><li><b>Skip what you have already loaded.</b> A repeated file must not change any total.</li><li><b>Stop on a column you do not know.</b> Do not guess, and do not fill the gap with zeros.</li></ul>',
        codeTitle: 'Load logic', code: "for file in sorted(incoming_files):\n    if file.name in load_record:            # already loaded: skip\n        continue\n    columns = apply_reviewed_mapping(file.columns)\n    if columns != contract.columns:          # unknown or missing column: stop\n        raise ContractError(file.name, columns)\n    upsert(file.rows, key='line_id')          # a repeated row changes nothing\n    load_record.add(file.name)" },
      { id: 'pipeline', group: '2. Connect', icon: '⇉', title: 'Nightly load', type: 'pipeline', intro: 'Seven steps, every morning, before staff start work. Press "Run pipeline" to watch one.' },
      { id: 'access', group: '2. Connect', icon: '⚿', title: 'Access', type: 'access', intro: 'Ask for the least you need. It is safer, and security says yes sooner.' },
      { id: 'workbench', group: '3. Build', icon: '⚙', title: 'Agent workbench', type: 'workbench', intro: 'Open one request and see exactly what the assistant did. The assistant is simulated: no AI model is called.' },
      { id: 'quality', group: '4. Test and launch', icon: '✓', title: 'Quality lab', type: 'qualitylab', intro: `Test cases with agreed answers. Pass marks: accuracy at least ${Math.round(A.passAccuracy * 100)}%, wrong approvals and wrong rejections at most ${Math.round(A.passWrongApprove * 100)}% each.` },
      { id: 'golive', group: '4. Test and launch', icon: '⚖', title: 'Go or no-go', type: 'gonogo', intro: 'Three decisions, in date order. Read the evidence before you choose.' },
      { id: 'releases', group: '4. Test and launch', icon: '⇪', title: 'Releases', type: 'release', intro: 'Six versions. Each one reran the test cases before anyone could use it.',
        notes: '<h4>To undo a release</h4><p>Switch the live version back to the previous one. Nothing is rebuilt. Practise it before you need it.</p>', workflowTitle: 'Checks that run on every change (untested example)',
        workflow: "name: assistant-checks\non: [pull_request]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with: { node-version: '22' }\n      - uses: actions/setup-python@v5\n        with: { python-version: '3.12' }\n      - run: pip install duckdb\n      - run: node tools/export-kit.js examples/forward-deployed-engineer-demo/preview\n      - run: python examples/forward-deployed-engineer-demo/build/build.py --env test --candidate v1.4\n      - run: node tools/compare-totals.js examples/forward-deployed-engineer-demo/expected-totals.json examples/forward-deployed-engineer-demo/build/out/test/actuals.json\n      - run: python examples/forward-deployed-engineer-demo/build/release.py promote" },
      { id: 'live', group: '5. Run', icon: '▤', title: 'Live operations', type: 'dashboard', intro: 'What the assistant did with real requests. Real decisions began in June 2026.', filters: ['channel'], kpis: ['auto_resolution_rate', 'escalation_rate', 'override_rate', 'p95_latency', 'cost_per_request'], charts: [
        { kind: 'trend', title: 'Resolved without a person', sub: 'By month of request. Never read this without the test scores.', metrics: ['auto_resolution_rate'], months: 4 },
        { kind: 'bars', metric: 'escalation_rate', by: 'escalation_reason', title: 'Why requests went to a person', sub: 'Share of live requests given to the assistant' },
        { kind: 'trend', title: 'Response time, 95th percentile', sub: 'September jumped. See the incident in the Agent workbench.', metrics: ['p95_latency'], months: 6 },
        { kind: 'bars', metric: 'tool_failure_rate', by: 'system', title: 'Lookup failures by system', sub: 'Both channels together' }] },
      { id: 'dataquality', group: '5. Run', icon: '☑', title: 'Data quality', type: 'quality', intro: 'Rules on the data behind the assistant. Each warning has an owner.' },
      { id: 'value', group: '5. Run', icon: '$', title: 'Business value', type: 'value', intro: 'What the sponsor will ask: was it worth it? This is an estimate, not cash.' },
      { id: 'field', group: '6. Hand over', icon: '✉', title: 'Field notes', type: 'learn', sections: ['field', 'incidentnote', 'handover'], intro: 'What to take back to your own product team, and what to leave with the customer.' },
      { id: 'semantic', group: 'Data', icon: '⧉', title: 'Data model', type: 'semantic', intro: 'The tables behind this console, and every measure with its formula.' },
      { id: 'explorer', group: 'Data', icon: '⊞', title: 'Data explorer', type: 'explorer', intro: 'Browse every table.' },
      { id: 'metrics', group: 'Data', icon: '∑', title: 'Metric dictionary', type: 'metrics', intro: 'What each number means, and how it can mislead.' },
      { id: 'verify', group: 'Data', icon: '⚑', title: 'Verification', type: 'checks', intro: 'Proof that the practice data holds together, and the figures a real build must match.' },
      { id: 'business', group: 'Learn', icon: '◧', title: 'How the two companies work', type: 'learn', sections: ['business', 'stakeholders'] },
      { id: 'role', group: 'Learn', icon: '◨', title: 'Your role', type: 'learn', sections: ['role', 'week', 'first90'] },
      { id: 'confused', group: 'Learn', icon: '≠', title: 'When numbers disagree', type: 'learn', sections: ['confused'] },
      { id: 'glossary', group: 'Learn', icon: 'Aa', title: 'Glossary', type: 'glossary' },
      { id: 'quiz', group: 'Learn', icon: '✎', title: 'Quiz', type: 'quiz', intro: 'Can you explain the numbers, not just find them?' },
    ],
  });
})();
