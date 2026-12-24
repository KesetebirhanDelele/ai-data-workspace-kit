/* Views: Platform overview, Pipeline monitor, Data quality */
(function () {
  const C = globalThis.C360, O = C.ops, U = globalThis.UI, App = U.App, esc = U.esc;
  const AM = C.ASOF_M;
  const V = (globalThis.V = {});
  U.pmpm = (n) => (n == null ? '–' : '$' + Math.round(n).toLocaleString('en-US'));
  U.d1 = (n) => (n == null ? '–' : n.toFixed(1));

  // ---------- shared helpers ----------
  V.kpi = ({ label, value, delta, spark, go, sub, color, tip }) => `<div class="card kpi"${go ? ` data-go="${go}"` : ''}${tip ? ` data-tip="${esc(tip)}"` : ''}><div class="l">${label}</div><div class="v"${color ? ` style="color:${color}"` : ''}>${value}</div><div class="d">${delta || ''}${sub ? `<span>${sub}</span>` : ''}${spark ? `<span style="margin-left:auto">${spark}</span>` : ''}</div></div>`;
  V.monthKpis = function (k, f = {}) {
    const cur = C.agg({ ...f, m0: k, m1: k }), prev = C.agg({ ...f, m0: k - 1, m1: k - 1 }), py = C.agg({ ...f, m0: k - 12, m1: k - 12 });
    const s = C.series({ ...f, m0: k - 12, m1: k });
    return { cur, prev, py, s };
  };
  V.card = (title, sub, body, extra = '') => `<div class="card ${extra}"><h3>${title}</h3>${sub ? `<div class="sub">${sub}</div>` : ''}${body}</div>`;
  V.page = (title, desc, right = '') => { const v = App.ctx && App.ctx.view; const learn = v && v !== 'learn' ? `<a class="btn" href="#/learn?page=${v}">About this page</a>` : ''; return `<div class="ph"><div><h1>${title}</h1>${desc ? `<p>${desc}</p>` : ''}</div><span class="sp"></span>${learn}${right}</div>`; };
  V.alerts = function () {
    const out = [], L = O.latest();
    const ws = L.stages.filter((s) => s.status === 'warning' || s.status === 'failed');
    ws.forEach((s) => out.push({ lvl: s.status === 'failed' ? 'crit' : 'warn', t: `Run ${L.id.slice(4, 12)}: ${s.name}`, d: s.msg, go: `#/pipeline/run/${L.id}?stage=${s.id}` }));
    O.rules.filter((r) => r.status === 'warn' || r.status === 'fail').forEach((r) => out.push({ lvl: r.status === 'fail' ? 'crit' : 'warn', t: `${r.id} · ${r.name}`, d: `${U.num(r.failed)} of ${U.num(r.checked)} records failed (${U.pct(r.rate, 2)} pass, threshold ${U.pct(r.thr, 2)}). Action: ${r.action}.`, go: `#/quality/rules?d=rule:${r.id}` }));
    const lp = C.agg({ m0: AM - 11, m1: AM }, 'l');
    for (const [p, a] of lp) if (a.mlr > 0.9) out.push({ lvl: 'warn', t: `${C.LOBS[p].name}: rolling-12M MLR ${U.pct(a.mlr)}`, d: 'Above the 90% medical-cost trigger. Drill into regions, age bands and service categories driving it.', go: `#/analytics?lob=${C.LOBS[p].id}` });
    const inv = C.inventory(AM), over30 = inv.filter((x) => x.age > 30);
    if (over30.length) out.push({ lvl: 'warn', t: `${U.num(over30.length)} pended claims are past 30 days`, d: `${U.money(over30.reduce((a, r) => a + r.reserve, 0))} of reserve at risk of prompt-pay interest. Largest groups are in ${C.mLabel(AM)} inventory.`, go: `#/reporting/${C.mKey(AM)}?tab=inventory` });
    const big = C.claims.filter((c) => C.monthOfDay(c.rec) === AM && C.incTo(c, C.ASOF_DAY) >= 150000);
    if (big.length) out.push({ lvl: 'info', t: `${big.length} large claim${big.length > 1 ? 's' : ''} (≥ $150K incurred) received in ${C.mLabel(AM)}`, d: 'Large-claim notification threshold: refer to case management and the stop-loss carrier.', go: `#/analytics?d=clm:${big[0].idx}` });
    const b = O.rpt[O.rpt.length - 1];
    out.push({ lvl: 'info', t: `${b.id} close pack ${b.current.status.toLowerCase()} · due ${C.fmtDay(b.due)}`, d: `Version v${b.current.v}; ${O.TODAY <= b.due ? b.due - O.TODAY + ' days remaining' : 'overdue'} to submit to Finance and Actuarial.`, go: `#/reporting/${C.mKey(AM)}` });
    return out;
  };
  App.alertCount = () => V.alerts().filter((a) => a.lvl !== 'info').length;
  V.alertHTML = (a) => `<div class="alert ${a.lvl}" data-go="${a.go}"><div class="ic">${{ crit: '✕', warn: '!', info: 'i', ok: '✓' }[a.lvl]}</div><div><b>${esc(a.t)}</b><span>${esc(a.d)}</span></div></div>`;

  V.stageStrip = (run, opts = {}) => `<div class="stagebar">${run.stages.map((s, i) => {
    let st = s.status, sub = s.status === 'skipped' ? 'skipped' : U.dur(s.dur);
    if (opts.sim) { if (i > opts.sim.step) { st = 'pending'; sub = 'queued'; } else if (i === opts.sim.step) { st = 'running'; sub = 'running…'; } }
    return `<div class="stg ${st}"${opts.link ? ` data-go="${opts.link(s)}"` : ''}><b>${esc(s.name.replace('Ingest · ', '↳ '))}</b>${sub}${s.rowsOut && st === s.status ? ` · ${U.num(s.rowsOut)}` : ''}</div>`;
  }).join('')}</div>`;
  V.STAGE_NODE = { ing_enr: 'src_enr', ing_prem: 'src_bill', ing_clm: 'src_clm', ing_rx: 'src_rx', ing_ref: 'src_ref', raw: 'raw_mem', dq: 'dq_gate', stg: 'stg_mem', xfm: 'int_mm', mdl: 'fct_mm', rec: 'mart_kpi', rpt: 'mart_roster', pbi: 'con_pbi_ds' };

  // ======================= OVERVIEW =======================
  App.views.overview = {
    render() {
      const L = O.latest();
      const st = L.status === 'failed' ? 'fail' : L.status === 'warning' ? 'warn' : 'ok';
      const bdx = O.rpt[O.rpt.length - 1];
      const k = V.monthKpis(AM);
      const kp = (key, inv, extra = {}) => ({ delta: U.delta(k.cur[key], k.prev[key], { invert: inv, ...extra }), sub: `YoY ${U.delta(k.cur[key], k.py[key], { invert: inv, ...extra }) || '–'}`, spark: U.spark(k.s.map((x) => x[key])) });
      const go = `#/reporting/${C.mKey(AM)}`;
      const lrS = C.series({ m0: AM - 23, m1: AM });
      const hist = O.runs.slice(-30);
      const succ = O.runs.filter((r) => r.status !== 'failed').length / O.runs.length;
      const ops = (key, inv, o = {}) => ({ delta: U.delta(k.cur[key], k.prev[key], { invert: inv, ...o }), sub: `YoY ${U.delta(k.cur[key], k.py[key], { invert: inv, ...o }) || '–'}` });
      const inv = C.inventory(AM);
      return `
      ${V.page('Platform overview', 'Health of the data product behind the dashboards: ingestion → quality gate → model → close pack (roster, claims register, inventory, lag triangles, MLR) → BI.')}
      <div class="big-status"><div class="ring ${st}">${st === 'ok' ? '✓' : st === 'warn' ? '!' : '✕'}</div>
        <div><h2>${L.status === 'success' ? 'Pipeline healthy' : L.status === 'warning' ? 'Pipeline healthy — with warnings' : 'Pipeline failed'}</h2><div class="muted">Latest run <a href="#/pipeline/run/${L.id}">${L.id}</a> · ${esc(L.trigger)} · ${U.dur(L.dur)}</div></div>
        <div class="meta"><div>Last refresh<b>${C.fmtDay(L.day)} ${O.hms(L.end).slice(0, 5)} UTC</b></div><div>Latest reporting month<b>${C.mLabel(AM)}</b></div><div>Records processed<b>${U.num(L.rowsTotal)}</b></div><div>Rejected / quarantined<b>${U.num(L.rejected)}</b></div><div>DQ score<b>${U.pct(O.score, 2)}</b></div><div>30-day success<b>${U.pct(succ, 1)}</b></div></div></div>
      <div class="grid g5" style="margin-top:16px">
        ${V.kpi({ label: `Premium revenue · ${C.mShort(AM)}`, value: U.money(k.cur.prem), ...kp('prem'), go })}
        ${V.kpi({ label: 'Members (member months)', value: U.num(k.cur.mm), ...kp('mm'), go, tip: 'Members with coverage in the month' })}
        ${V.kpi({ label: 'Paid claims', value: U.money(k.cur.paid), ...kp('paid', true), sub: `${U.pct(k.cur.paid / k.cur.incd, 1)} of incurred`, tip: 'Paid to date on claims received in the period. Always a part of incurred: incurred = paid + outstanding.', go })}
        ${V.kpi({ label: 'Incurred claims', value: U.money(k.cur.incd), ...kp('incd', true), sub: `paid + ${U.money(k.cur.pend)} outstanding`, tip: 'Claims received in the period, valued at the as-of date: paid to date + outstanding (pended reserve). Excludes IBNR.', go })}
        ${V.kpi({ label: 'Medical loss ratio', value: U.pct(k.cur.mlr), color: U.mlrColor(k.cur.mlr), delta: U.delta(k.cur.mlr, k.prev.mlr, { pts: true, invert: true }), sub: `YoY ${U.delta(k.cur.mlr, k.py.mlr, { pts: true, invert: true }) || '–'}`, spark: U.spark(k.s.map((x) => x.mlr), U.mlrColor(k.cur.mlr)), go, tip: 'Reported basis: incurred ÷ premium net of taxes & fees, excluding IBNR' })}
      </div>
      <div class="grid g5" style="margin-top:12px">
        ${V.kpi({ label: 'Claims received', value: U.num(k.cur.nc), ...ops('nc'), go: `#/analytics?m0=${C.mKey(AM)}&m1=${C.mKey(AM)}` })}
        ${V.kpi({ label: 'Auto-adjudication', value: U.pct(k.cur.autoRate), ...ops('autoRate', false, { pts: true }), go: `#/reporting/${C.mKey(AM)}?tab=inventory` })}
        ${V.kpi({ label: 'Denial rate', value: U.pct(k.cur.denRate), ...ops('denRate', true, { pts: true }), go: `#/reporting/${C.mKey(AM)}?tab=inventory` })}
        ${V.kpi({ label: 'Avg turnaround', value: `${U.d1(k.cur.tatAvg)} days`, ...ops('tatAvg', true), tip: 'Receipt to adjudication' })}
        ${V.kpi({ label: 'Pended inventory', value: U.num(inv.length), sub: `${U.money(inv.reduce((a, r) => a + r.reserve, 0))} reserve · ${inv.filter((r) => r.age > 30).length} past 30d`, go: `#/reporting/${C.mKey(AM)}?tab=inventory` })}
      </div>
      <div class="grid g21" style="margin-top:16px">
        ${V.card('Latest pipeline run', `${C.fmtDay(L.day)} · started ${O.hms(L.start)} UTC · click a stage for rows, rejects and logs`, V.stageStrip(L, { link: (s) => `#/pipeline/run/${L.id}?stage=${s.id}` }) + `<div class="row" style="margin-top:16px;font-size:13px;gap:8px"><b>${U.num(L.rowsTotal)}</b> rows landed <span class="muted">→</span> <b style="color:var(--crit-ink)">${U.num(L.rejected)}</b> rejected / quarantined <span class="muted">→</span> <b>${U.num(L.rowsTotal - L.rejected)}</b> loaded to model <span class="muted">→</span> reports & Power BI refreshed</div><div class="muted" style="margin-top:8px;font-size:12.5px">Next scheduled run: ${C.fmtDay(O.TODAY + 1)} 02:00 UTC · Next month-end close: ${C.fmtDay(C.MONTHS[46].start + 2)}</div>`)}
        ${V.card('Attention', 'Open alerts & control exceptions', `<div class="stack">${V.alerts().slice(0, 4).map(V.alertHTML).join('')}</div>`)}
      </div>
      <div class="grid g2" style="margin-top:16px">
        ${V.card('Run history — last 30 runs', 'Bar height = duration; colour = outcome. Click a run.', U.cols(hist.map((r) => ({ label: C.fmtDay(r.day).slice(0, 6), value: r.dur / 60, color: r.status === 'success' ? 'var(--good)' : r.status === 'warning' ? 'var(--warn)' : 'var(--crit)', tip: U.tipRows(r.id, [[null, 'Status', r.status], [null, 'Duration', U.dur(r.dur)], [null, 'Rows', U.num(r.rowsTotal)], [null, 'Rejected', U.num(r.rejected)]]), go: `#/pipeline/run/${r.id}` })), { h: 190, yFmt: (v) => v.toFixed(0) + 'm', maxTicks: 10 }) + `<div class="legend"><span><i style="background:var(--good)"></i>✓ success</span><span><i style="background:var(--warn)"></i>! warning</span><span><i style="background:var(--crit)"></i>✕ failed</span></div>`)}
        ${V.card('Medical loss ratio — 24 months', 'Monthly, reported basis. Click a month for its close pack.', U.line(lrS.map((x) => C.mShort(x.m)), [{ name: 'MLR', color: 'var(--s1)', pts: lrS.map((x) => x.mlr), fmt: (v) => U.pct(v) }], { h: 190, yFmt: (v) => U.pct(v, 0), min: 0.6, band: { from: 0.82, to: 0.88, label: 'Target 82–88%' }, go: (i) => `#/reporting/${C.mKey(lrS[i].m)}`, area: true }))}
      </div>
      <div class="grid g3" style="margin-top:16px">
        ${V.card('Data quality', 'Severity-weighted pass rate', `<div style="font-size:34px;font-weight:650;margin:2px 0">${U.pct(O.score, 2)}</div><div class="muted">${O.rules.filter((r) => r.status === 'pass').length} of ${O.rules.length} rules passing · ${O.rules.filter((r) => r.status === 'warn').length} warning</div><div style="margin-top:10px"><a href="#/quality">Open data quality →</a></div>`)}
        ${V.card('Close pack status', bdx.id + ' · roster, claims register, inventory, triangles', `<div class="row">${U.badge('ok', bdx.current.status)} <span class="muted">v${bdx.current.v} · ${bdx.premRows} account + ${U.num(bdx.clmRows)} claim lines</span></div><div class="muted" style="margin-top:6px">Due ${C.fmtDay(bdx.due)} · ${bdx.due - O.TODAY} days left</div><div style="margin-top:10px"><a href="${go}">Open report →</a></div>`)}
        ${V.card('Lineage health', 'Source → report', `<div class="muted">${O.lineage.nodes.length} assets · ${O.lineage.edges.length} dependencies · ${O.lineage.nodes.filter((n) => n.status !== 'ok').length} with warnings</div><div style="margin-top:10px"><a href="#/lineage/graph?n=con_pbi_rep&mode=up">Trace the Power BI report to source →</a></div>`)}
      </div>`;
    },
  };

  // ======================= PIPELINE =======================
  const gantt = (run) => {
    const W = 900, rowH = 24, H = run.stages.length * rowH + 28, lw = 190, t0 = run.start, span = Math.max(1, run.end - t0);
    const x = (t) => lw + ((t - t0) / span) * (W - lw - 20);
    let g = ''; for (let i = 0; i <= 5; i++) { const t = t0 + (span * i) / 5; g += `<g class="grid"><line x1="${x(t)}" x2="${x(t)}" y1="0" y2="${H - 22}"/></g><text x="${x(t)}" y="${H - 6}" text-anchor="middle">${O.hms(t).slice(0, 8)}</text>`; }
    run.stages.forEach((s, i) => {
      const col = { success: 'var(--s1)', warning: 'var(--warn)', failed: 'var(--crit)', skipped: 'var(--axis)' }[s.status];
      g += `<text class="cl" x="0" y="${i * rowH + 16}">${esc(s.name)}</text>`;
      if (s.status !== 'skipped') g += `<rect class="bar" data-go="#/pipeline/run/${run.id}?stage=${s.id}" data-tip="${esc(U.tipRows(s.name, [[null, 'Status', s.status], [null, 'Start', O.hms(s.start)], [null, 'Duration', U.dur(s.dur)], [null, 'Rows out', U.num(s.rowsOut)]]))}" x="${x(s.start)}" y="${i * rowH + 4}" width="${Math.max(3, x(s.end) - x(s.start))}" height="${rowH - 9}" rx="3" fill="${col}"/>`;
    });
    return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Stage timeline">${g}</svg>`;
  };
  // mean time to recover: failed run -> next successful run
  const mttr = (() => { const i = O.runs.findIndex((r) => r.status === 'failed'); if (i < 0) return '–'; const f = O.runs[i], nx = O.runs.slice(i + 1).find((r) => r.status !== 'failed'); if (!nx) return '–'; const s = (nx.day - f.day) * 86400 + nx.end - f.end; return `${Math.floor(s / 3600)}h ${String(Math.round((s % 3600) / 60)).padStart(2, '0')}m`; })();

  App.views.pipeline = {
    crumbs(ctx) { return ctx.sub.startsWith('run/') ? [['Pipeline monitor', '#/pipeline'], [ctx.sub.slice(4)]] : [['Pipeline monitor']]; },
    render(ctx) {
      const runId = ctx.sub.startsWith('run/') ? ctx.sub.slice(4) : null;
      const sim = App.sim;
      const run = sim ? sim.run : runId ? O.runs.find((r) => r.id === runId) || O.latest() : O.latest();
      const stage = ctx.q.stage ? run.stages.find((s) => s.id === ctx.q.stage) : run.stages.find((s) => s.status === 'failed' || s.status === 'warning') || null;
      const ok = O.runs.filter((r) => r.status === 'success').length;
      const durs = O.runs.map((r) => r.dur).sort((a, b) => a - b);
      const rows = [...O.runs].reverse();
      const flow = run.stages.filter((s) => s.rowsIn || s.status === 'skipped');
      return `
      ${V.page('Pipeline monitor', 'Every stage of every run: status, timing, row counts, rejects and errors.', `<button class="btn pri" id="b-run" ${sim ? 'disabled' : ''}>⟳ Run pipeline now</button>`)}
      <div class="grid g5">
        ${V.kpi({ label: 'Runs (30 days)', value: U.num(O.runs.length), sub: `${ok} success · ${O.runs.filter((r) => r.status === 'warning').length} warning · ${O.runs.filter((r) => r.status === 'failed').length} failed` })}
        ${V.kpi({ label: 'Success rate', value: U.pct(O.runs.filter((r) => r.status !== 'failed').length / O.runs.length), sub: 'excl. failed runs' })}
        ${V.kpi({ label: 'Median duration', value: U.dur(durs[Math.floor(durs.length / 2)]), sub: 'target < 12m' })}
        ${V.kpi({ label: 'Avg rows / run', value: U.num(O.runs.reduce((a, r) => a + r.rowsTotal, 0) / O.runs.length), sub: 'incremental loads' })}
        ${V.kpi({ label: 'Mean time to recover', value: mttr, sub: 'failed → next success (1 incident)' })}
      </div>
      <div class="card" style="margin-top:16px"><h3>${sim ? 'Running now' : 'Run'} <span class="mono">${run.id}</span> ${U.badge(sim ? 'run' : run.status, sim ? 'Running' : undefined)}<span class="sp"></span><span class="muted" style="font-weight:400">${esc(run.trigger)} · ${C.fmtDay(run.day)} ${O.hms(run.start)} UTC · ${sim ? '' : U.dur(run.dur)}</span></h3>
        <div class="sub">${sim ? 'Simulated manual run — stages execute in order; ingestion stages run in parallel in production.' : run.note || 'Click any stage for detail.'}</div>
        ${V.stageStrip(run, { sim, link: (s) => App.hash('pipeline', run.id === O.latest().id && !runId ? '' : 'run/' + run.id, { stage: s.id }) })}
      </div>
      ${sim ? '' : `<div class="grid g21" style="margin-top:16px">
        ${V.card('Stage timeline', 'Gantt of this run', gantt(run))}
        ${V.card(stage ? stage.name : 'Stage detail', stage ? esc(O.STAGES.find((x) => x.id === stage.id).src) : 'Select a stage above or in the timeline', stage ? `<dl class="kv"><dt>Status</dt><dd>${U.badge(stage.status)}</dd><dt>Started</dt><dd>${O.hms(stage.start)} UTC</dd><dt>Duration</dt><dd>${stage.status === 'skipped' ? '–' : U.dur(stage.dur)}</dd><dt>Rows in</dt><dd>${U.num(stage.rowsIn)}</dd><dt>Rows out</dt><dd>${U.num(stage.rowsOut)}</dd><dt>Rejected</dt><dd>${U.num(stage.rejected)} ${stage.rejected ? '· <a href="#/quality/rejected">view records</a>' : ''}</dd><dt>Message</dt><dd>${esc(stage.msg || (stage.status === 'skipped' ? 'Skipped: upstream failure' : 'No errors'))}</dd></dl><a href="#/lineage/graph?n=${V.STAGE_NODE[stage.id]}">See this stage in lineage →</a>` : '<div class="muted">Each stage records rows in / out / rejected, duration and any error text.</div>')}
      </div>
      <div class="grid g2" style="margin-top:16px">
        ${V.card('Row flow through the run', 'Where records are kept or dropped', `<div class="tw"><table><thead><tr><th>Stage</th><th class="num">In</th><th class="num">Out</th><th class="num">Rejected</th><th class="num">Retained</th></tr></thead><tbody>${flow.map((s) => `<tr><td>${esc(s.name)}</td><td class="num">${U.num(s.rowsIn)}</td><td class="num">${U.num(s.rowsOut)}</td><td class="num" style="${s.rejected ? 'color:var(--crit-ink);font-weight:600' : ''}">${U.num(s.rejected)}</td><td class="num">${s.rowsIn ? U.pct(s.rowsOut / s.rowsIn, 2) : '–'}</td></tr>`).join('')}</tbody></table></div>`)}
        ${V.card('Run log', `${run.log.length} entries`, `<div class="log">${run.log.map((l) => `<div><span class="t">${l.t}</span> <span class="${l.lvl}">${l.lvl.padEnd(5)}</span> ${esc(l.m)}</div>`).join('')}</div>`)}
      </div>
      <div class="card" style="margin-top:16px"><h3>Run history</h3><div class="sub">All runs in the last 30 days — click to open</div>${U.table([
        { k: 'id', label: 'Run', fmt: (r) => `<span class="mono">${r.id}</span>` }, { k: 'day', label: 'Date', fmt: (r) => C.fmtDay(r.day) + ' ' + O.hms(r.start).slice(0, 5) },
        { k: 'status', label: 'Status', fmt: (r) => U.badge(r.status) }, { k: 'trigger', label: 'Trigger' }, { k: 'dur', label: 'Duration', num: true, fmt: (r) => U.dur(r.dur) },
        { k: 'rowsTotal', label: 'Rows in', num: true, fmt: (r) => U.num(r.rowsTotal) }, { k: 'rejected', label: 'Rejected', num: true, fmt: (r) => U.num(r.rejected) }, { k: 'score', label: 'DQ score', num: true, fmt: (r) => U.pct(r.score, 2) },
        { k: 'issue', label: 'Issue', sort: (r) => r.status, fmt: (r) => esc((r.stages.find((s) => s.msg) || {}).msg || '').slice(0, 80) },
      ], rows, { id: 'runs', pageSize: 10, sort: 'day', dir: -1, go: (r) => `#/pipeline/run/${r.id}`, search: ['id', 'status', 'trigger'] })}</div>`}`;
    },
  };

  // ======================= DATA QUALITY =======================
  const qTabs = (cur) => `<div class="tabs">${[['', 'Scorecard'], ['rules', 'Rules'], ['rejected', 'Rejected records'], ['recon', 'Reconciliation']].map(([k, t]) => `<a href="#/quality${k ? '/' + k : ''}" class="${cur === k ? 'on' : ''}">${t}</a>`).join('')}</div>`;
  const RAW = { members: 'enrollment_834', premium_txn: 'premium_txn', claims: 'claims_837', claim_pay: 'remits_835', files: 'file_manifest', reconciliation: 'recon' };
  const ruleSql = (r) => ({
    'DQ-014': "SELECT c.claim_icn, c.member_id, c.service_date\nFROM raw.claims_837 c\nLEFT JOIN stg.eligibility e\n  ON e.member_id = c.member_id\n AND c.service_date BETWEEN e.coverage_start AND e.coverage_end\nWHERE e.member_id IS NULL;",
    'DQ-015': "SELECT claim_icn, billing_npi FROM raw.claims_837\nWHERE NOT npi_check_digit_ok(billing_npi)\n   OR billing_npi NOT IN (SELECT npi FROM stg.providers);",
    'DQ-016': "SELECT claim_icn, primary_dx FROM raw.claims_837\nWHERE primary_dx NOT IN (SELECT code FROM ref.icd10cm_fy2026);",
    'DQ-021': "SELECT claim_icn, received_date - service_date AS lag_days\nFROM stg.claims\nWHERE received_date - service_date > 365;",
  }[r.id] || {
    Completeness: `SELECT COUNT(*) FROM raw.${RAW[r.entity]}\nWHERE ${r.name.split(' ')[0].toLowerCase()}_id IS NULL;`,
    Uniqueness: `SELECT key, COUNT(*) FROM raw.${RAW[r.entity]}\nGROUP BY key HAVING COUNT(*) > 1;`,
    Validity: `SELECT * FROM raw.${RAW[r.entity]}\nWHERE NOT (/* ${r.name} */ …);`,
    Consistency: `SELECT p.* FROM raw.${RAW[r.entity]} p\nLEFT JOIN ref.filed_rates f USING (lob_code, age_band, region_code)\nWHERE ABS(p.amount - f.rate) > 0.01 * f.rate;`,
    Timeliness: `SELECT file, arrived_at FROM ops.file_manifest\nWHERE arrived_at > run_date + TIME '02:30';`,
    Reasonableness: `SELECT * FROM stg.claims\nWHERE received_date - service_date > 365;`,
    Reconciliation: `SELECT month, wh.amount - gl.amount AS diff\nFROM wh_premium wh JOIN gl_premium gl USING (month)\nWHERE ABS(wh.amount - gl.amount) > 0.0025 * wh.amount;`,
    Schema: `SELECT col FROM information_schema.columns\nEXCEPT SELECT col FROM ops.data_contract_v1_5;`,
  }[r.dim]);
  const rulesTable = (rules) => U.table([
    { k: 'id', label: 'Rule', fmt: (r) => `<span class="mono">${r.id}</span>` }, { k: 'name', label: 'Description' }, { k: 'entity', label: 'Entity', fmt: (r) => `<span class="mono">${r.entity}</span>` }, { k: 'dim', label: 'Dimension' },
    { k: 'sev', label: 'Severity', fmt: (r) => U.badge(r.sev) }, { k: 'checked', label: 'Checked', num: true, fmt: (r) => U.num(r.checked) }, { k: 'failed', label: 'Failed', num: true, fmt: (r) => `<b style="${r.failed ? 'color:var(--crit-ink)' : ''}">${U.num(r.failed)}</b>` },
    { k: 'rate', label: 'Pass rate', num: true, fmt: (r) => U.pct(r.rate, 2) }, { k: 'action', label: 'On fail' }, { k: 'status', label: 'Status', fmt: (r) => U.badge(r.status) },
  ], rules, { id: 'rules', pageSize: 24, sort: 'failed', dir: -1, go: (r) => `#/quality/rules?d=rule:${r.id}`, search: ['id', 'name', 'entity', 'dim'] });

  App.views.quality = {
    crumbs(ctx) { return [['Data quality', '#/quality'], ...(ctx.sub ? [[{ rules: 'Rules', rejected: 'Rejected records', recon: 'Reconciliation' }[ctx.sub]]] : [])]; },
    render(ctx) {
      const t = ctx.sub;
      let body = '';
      if (t === 'rules') { if (ctx.q.q != null) { const st = (U.tstate.rules = U.tstate.rules || { sort: 'failed', dir: -1, page: 0 }); st.q = ctx.q.q; } }
      if (t === 'rules') body = V.card('Rule catalogue', '24 rules across 8 dimensions. Click a rule to see its SQL, failing records and trend.', rulesTable(O.rules));
      else if (t === 'rejected') {
        const f = ctx.q.rule; const rows = f ? O.rejected.filter((r) => r.rule === f) : O.rejected;
        body = V.card('Rejected & quarantined records', `${U.num(O.rejected.length)} sample records shown across ${new Set(O.rejected.map((r) => r.rule)).size} rules${f ? ` · filtered to ${f} <a href="#/quality/rejected">clear</a>` : ''}. Click a record for detail.`, U.table([
          { k: 'id', label: 'Record', fmt: (r) => `<span class="mono">${r.id}</span>` }, { k: 'rule', label: 'Rule', fmt: (r) => `<span class="mono">${r.rule}</span>` }, { k: 'entity', label: 'Entity' }, { k: 'key', label: 'Key', fmt: (r) => `<span class="mono">${esc(r.key)}</span>` },
          { k: 'reason', label: 'Reason' }, { k: 'sev', label: 'Severity', fmt: (r) => U.badge(r.sev) }, { k: 'status', label: 'Status' }, { k: 'owner', label: 'Owner' }, { k: 'age', label: 'Age (d)', num: true },
        ], rows, { id: 'rej', pageSize: 14, sort: 'age', dir: -1, go: (r) => App.withQ(ctx, { d: 'rej:' + r.id }), search: ['id', 'rule', 'key', 'reason', 'entity', 'owner', 'status'], csv: true }));
      } else if (t === 'recon') {
        const rc = O.recon, last = rc[rc.length - 1];
        body = `<div class="grid g4" style="margin-bottom:16px">${V.kpi({ label: `Premium variance · ${C.mShort(AM)}`, value: U.usd(last.diff), sub: `${U.pct(Math.abs(last.pct), 2)} of premium · tol. 0.25%` })}${V.kpi({ label: 'Paid variance', value: U.usd(last.paidDiff), sub: 'tolerance: zero' })}${V.kpi({ label: 'Months in breach (33m)', value: rc.filter((r) => r.status === 'breach').length, sub: 'explained & resolved' })}${V.kpi({ label: 'Unexplained differences', value: '0', sub: 'all variances have a cause code' })}</div>
          ${V.card('Premium reconciliation — finance GL vs warehouse', 'Monthly premium revenue. Tolerance ±0.25%. Click a row for the month’s close pack.', U.table([
          { k: 'k', label: 'Month', sort: (r) => r.k, fmt: (r) => C.mLabel(r.k) }, { k: 'gl', label: 'GL', num: true, fmt: (r) => U.usd(r.gl) }, { k: 'wh', label: 'Warehouse', num: true, fmt: (r) => U.usd(r.wh) }, { k: 'diff', label: 'Variance', num: true, fmt: (r) => `<b style="${r.diff ? 'color:var(--warn-ink)' : ''}">${U.usd(r.diff)}</b>` }, { k: 'pct', label: '% premium', num: true, fmt: (r) => U.pct(r.pct, 3) },
          { k: 'paidDiff', label: 'Paid var.', num: true, fmt: (r) => U.usd(r.paidDiff) }, { k: 'status', label: 'Status', fmt: (r) => U.badge(r.status) }, { k: 'note', label: 'Explanation' },
        ], rc, { id: 'recon', pageSize: 12, sort: 'k', dir: -1, go: (r) => `#/reporting/${C.mKey(r.k)}`, csv: true }))}`;
      } else {
        const sc = O.runs.slice(-30), fr = O.runs.find((r) => r.status === 'failed');
        body = `<div class="grid g4">${V.kpi({ label: 'Quality score', value: U.pct(O.score, 2), sub: 'severity-weighted' })}${V.kpi({ label: 'Rules passing', value: `${O.rules.filter((r) => r.status === 'pass').length} / ${O.rules.length}`, sub: `${O.rules.filter((r) => r.status === 'warn').length} warning · ${O.rules.filter((r) => r.status === 'fail').length} failing` })}${V.kpi({ label: 'Rejected / quarantined', value: U.num(O.rules.reduce((a, r) => a + r.failed, 0)), sub: `${O.openQuarantine} sample awaiting fix`, go: '#/quality/rejected' })}${V.kpi({ label: 'Premium variance', value: U.usd(O.recon[O.recon.length - 1].diff), sub: 'vs GL · within tolerance', go: '#/quality/recon' })}</div>
        <div class="grid g2" style="margin-top:16px">
          ${V.card('Failure rate by dimension', 'Weighted share of failed checks (lower is better); label shows pass score', U.hbars(O.dims.map((d) => ({ label: d.dim, value: 1 - d.score, text: U.pct(d.score, 2) + ' pass', color: d.failing ? 'var(--s4)' : 'var(--s3)', go: `#/quality/rules`, tip: U.tipRows(d.dim, [[null, 'Score', U.pct(d.score, 3)], [null, 'Rules', d.rules], [null, 'With failures', d.failing]]) })), { labelW: 120, headroom: 1.15 }))}
          ${V.card('Quality score — last 30 runs', `Dip on ${C.fmtDay(fr.day).slice(0, 6)} = schema-drift block`, U.line(sc.map((r) => C.fmtDay(r.day).slice(0, 6)), [{ name: 'DQ score', color: 'var(--s1)', pts: sc.map((r) => r.score), fmt: (v) => U.pct(v, 2) }], { h: 200, min: 0.985, yFmt: (v) => U.pct(v, 1), go: (i) => `#/pipeline/run/${sc[i].id}`, maxTicks: 8 }))}
        </div>
        <div class="grid g2" style="margin-top:16px">
          ${V.card('Failures by entity', 'Records failing at least one rule', U.table([{ k: 'entity', label: 'Entity', fmt: (r) => `<span class="mono">${r.entity}</span>` }, { k: 'checked', label: 'Records', num: true, fmt: (r) => U.num(r.checked) }, { k: 'failed', label: 'Failures', num: true, fmt: (r) => U.num(r.failed) }, { k: 'score', label: 'Score', num: true, fmt: (r) => U.pct(r.score, 2) }], O.entities, { id: 'ent', sort: 'failed', dir: -1, go: (r) => `#/quality/rules?q=${r.entity}` }))}
          ${V.card('Rules needing attention', 'Warnings and the largest failure counts', `<div class="stack">${[...O.rules].filter((r) => r.failed).sort((a, b) => (b.status === 'warn') - (a.status === 'warn') || b.failed - a.failed).slice(0, 5).map((r) => V.alertHTML({ lvl: r.status === 'warn' ? 'warn' : 'info', t: `${r.id} · ${r.name}`, d: `${U.num(r.failed)} of ${U.num(r.checked)} failed · ${r.action}`, go: `#/quality/rules?d=rule:${r.id}` })).join('')}</div>`)}
        </div>`;
      }
      return `${V.page('Data quality', 'Rules, rejected records and reconciliations that make the reporting layer trustworthy.')}${qTabs(t)}${body}`;
    },
  };

  App.drawers.rule = (id) => {
    const r = O.rules.find((x) => x.id === id); if (!r) return '<p>Not found</p>';
    const rej = O.rejected.filter((x) => x.rule === id);
    const tr = O.runs.slice(-30).map((x, i) => Math.max(0, r.failed ? Math.round(r.failed / 30 * (0.4 + ((i * 7) % 11) / 8)) : 0));
    return `<h2>${r.id} · ${esc(r.name)}</h2><div class="row" style="margin-top:6px">${U.badge(r.status)} ${U.badge(r.sev)} <span class="muted">${r.dim} · <span class="mono">${r.entity}</span></span></div>
      <dl class="kv"><dt>Checked</dt><dd>${U.num(r.checked)}</dd><dt>Failed</dt><dd>${U.num(r.failed)}</dd><dt>Pass rate</dt><dd>${U.pct(r.rate, 3)} (threshold ${U.pct(r.thr, 2)})</dd><dt>Action on fail</dt><dd>${esc(r.action)}</dd><dt>Owner</dt><dd>${esc(({ members: 'Enrollment & Eligibility Ops', premium_txn: 'Finance Ops', claims: 'Claims Ops', claim_pay: 'Claims Ops' })[r.entity] || 'Data Eng')}</dd><dt>Control</dt><dd>${O.controls.filter((c) => c.rule === r.id).map((c) => `<a href="#/governance/controls">${c.id}</a>`).join(', ') || '–'}</dd></dl>
      <h3>Failures per run (30 days)</h3>${U.cols(tr.map((v, i) => ({ label: i % 5 === 0 ? String(i + 1) : '', value: v, color: 'var(--s2)', tip: `Run ${i + 1}: ${v} failures` })), { h: 120 })}
      <h3 style="margin-top:14px">Rule SQL</h3><pre class="sql">${esc(ruleSql(r))}</pre>
      <h3 style="margin-top:14px">Failing records (${rej.length} of ${r.failed} shown)</h3>${rej.length ? U.table([{ k: 'id', label: 'Record', fmt: (x) => `<span class="mono">${x.id}</span>` }, { k: 'key', label: 'Key', fmt: (x) => `<span class="mono">${esc(x.key)}</span>` }, { k: 'status', label: 'Status' }], rej, { id: 'rd-' + id, pageSize: 6, go: (x) => `#/quality/rejected?d=rej:${x.id}` }) : '<p class="muted">No failing records.</p>'}
      <p><a href="#/quality/rejected?rule=${r.id}">Open all in the rejected-records view →</a></p>`;
  };
  App.drawers.rej = (id) => {
    const r = O.rejected.find((x) => x.id === id); if (!r) return '<p>Not found</p>';
    return `<h2>${r.id}</h2><div class="row" style="margin-top:6px">${U.badge(r.sev)} <span class="muted">${esc(r.status)}</span></div>
      <dl class="kv"><dt>Rule</dt><dd><a href="#/quality/rules?d=rule:${r.rule}">${r.rule} · ${esc(r.ruleName)}</a></dd><dt>Reason</dt><dd>${esc(r.reason)}</dd><dt>Entity</dt><dd><span class="mono">${r.entity}</span></dd><dt>Record key</dt><dd class="mono">${esc(r.key)}</dd><dt>Source file</dt><dd class="mono">${r.file} · row ${U.num(r.row)}</dd><dt>Detected in run</dt><dd><a href="#/pipeline/run/${r.run}">${r.run}</a></dd><dt>Action taken</dt><dd>${esc(r.action)}</dd><dt>Owner</dt><dd>${esc(r.owner)}</dd><dt>Age</dt><dd>${r.age} days</dd></dl>
      <h3>Raw payload <span class="muted" style="font-weight:400">(identifiers only; PHI fields masked)</span></h3><pre class="sql">${esc(JSON.stringify({ _src_file: r.file, _row: r.row, [r.entity === 'claims' || r.entity === 'claim_pay' ? 'claim_icn' : 'member_id']: r.key.split(' ')[0], name: '***', dob: '****-**-**', note: 'value that violated ' + r.rule }, null, 2))}</pre>
      <h3 style="margin-top:14px">Downstream impact</h3><p class="muted">${r.action.startsWith('Reject') ? 'Record not loaded; reports exclude it. Counted in the rejected total on the close-pack control sheet.' : 'Record held in quarantine; excluded from the model until fixed. Reports carry the quarantine count in the footer.'}</p>
      <p><a href="#/lineage/graph?n=dq_gate&mode=down">Show what this gate feeds →</a></p>`;
  };
})();
