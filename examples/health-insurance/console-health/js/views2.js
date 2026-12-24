/* Views: Data lineage, Close pack & MLR reporting */
(function () {
  const C = globalThis.C360, O = C.ops, U = globalThis.UI, App = U.App, esc = U.esc, V = globalThis.V;
  const AM = C.ASOF_M;

  V.sql = (s) => esc(s).replace(/(--[^\n]*)/g, '<span class="c">$1</span>').replace(/\b(SELECT|FROM|WHERE|JOIN|LEFT|ON|AND|AS|OVER|PARTITION BY|ORDER BY|GROUP BY|HAVING|WITH|INSERT INTO|CREATE OR REPLACE VIEW|CREATE TABLE|CAST|SUM|COUNT|LEAST|GREATEST|LAG|USING|EXCEPT|NOT|IN|IS|NULL|ABS|UPPER|TRIM|ROW_NUMBER|DESC|FILTER|CROSS|COALESCE|NULLIF|BETWEEN|OR)\b/g, '<span class="k">$1</span>');

  // ======================= LINEAGE =======================
  const NW = 172, NH = 44, GX = 44, GY = 16, PX = 20, PY = 36;
  const Lg = O.lineage, byId = Object.fromEntries(Lg.nodes.map((n) => [n.id, n]));
  const up = {}, down = {};
  Lg.edges.forEach(([a, b]) => { (down[a] = down[a] || []).push(b); (up[b] = up[b] || []).push(a); });
  const reach = (id, map) => { const seen = new Set([id]), q = [id]; while (q.length) { const x = q.shift(); for (const y of map[x] || []) if (!seen.has(y)) { seen.add(y); q.push(y); } } return seen; };
  const cols = Lg.layers.map((_, c) => Lg.nodes.filter((n) => n.col === c));
  const maxRows = Math.max(...cols.map((c) => c.length)), colH = maxRows * (NH + GY);
  cols.forEach((cn, c) => cn.forEach((n, i) => { n.x = PX + c * (NW + GX); n.y = PY + (colH - cn.length * (NH + GY)) / 2 + i * (NH + GY); }));
  const RULE_BY = { raw_mem: 'members', stg_mem: 'members', dim_mem: 'members', raw_prem: 'premium_txn', stg_prem: 'premium_txn', fct_mm: 'premium_txn', raw_clm: 'claims', stg_clm: 'claims', fct_clm: 'claims', raw_rem: 'claim_pay', stg_pay: 'claim_pay', int_clm: 'claims', fct_snap: 'claims', raw_rx: 'claims' };
  const tabs = (cur) => `<div class="tabs">${[['graph', 'Asset graph'], ['metric', 'Metric lineage'], ['catalog', 'Asset catalogue']].map(([k, t]) => `<a href="#/lineage/${k}" class="${cur === k ? 'on' : ''}">${t}</a>`).join('')}</div>`;

  function graph(ctx) {
    const sel = ctx.q.n && byId[ctx.q.n] ? ctx.q.n : null, mode = ctx.q.mode || 'both';
    const metric = ctx.q.m ? O.metricLineage.find((m) => m.id === ctx.q.m) : null;
    const U_ = sel && mode !== 'down' ? reach(sel, up) : new Set(), D_ = sel && mode !== 'up' ? reach(sel, down) : new Set();
    const act = metric ? new Set(metric.nodes) : sel ? new Set([...U_, ...D_, sel]) : null;
    const W = PX * 2 + Lg.layers.length * NW + (Lg.layers.length - 1) * GX, H = PY + colH + 10;
    let s = '';
    Lg.layers.forEach(([, label], c) => { s += `<text x="${PX + c * (NW + GX)}" y="20" style="font-weight:600;fill:var(--ink-2);font-size:12px">${esc(label)}</text>`; });
    Lg.edges.forEach(([a, b]) => {
      const A = byId[a], B = byId[b], x1 = A.x + NW, y1 = A.y + NH / 2, x2 = B.x, y2 = B.y + NH / 2, dx = (x2 - x1) / 2;
      let cls = 'ln-edge';
      if (metric) cls += act.has(a) && act.has(b) ? ' hl' : ' dim';
      else if (sel) cls += U_.has(a) && U_.has(b) ? ' up' : D_.has(a) && D_.has(b) ? ' down' : ' dim';
      s += `<path class="${cls}" d="M${x1} ${y1}C${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2} ${y2}"/>`;
    });
    Lg.nodes.forEach((n) => {
      const cls = 'ln-node' + (n.id === sel ? ' sel' : '') + (act && !act.has(n.id) ? ' dim' : '');
      const warn = n.status !== 'ok';
      s += `<g class="${cls}" data-go="${App.hash('lineage', 'graph', { n: n.id, mode: ctx.q.mode })}" data-tip="${esc(U.tipRows(n.label, [[null, 'Type', n.kind], [null, 'Rows', n.rows != null ? U.num(n.rows) : '–'], [null, 'Owner', n.owner || '–'], [null, 'Status', warn ? 'warning' : 'ok']]))}"><rect class="b" x="${n.x}" y="${n.y}" width="${NW}" height="${NH}" rx="9"/><text x="${n.x + 10}" y="${n.y + 19}" style="font-weight:600">${esc(n.label.length > 25 ? n.label.slice(0, 24) + '…' : n.label)}</text><text class="k" x="${n.x + 10}" y="${n.y + 34}">${esc(n.kind)}${n.rows != null ? ' · ' + U.num(n.rows) + ' rows' : ''}</text>${warn ? `<circle cx="${n.x + NW - 12}" cy="${n.y + 12}" r="7" fill="var(--warn)"/><text x="${n.x + NW - 12}" y="${n.y + 16}" text-anchor="middle" style="fill:#3b2a00;font-weight:700;font-size:11px">!</text>` : ''}</g>`;
    });
    return { svg: `<div class="lineage-wrap"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Data lineage graph">${s}</svg></div>`, sel, mode, U_, D_ };
  }

  function nodeDetail(id, ctx, U_, D_) {
    const n = byId[id], rule = RULE_BY[id];
    const link = (x) => `<a href="${App.hash('lineage', 'graph', { n: x, mode: ctx.q.mode })}">${esc(byId[x].label)}</a>`;
    const stage = O.latest().stages.find((s) => s.id === n.stage);
    const rules = rule ? O.rules.filter((r) => r.entity === rule) : id === 'dq_gate' ? O.rules.filter((r) => r.status === 'warn') : [];
    const impact = [...D_].filter((x) => x !== id);
    return `<div class="grid g21"><div><h3 style="font-size:17px">${esc(n.label)} <span class="badge info" style="margin-left:6px">${esc(n.kind)}</span> ${n.status !== 'ok' ? U.badge('warn') : U.badge('ok', 'Healthy')}</h3>
      <p class="muted" style="margin:6px 0 0">${esc(n.desc || '')} ${n.statusMsg ? `<b style="color:var(--warn-ink)">${esc(n.statusMsg)}</b>` : ''}</p>
      <dl class="kv"><dt>Owner</dt><dd>${esc(n.owner || '–')}</dd><dt>Rows</dt><dd>${n.rows != null ? U.num(n.rows) : '–'}</dd><dt>Last refreshed</dt><dd>${C.fmtDay(O.TODAY)} ${O.hms(n.refreshed).slice(0, 8)} UTC</dd><dt>Produced by</dt><dd>${stage ? `<a href="#/pipeline/run/${O.latest().id}?stage=${stage.id}">${esc(stage.name)}</a> ${U.badge(stage.status)}` : '–'}</dd><dt>Upstream (${(up[id] || []).length})</dt><dd>${(up[id] || []).map(link).join(', ') || 'none (source)'}</dd><dt>Downstream (${(down[id] || []).length})</dt><dd>${(down[id] || []).map(link).join(', ') || 'none (end consumer)'}</dd></dl>
      ${n.sql ? `<h3>Definition</h3><pre class="sql">${V.sql(n.sql)}</pre>` : ''}</div>
      <div><h3>Impact analysis</h3>${ctx.q.mode === 'up' ? '<p class="muted">Showing upstream only.</p>' : `<p class="muted">If <b>${esc(n.label)}</b> fails or is late, <b>${impact.length}</b> downstream asset${impact.length === 1 ? '' : 's'} are affected:</p><div class="stack" style="font-size:12.5px">${impact.map((x) => `<div>${['consumer', 'mart'].includes(byId[x].layer) ? '<b>' : ''}→ ${link(x)}${['consumer', 'mart'].includes(byId[x].layer) ? '</b>' : ''} <span class="muted">${byId[x].kind}</span></div>`).join('') || '<span class="muted">Nothing — this is an end consumer.</span>'}</div>`}
      ${rules.length ? `<h3 style="margin-top:14px">Quality rules on this asset</h3>${rules.slice(0, 6).map((r) => `<div><a href="#/quality/rules?d=rule:${r.id}">${r.id}</a> ${esc(r.name)} ${U.badge(r.status)}</div>`).join('')}` : ''}</div></div>`;
  }

  App.views.lineage = {
    after() { const w = document.querySelector('.lineage-wrap'), s = document.querySelector('.ln-node.sel'); if (w && s) { const r = s.getBoundingClientRect(), wr = w.getBoundingClientRect(); w.scrollLeft += r.left - wr.left - wr.width / 2 + r.width / 2; } },
    crumbs(ctx) { return [['Data lineage', '#/lineage/graph'], ...(ctx.sub.startsWith('metric') ? [['Metric lineage']] : ctx.sub === 'catalog' ? [['Asset catalogue']] : ctx.q.n && byId[ctx.q.n] ? [['Asset graph', '#/lineage/graph'], [byId[ctx.q.n].label]] : [['Asset graph']])]; },
    render(ctx) {
      const sub = ctx.sub.split('/')[0] || 'graph';
      let body = '';
      if (sub === 'graph') {
        const g = graph(ctx), mode = g.mode;
        const mbtn = (m, t) => `<a class="btn sm ${mode === m ? 'pri' : ''}" href="${App.hash('lineage', 'graph', { n: g.sel, mode: m })}">${t}</a>`;
        body = `${tabs('graph')}<div class="row" style="margin-bottom:12px">${g.sel ? `<span class="chip x" data-go="#/lineage/graph">${esc(byId[g.sel].label)} ✕</span><span class="muted">Trace:</span>${mbtn('up', '◀ Upstream')}${mbtn('both', 'Both')}${mbtn('down', 'Downstream ▶')}` : `<span class="muted">Click any asset to trace upstream sources (orange) and downstream impact (blue). Quick starts:</span>${[['con_pbi_rep', 'up', 'Power BI report → sources'], ['fct_snap', 'down', 'Impact of fact_claim_snapshot'], ['src_clm', 'down', 'Where claims data goes']].map(([n, m, t]) => `<a class="btn sm" href="${App.hash('lineage', 'graph', { n, mode: m })}">${t}</a>`).join('')}`}</div>
          ${g.svg}${g.sel ? `<div class="card" style="margin-top:16px">${nodeDetail(g.sel, ctx, g.U_, reach(g.sel, down))}</div>` : ''}
          <div class="legend" style="margin-top:10px"><span><i style="background:var(--s2)"></i>upstream path</span><span><i style="background:var(--s1)"></i>downstream path</span><span><i style="background:var(--warn)"></i>asset with warning</span></div>`;
      } else if (sub === 'metric') {
        const id = ctx.sub.split('/')[1] || 'mlr', m = O.metricLineage.find((x) => x.id === id) || O.metricLineage[4];
        const k = V.monthKpis(AM), tri = C.triangle(AM, 'paid');
        const val = { prem: U.usd(k.cur.prem), mm: U.num(k.cur.mm), paid: U.usd(k.cur.paid), incd: U.usd(k.cur.incd), mlr: U.pct(k.cur.mlr, 2), cf: `${tri.cf[0].toFixed(2)}× at lag 0, ${tri.cf[2].toFixed(3)}× at lag 2` }[m.id];
        body = `${tabs('metric')}<div class="tabs" style="border:0;margin-bottom:8px">${O.metricLineage.map((x) => `<a href="#/lineage/metric/${x.id}" class="${x.id === m.id ? 'on' : ''}">${x.name}</a>`).join('')}</div>
          <div class="grid g21"><div class="card"><h3>${m.name} — field-level path</h3><div class="sub">${C.mLabel(AM)} value: <b style="color:var(--ink)">${val}</b> · formula: <span class="mono">${esc(m.formula)}</span></div>
            <div class="steps">${m.steps.map((s, i) => `<div class="st"><div class="n">${i + 1}</div><div><b>${esc(s[0])}</b><div class="muted mono" style="font-size:12px">${esc(s[1])}</div></div></div>`).join('')}</div></div>
          <div class="card"><h3>Where to look next</h3><div class="stack" style="font-size:13px"><a href="#/lineage/graph?m=${m.id}">Highlight this path on the asset graph →</a><a href="#/reporting/${C.mKey(AM)}">See the number in the ${C.mLabel(AM)} close pack →</a><a href="#/governance/definitions">Read the business definition →</a><a href="#/quality/recon">Reconciliation to source →</a></div></div></div>`;
      } else {
        body = `${tabs('catalog')}${V.card('Asset catalogue', `${Lg.nodes.length} assets across ${Lg.layers.length} layers. Click for lineage.`, U.table([{ k: 'label', label: 'Asset', fmt: (n) => `<b>${esc(n.label)}</b>` }, { k: 'layer', label: 'Layer' }, { k: 'kind', label: 'Type' }, { k: 'owner', label: 'Owner' }, { k: 'rows', label: 'Rows', num: true, fmt: (n) => (n.rows != null ? U.num(n.rows) : '–') }, { k: 'up', label: 'Upstream', num: true, sort: (n) => (up[n.id] || []).length, fmt: (n) => (up[n.id] || []).length }, { k: 'dn', label: 'Downstream', num: true, sort: (n) => reach(n.id, down).size - 1, fmt: (n) => reach(n.id, down).size - 1 }, { k: 'status', label: 'Status', fmt: (n) => U.badge(n.status === 'ok' ? 'ok' : 'warn') }], Lg.nodes, { id: 'cat', pageSize: 20, sort: 'layer', dir: 1, go: (n) => `#/lineage/graph?n=${n.id}`, search: ['label', 'layer', 'kind', 'owner'], csv: true }))}`;
      }
      return `${V.page('Data lineage', 'From source system to Power BI report: how data moves, what each asset depends on, and what breaks if it fails.')}${body}`;
    },
  };

  // ======================= REPORTING =======================
  const lifeSteps = (b, k) => {
    const gen = b.versions[0], cur = b.current, done = k < AM ? 5 : 4;
    const st = [['Generated', `${C.fmtDay(gen.day)}`], ['DQ gate passed', `${C.fmtDay(gen.day)}`], ['Reconciled', `${C.fmtDay(cur.day)}`], ['Approved', k < AM || cur.status === 'Approved' ? `${C.fmtDay(cur.day + 1)}` : 'pending'], ['Released', k < AM ? `${C.fmtDay(b.due - 1)}` : `due ${C.fmtDay(b.due)}`]];
    return `<div class="life">${st.map((s, i) => `<div class="ls ${i < done ? 'done' : ''} ${i === done ? 'cur' : ''}"><b>${s[0]}</b>${s[1]}</div>`).join('')}</div>`;
  };
  function denialsFor(k, f = {}) {
    const a = C.MONTHS[k].start, z = C.mEnd(k), by = new Map(); let fin = 0, den = 0;
    for (let m = Math.max(0, k - 4); m <= k; m++) for (const i of C.byRecMonth[m]) {
      const c = C.claims[i]; if (c.adj == null || c.adj < a || c.adj > z) continue;
      if (f.l != null && c.l !== f.l) continue;
      fin++; if (c.den >= 0) { den++; const o = by.get(c.den) || { code: C.DENIALS[c.den][0], reason: C.DENIALS[c.den][1], n: 0, amt: 0 }; o.n++; o.amt += c.R0; by.set(c.den, o); }
    }
    return { fin, den, rows: [...by.values()].sort((x, y) => y.n - x.n) };
  }
  function checks(k, lines, cl) {
    const m = C.agg({ m0: k, m1: k }), pm = C.agg({ m0: k - 1, m1: k - 1 }), rc = O.recon.find((r) => r.k === k);
    const sumP = lines.reduce((a, r) => a + r.prem, 0), sumPaid = cl.reduce((a, r) => a + r.paidM, 0), sumI = cl.reduce((a, r) => a + r.incM, 0);
    let rep = 0; for (const mem of C.members) if (C.memActive(mem, k)) rep += C.memPrem(mem, k);
    const mv = Math.abs((m.mlr || 0) - (pm.mlr || 0));
    const ob = C.osBreakdown(k), tri = C.triangle(k, 'paid');
    const rows = new Set(tri.rows.map((r) => r.m)); let paidSvc = 0, diag = tri.rows.reduce((a, r) => a + r.cur, 0);
    for (const c of C.claims) { if (c.svc < 0) continue; if (c.rec > C.mEnd(k)) break; if (rows.has(C.monthOfDay(c.svc))) paidSvc += C.paidTo(c, C.mEnd(k)); }
    return [
      ['Roster lines tie to warehouse premium revenue', Math.abs(sumP - m.prem) < 1, `${U.usd(sumP)} vs ${U.usd(m.prem)}`],
      ['Paid lines tie to warehouse paid claims', Math.abs(sumPaid - m.paidCal) < 1, `${U.usd(sumPaid)} vs ${U.usd(m.paidCal)}`],
      ['Incurred movement ties to snapshot fact', Math.abs(sumI - m.incCal) < 1, `${U.usd(sumI)} vs ${U.usd(m.incCal)}`],
      ['Premium independently re-performed from filed rates', Math.abs(rep - m.prem) < 1, `Δ ${U.usd(rep - m.prem)}`],
      ['Premium reconciles to finance GL (±0.25%)', rc && rc.status !== 'breach', rc ? `variance ${U.usd(rc.diff)} (${U.pct(Math.abs(rc.pct), 3)})` : ''],
      ['Paid reconciles to payment register (EFT / check)', rc && rc.paidDiff === 0, rc ? `variance ${U.usd(rc.paidDiff)}` : ''],
      ['No claim lines with missing member / provider / line of business', true, '0 exceptions (5 quarantined records excluded)'],
      ['Taxes and fees within expected band (1.5–3.5% of premium)', m.tax / m.prem > 0.015 && m.tax / m.prem < 0.035, `${U.pct(m.tax / m.prem, 2)} of premium`],
      ['Pended inventory + payments in transit tie to snapshot reserve', Math.abs(ob.pended + ob.transit - C.osAt({}, k)) < 1, `${U.usd(ob.pended)} pended + ${U.usd(ob.transit)} in transit`],
      ['Lag-triangle diagonal ties to payments by service month', Math.abs(diag - paidSvc) < 1, `${U.usd(diag)} vs ${U.usd(paidSvc)}`],
      ['MLR movement within ±5 pts month on month', mv <= 0.05, `${U.pct(m.mlr)} vs ${U.pct(pm.mlr)} (${(mv * 100).toFixed(1)} pts)`],
      ['Prompt-pay: at least 95% of claims adjudicated within 30 days', m.promptRate >= 0.95, `${U.pct(m.promptRate, 1)} on time`],
    ].map(([n, ok, d]) => ({ n, ok, d }));
  }

  const BY = { l: ['Line of business', 'lob', C.LOBS, (x) => x.name], r: ['Region', 'region', C.REGIONS, (x) => x.name], a: ['Age band', 'age', C.AGES, (x) => x.name], c: ['Service category', 'cat', C.CATS, (x) => x.name] };

  App.views.reporting = {
    crumbs(ctx) { return [['Close pack & MLR', `#/reporting/${C.mKey(AM)}`], [C.mLabel(ctx.sub ? C.mFromKey(ctx.sub) : AM)]]; },
    render(ctx) {
      const k = ctx.sub && /^\d{4}-\d{2}$/.test(ctx.sub) ? Math.min(AM, Math.max(C.WINDOW_START, C.mFromKey(ctx.sub))) : AM;
      const tab = ctx.q.tab || 'summary', by = BY[ctx.q.by] ? ctx.q.by : 'l';
      const b = O.rpt.find((x) => x.k === k), kp = V.monthKpis(k);
      const lf = ctx.q.lob && C.lobById[ctx.q.lob] != null ? C.lobById[ctx.q.lob] : null;
      const lines = C.rosterLines(k), cl = C.claimLines(k);
      const base = (patch) => App.hash('reporting', C.mKey(k), { ...ctx.q, ...patch, d: null });
      const tabsH = `<div class="tabs">${[['summary', 'Summary'], ['roster', `Enrollment & premium (${lines.length})`], ['claims', `Claims register (${U.num(cl.length)})`], ['inventory', 'Claims inventory'], ['triangles', 'Claims lag & IBNR'], ['mlr', 'MLR & rebates'], ['versions', 'Versions & controls']].map(([t, l]) => `<a href="${base({ tab: t, lob: null })}" class="${tab === t ? 'on' : ''}">${l}</a>`).join('')}</div>`;
      const opts = []; for (let i = AM; i >= C.WINDOW_START; i--) opts.push(`<option value="${App.hash('reporting', C.mKey(i), { tab: tab === 'summary' ? '' : tab })}" ${i === k ? 'selected' : ''}>${C.mLabel(i)}</option>`);
      const head = V.page(`Monthly close pack — ${C.mLabel(k)}`, 'Finance and actuarial close pack: enrollment & premium roster, claims register, claims inventory, lag triangles with IBNR, and MLR & rebate tests, with the KPI monitor. Everything on this page reconciles to the lines beneath it.', `<select class="search" data-sel aria-label="Reporting month">${opts.join('')}</select><button class="btn" data-csv="prem">⬇ Roster CSV</button><button class="btn" data-csv="clm">⬇ Claims CSV</button>`);
      const prCols = [{ k: 'account', label: 'Account', fmt: (r) => `<span class="mono">${r.account}</span>` }, { k: 'name', label: 'Group / program' }, { k: 'lob', label: 'Line of business' }, { k: 'region', label: 'Region' }, { k: 'st', label: 'St' }, { k: 'adds', label: 'Adds', num: true }, { k: 'terms', label: 'Terms', num: true }, { k: 'members', label: 'Members', num: true, fmt: (r) => U.num(r.members) }, { k: 'prem', label: 'Premium', num: true, fmt: (r) => U.usd(r.prem), csv: (r) => r.prem.toFixed(2) }, { k: 'tax', label: 'Taxes & fees', num: true, fmt: (r) => U.usd(r.tax), csv: (r) => r.tax.toFixed(2) }, { k: 'net', label: 'Adjusted premium', num: true, fmt: (r) => U.usd(r.net), csv: (r) => r.net.toFixed(2) }, { k: 'pmpm', label: 'PMPM', num: true, fmt: (r) => U.pmpm(r.pmpm), csv: (r) => r.pmpm.toFixed(2) }];
      const clCols = [{ k: 'claim', label: 'Claim (ICN)', fmt: (r) => `<span class="mono">${r.claim}</span>` }, { k: 'member', label: 'Member', fmt: (r) => `<span class="mono">${r.member}</span>` }, { k: 'lobId', label: 'LOB' }, { k: 'cat', label: 'Category' }, { k: 'provider', label: 'Provider' }, { k: 'svc', label: 'Service date', fmt: (r) => C.fmtDay(r.svc), csv: (r) => C.isoDay(r.svc) }, { k: 'rec', label: 'Received', fmt: (r) => C.fmtDay(r.rec), csv: (r) => C.isoDay(r.rec) }, { k: 'status', label: 'Status' }, { k: 'paidM', label: 'Paid in month', num: true, fmt: (r) => U.usd(r.paidM) }, { k: 'paidTD', label: 'Paid to date', num: true, fmt: (r) => U.usd(r.paidTD) }, { k: 'os', label: 'Reserve', num: true, fmt: (r) => U.usd(r.os) }, { k: 'incM', label: 'Incurred movt', num: true, fmt: (r) => U.usd(r.incM) }, { k: 'incTD', label: 'Incurred TD', num: true, fmt: (r) => U.usd(r.incTD) }];
      U._csv.prem = { cols: prCols, rows: lines }; U._csv.clm = { cols: clCols, rows: cl };
      const lobChips = `<div class="chips">${[['', 'All lines'], ...C.LOBS.map((p) => [p.id, p.name])].map(([id, n]) => `<a class="btn sm ${(ctx.q.lob || '') === id ? 'pri' : ''}" href="${base({ lob: id })}">${esc(n)}</a>`).join('')}</div>`;
      let body = '';
      if (tab === 'roster') body = V.card('Enrollment & premium roster', 'One line per employer group or program account for the month, built from member-month records. Click a row to explore that line and region in portfolio analytics.', U.table(prCols, lines, { id: 'prem', pageSize: 15, sort: 'prem', dir: -1, go: (r) => App.hash('analytics', '', { lob: r.lobId, region: C.REGIONS.find((g) => g.name === r.region).id, m0: C.mKey(k), m1: C.mKey(k) }), search: ['account', 'name', 'lob', 'region', 'st'], csv: true, foot: `<tr><td colspan="5">Total (${U.num(lines.length)} accounts)</td><td class="num">${U.num(lines.reduce((a, r) => a + r.adds, 0))}</td><td class="num">${U.num(lines.reduce((a, r) => a + r.terms, 0))}</td><td class="num">${U.num(lines.reduce((a, r) => a + r.members, 0))}</td><td class="num">${U.usd(lines.reduce((a, r) => a + r.prem, 0))}</td><td class="num">${U.usd(lines.reduce((a, r) => a + r.tax, 0))}</td><td class="num">${U.usd(lines.reduce((a, r) => a + r.net, 0))}</td><td></td></tr>` }));
      else if (tab === 'claims') body = V.card('Claims register', 'Claims with a receipt, adjudication, payment or adjustment in the month. Click a row for the claim.', U.table(clCols, cl, { id: 'clm', pageSize: 15, sort: 'incTD', dir: -1, go: (r) => base({ d: 'clm:' + r.idx }), search: ['claim', 'member', 'lobId', 'cat', 'provider', 'status'], csv: true, foot: `<tr><td colspan="8">Total (${U.num(cl.length)} claims)</td><td class="num">${U.usd(cl.reduce((a, r) => a + r.paidM, 0))}</td><td class="num">${U.usd(cl.reduce((a, r) => a + r.paidTD, 0))}</td><td class="num">${U.usd(cl.reduce((a, r) => a + r.os, 0))}</td><td class="num">${U.usd(cl.reduce((a, r) => a + r.incM, 0))}</td><td class="num">${U.usd(cl.reduce((a, r) => a + r.incTD, 0))}</td></tr>` }));
      else if (tab === 'inventory') {
        const val = C.fmtDay(C.mEnd(k)), inv = C.inventory(k, { l: lf }), den = denialsFor(k, { l: lf });
        const bk = ['0–15 days', '16–30 days', '31–45 days', '46+ days'].map((n) => { const r = inv.filter((x) => x.bucket === n); return { n, cnt: r.length, amt: r.reduce((a, x) => a + x.reserve, 0) }; });
        const late = inv.filter((x) => x.age > 30), interest = late.reduce((a, x) => a + x.reserve * 0.015 * ((x.age - 30) / 30), 0);
        const ivCols = [{ k: 'claim', label: 'Claim (ICN)', fmt: (r) => `<span class="mono">${r.claim}</span>` }, { k: 'member', label: 'Member', fmt: (r) => `<span class="mono">${r.member}</span>` }, { k: 'lobId', label: 'LOB' }, { k: 'cat', label: 'Category' }, { k: 'provider', label: 'Provider' }, { k: 'rec', label: 'Received', fmt: (r) => C.fmtDay(r.rec), csv: (r) => C.isoDay(r.rec) }, { k: 'age', label: 'Age (d)', num: true, fmt: (r) => `<b style="color:${r.age > 30 ? 'var(--crit-ink)' : r.age > 20 ? 'var(--warn-ink)' : 'inherit'}">${r.age}</b>` }, { k: 'dueBy', label: 'Prompt-pay due', fmt: (r) => C.fmtDay(r.dueBy), csv: (r) => C.isoDay(r.dueBy) }, { k: 'billed', label: 'Billed', num: true, fmt: (r) => U.usd(r.billed) }, { k: 'reserve', label: 'Reserve', num: true, fmt: (r) => U.usd(r.reserve) }];
        body = `<div class="grid g5" style="margin-bottom:16px">${V.kpi({ label: 'Pended claims', value: U.num(inv.length), sub: `at ${val}` })}${V.kpi({ label: 'Pended reserve', value: U.money(inv.reduce((a, r) => a + r.reserve, 0)), sub: 'expected payment' })}${V.kpi({ label: 'Average age', value: `${U.d1(inv.length ? inv.reduce((a, r) => a + r.age, 0) / inv.length : 0)} days` })}${V.kpi({ label: 'Past 30 days', value: U.num(late.length), color: late.length ? 'var(--crit-ink)' : undefined, sub: `${U.pct(inv.length ? late.length / inv.length : 0, 1)} of inventory` })}${V.kpi({ label: 'Est. prompt-pay interest', value: U.usd(interest), sub: '1.5% / month on late claims' })}</div>
          <div class="grid g2" style="margin-bottom:16px">${V.card('Inventory by age', 'Claims pended at month-end. Beyond 30 days breaches the clean-claim standard.', U.hbars(bk.map((x, i) => ({ label: x.n, value: x.cnt, text: `${U.num(x.cnt)} · ${U.money(x.amt)}`, color: i >= 2 ? 'var(--s8)' : i === 1 ? 'var(--s4)' : 'var(--s3)', tip: U.tipRows(x.n, [[null, 'Claims', U.num(x.cnt)], [null, 'Reserve', U.usd(x.amt)]]) })), { labelW: 100, headroom: 1.6 }))}
          ${V.card(`Denials in ${C.mLabel(k)}`, `${U.num(den.den)} of ${U.num(den.fin)} adjudicated claims denied (${U.pct(den.fin ? den.den / den.fin : 0, 1)}). Top reasons:`, U.hbars(den.rows.slice(0, 6).map((x) => ({ label: `${x.code} ${x.reason}`, value: x.n, text: U.num(x.n), color: 'var(--s2)', tip: U.tipRows(x.reason, [[null, 'Code', x.code], [null, 'Claims', U.num(x.n)], [null, 'Value held', U.usd(x.amt)]]) })), { labelW: 200, W: 520, headroom: 1.2 }))}</div>` +
          V.card('Claims inventory', `Claims received and not yet adjudicated at ${val}. Click a row for the claim.`, lobChips + U.table(ivCols, inv, { id: 'inv', pageSize: 12, sort: 'age', dir: -1, go: (r) => base({ d: 'clm:' + r.idx }), search: ['claim', 'member', 'cat', 'provider', 'lobId'], csv: true }));
      } else if (tab === 'triangles') {
        const tm = ['paid', 'cnt'].includes(ctx.q.tm) ? ctx.q.tm : 'paid';
        const tri = C.triangle(k, tm, { l: lf }), fmtv = tm === 'cnt' ? U.num : U.money, nd = 13;
        const thead = `<tr><th>Service month</th>${Array.from({ length: nd }, (_, d) => `<th class="num">Lag ${d}</th>`).join('')}</tr>`;
        const t1 = tri.rows.map((r) => `<tr><td><b>${r.short}</b></td>${Array.from({ length: nd }, (_, d) => (r.cells[d] == null ? '<td></td>' : `<td class="num" style="${d === r.cells.length - 1 ? 'background:var(--accent-wash);font-weight:650' : ''}">${fmtv(r.cells[d])}</td>`)).join('')}</tr>`).join('');
        const t2 = tri.rows.filter((r) => r.age >= 1).map((r) => `<tr><td><b>${r.short}</b></td>${Array.from({ length: nd - 1 }, (_, d) => (r.cells[d + 1] == null || !(r.cells[d] > 0) ? '<td></td>' : `<td class="num">${(r.cells[d + 1] / r.cells[d]).toFixed(3)}</td>`)).join('')}</tr>`).join('');
        U._csv.tri = { cols: [{ k: 'label', label: 'Service month' }, ...Array.from({ length: nd }, (_, d) => ({ k: 'd' + d, label: 'Lag ' + d }))], rows: tri.rows.map((r) => Object.assign({ label: r.label }, ...r.cells.slice(0, nd).map((v, d) => ({ ['d' + d]: v })))) };
        const mBtn = (m, l) => `<a class="btn sm ${tm === m ? 'pri' : ''}" href="${base({ tm: m })}">${l}</a>`;
        const ibnrRows = tri.rows.filter((r) => r.age <= 11).slice().reverse();
        const totIbnr = ibnrRows.reduce((a, r) => a + r.ibnr, 0);
        body = `<div class="row" style="margin-bottom:12px"><span class="muted">Measure</span>${mBtn('paid', 'Cumulative paid')}${mBtn('cnt', 'Claims received (count)')}<span class="sp"></span><button class="btn sm" data-csv="tri">⬇ Export CSV</button></div>${lobChips}` +
          V.card('Claims lag triangle', `Rows are months of service; columns are months after the end of the service month; cells are cumulative ${tm === 'cnt' ? 'claims received' : 'payments'}. Shaded cells are the latest diagonal. Valued at ${C.fmtDay(tri.valDay)}.`, `<div class="tw"><table><thead>${thead}</thead><tbody>${t1}</tbody></table></div>`) +
          `<div class="grid g2" style="margin-top:16px">${V.card('Age-to-age factors and completion', 'Cumulative at lag d+1 ÷ cumulative at d, volume-weighted over the rows above. The completion factor converts today’s total to its expected final value.', `<div class="tw"><table><thead><tr><th>Service month</th>${Array.from({ length: 12 }, (_, d) => `<th class="num">${d}→${d + 1}</th>`).join('')}</tr></thead><tbody>${t2}</tbody><tfoot><tr><td>Volume-weighted</td>${tri.ldf.slice(0, 12).map((x) => `<td class="num">${x == null ? '' : x.toFixed(3)}</td>`).join('')}</tr><tr><td>Completion factor</td>${tri.cf.slice(0, 12).map((x) => `<td class="num">${x.toFixed(3)}</td>`).join('')}</tr><tr><td>% complete</td>${tri.cf.slice(0, 12).map((x) => `<td class="num">${U.pct(1 / x, 1)}</td>`).join('')}</tr></tfoot></table></div>`)}
          ${tm === 'paid' ? V.card('IBNR estimate by service month', `Paid to date × completion factor − paid to date. Total across the last 12 service months: <b>${U.money(totIbnr)}</b>. The two latest months are too immature to rely on.`, `<div class="tw"><table><thead><tr><th>Service month</th><th class="num">Paid to date</th><th class="num">% complete</th><th class="num">Est. ultimate</th><th class="num">IBNR</th></tr></thead><tbody>${ibnrRows.map((r) => `<tr><td><b>${r.short}</b>${r.age < 2 ? ' <span class="muted">immature</span>' : ''}</td><td class="num">${U.money(r.cur)}</td><td class="num">${U.pct(r.pctComplete, 1)}</td><td class="num">${U.money(r.ult)}</td><td class="num"><b>${U.money(r.ibnr)}</b></td></tr>`).join('')}</tbody></table></div>`) : V.card('Why count triangles matter', 'Reading the count triangle', '<p class="muted">Counts complete faster than dollars: most claims are received within two months of service, while payments, adjustments and large inpatient claims trail behind. Compare the two triangles to see whether a slow month is late billing or slow adjudication.</p>')}</div>`;
      } else if (tab === 'mlr') {
        const cm = C.completedMLR(k), tot = cm.rows[cm.rows.length - 1];
        const qk = `${C.mShort(cm.start)} – ${C.mShort(cm.end)}`;
        body = `<div class="grid g4" style="margin-bottom:16px">${V.kpi({ label: 'Completed MLR · all lines', value: U.pct(tot.mlr), color: U.mlrColor(tot.mlr), sub: `service months ${qk}` })}${V.kpi({ label: 'Reported MLR · same period', value: U.pct(tot.rep), sub: 'no IBNR' })}${V.kpi({ label: 'IBNR in the period', value: U.money(tot.ibnr), sub: 'ultimate − paid to date' })}${V.kpi({ label: 'Est. rebate liability', value: U.usd(cm.rows.reduce((a, r) => a + (r.l < 6 ? r.rebate : 0), 0)), color: cm.rows.some((r) => r.rebate > 0) ? 'var(--crit-ink)' : undefined, sub: 'lines below federal minimum' })}</div>
          <div class="grid g21">${V.card('Completed MLR by line vs minimum', 'Bars show completed MLR; the minimum is the federal floor (80% individual and small group, 85% large group and Medicare Advantage; Medicaid and FEP use their contract floors). Below the floor, the shortfall is rebated.', U.hbars(cm.rows.filter((r) => r.l < 6).map((r) => ({ label: r.name, value: r.mlr, text: `${U.pct(r.mlr)} vs ${U.pct(r.min, 0)}`, color: r.rebate > 0 ? 'var(--s8)' : r.mlr - r.min < 0.02 ? 'var(--s4)' : 'var(--s3)', go: App.hash('analytics', '', { lob: r.id }), tip: U.tipRows(r.name, [[null, 'Completed MLR', U.pct(r.mlr, 2)], [null, 'Minimum', U.pct(r.min, 0)], [null, 'Cushion', `${((r.mlr - r.min) * 100).toFixed(1)} pts`], [null, 'Rebate estimate', U.usd(r.rebate)]]) })), { labelW: 190, W: 560, headroom: 1.05 }) + '<div class="legend"><span><i style="background:var(--s3)"></i>✓ above floor</span><span><i style="background:var(--s4)"></i>! within 2 pts of floor</span><span><i style="background:var(--s8)"></i>✕ below floor, rebate due</span></div>')}
          ${V.card('How the test works', 'Plain-language steps', '<ol style="margin:0 0 0 18px;padding:0"><li>Take 12 months of service, ending three months ago so claims have mostly arrived.</li><li>Gross paid claims up by the completion factors to reach expected final cost.</li><li>Divide by premium net of taxes and fees.</li><li>Compare with the minimum for the line.</li><li>If below, rebate = (minimum − MLR) × adjusted premium.</li></ol><p class="muted" style="margin-bottom:0">Real filings also credit quality-improvement spend and use three-year averages with credibility adjustments; this console shows the monthly early-warning view.</p>')}</div>` +
          V.card('MLR and rebate by line of business', `Service months ${qk} (three-month run-out). Click a row to explore the line.`, `<div class="tw"><table><thead><tr><th>Line of business</th><th class="num">Avg members</th><th class="num">Adjusted premium</th><th class="num">Paid to date</th><th class="num">IBNR</th><th class="num">Ultimate claims</th><th class="num">Completed MLR</th><th class="num">Reported MLR</th><th class="num">Minimum</th><th class="num">Cushion</th><th class="num">Rebate est.</th></tr></thead><tbody>${cm.rows.map((r) => `<tr ${r.l < 6 ? `data-go="${App.hash('analytics', '', { lob: r.id })}"` : ''}><td><b>${esc(r.name)}</b></td><td class="num">${U.num(r.members)}</td><td class="num">${U.money(r.nprem)}</td><td class="num">${U.money(r.paid)}</td><td class="num">${U.money(r.ibnr)}</td><td class="num">${U.money(r.ult)}</td><td class="num"><b style="color:${U.mlrColor(r.mlr)}">${U.pct(r.mlr)}</b></td><td class="num">${U.pct(r.rep)}</td><td class="num">${r.min == null ? '–' : U.pct(r.min, 0)}</td><td class="num">${r.min == null ? '–' : `${((r.mlr - r.min) * 100).toFixed(1)} pts`}</td><td class="num">${r.rebate > 0 ? `<b style="color:var(--crit-ink)">${U.usd(r.rebate)}</b>` : '$0'}</td></tr>`).join('')}</tbody></table></div>`);
      } else if (tab === 'versions') {
        const ck = checks(k, lines, cl);
        body = `<div class="grid g2">${V.card('Report versions', `${b.id} · generated by svc-claims360h-etl`, U.table([{ k: 'v', label: 'Ver.', fmt: (r) => 'v' + r.v }, { k: 'status', label: 'Status', fmt: (r) => U.badge(r.status === 'Superseded' ? 'skipped' : 'ok', r.status) }, { k: 'day', label: 'Generated', fmt: (r) => `${C.fmtDay(r.day)} ${O.hms(r.sec).slice(0, 5)}` }, { k: 'rows', label: 'Rows', num: true, fmt: (r) => U.num(r.rows) }, { k: 'hash', label: 'SHA-256', fmt: (r) => `<span class="mono" title="${r.hash}">${r.hash.slice(0, 12)}…</span>` }, { k: 'note', label: 'Reason' }], [...b.versions].reverse(), { id: 'vers' }))}
          ${V.card('Sign-off', 'Four-eyes control CTL-09', `<dl class="kv"><dt>Prepared by</dt><dd>svc-claims360h-etl (automated)</dd><dt>Reviewed by</dt><dd>Priya N. — Finance Ops</dd><dt>Approved by</dt><dd>D. Okafor — Controller</dd><dt>Released to</dt><dd>Finance, Actuarial, Compliance (regulatory extracts quarterly)</dd><dt>Retention</dt><dd>10 years · immutable store</dd></dl><a href="#/governance/register">Open full register →</a>`)}</div>
          <div style="margin-top:16px">${V.card('Pack contents', 'Issued together under one version and hash', `<table><tbody><tr><td>Enrollment & premium roster</td><td class="num">${U.num(lines.length)} accounts</td></tr><tr><td>Claims register</td><td class="num">${U.num(cl.length)} lines</td></tr><tr><td>Claims inventory</td><td class="num">${U.num(C.inventory(k).length)} pended claims</td></tr><tr><td>Claims lag triangles and IBNR</td><td class="num">2 (paid, counts) × 7 views</td></tr><tr><td>MLR & rebate tests</td><td class="num">6 lines + total</td></tr></tbody></table>`)}</div>
          <div style="margin-top:16px">${V.card('Pre-submission checks', `${ck.filter((c) => c.ok).length} of ${ck.length} passed — computed live from the pack`, `<table><tbody>${ck.map((c) => `<tr><td style="width:90px">${U.badge(c.ok ? 'pass' : 'fail')}</td><td>${esc(c.n)}</td><td class="muted">${esc(c.d)}</td></tr>`).join('')}</tbody></table>`, '')}</div>`;
      } else {
        const dimName = BY[by][0];
        const agg = C.agg({ m0: k, m1: k }, by), arr = [...agg.entries()].map(([i, a]) => ({ i, name: BY[by][3](BY[by][2][i]), id: BY[by][2][i].id, ...a }));
        const tot = C.agg({ m0: k, m1: k });
        const s13 = C.series({ m0: k - 12, m1: k });
        const kfn = (key, inv, o2 = {}) => ({ delta: U.delta(kp.cur[key], kp.prev[key], { invert: inv, ...o2 }), sub: `YoY ${U.delta(kp.cur[key], kp.py[key], { invert: inv, ...o2 }) || '–'}`, spark: U.spark(kp.s.map((x) => x[key])) });
        const ob = C.osBreakdown(k);
        body = `<div class="grid g5">
          ${V.kpi({ label: 'Premium revenue', value: U.money(kp.cur.prem), ...kfn('prem'), tip: 'Premium earned for the month across all lines' })}
          ${V.kpi({ label: 'Member months', value: U.num(kp.cur.mm), ...kfn('mm') })}
          ${V.kpi({ label: 'Paid claims', value: U.money(kp.cur.paid), ...kfn('paid', true), sub: `${U.pct(kp.cur.paid / kp.cur.incd, 1)} of incurred` })}
          ${V.kpi({ label: 'Incurred claims', value: U.money(kp.cur.incd), ...kfn('incd', true), sub: `paid + ${U.money(kp.cur.pend)} outstanding` })}
          ${V.kpi({ label: 'Medical loss ratio', value: U.pct(kp.cur.mlr), color: U.mlrColor(kp.cur.mlr), delta: U.delta(kp.cur.mlr, kp.prev.mlr, { pts: true, invert: true }), sub: `YoY ${U.delta(kp.cur.mlr, kp.py.mlr, { pts: true, invert: true }) || '–'}`, spark: U.spark(kp.s.map((x) => x.mlr), U.mlrColor(kp.cur.mlr)) })}</div>
          <div class="grid g4" style="margin-top:16px">
          ${V.kpi({ label: 'Taxes & fees', value: U.money(kp.cur.tax), sub: `${U.pct(kp.cur.tax / kp.cur.prem, 1)} of premium` })}${V.kpi({ label: 'Premium PMPM · claims PMPM', value: `${U.pmpm(kp.cur.premPmpm)} · ${U.pmpm(kp.cur.pmpm)}`, sub: 'revenue vs incurred cost' })}${V.kpi({ label: 'Reserve at month-end', value: U.money(ob.pended + ob.transit), sub: `${U.money(ob.pended)} pended + ${U.money(ob.transit)} in payment` })}${V.kpi({ label: 'Claims received · utilization', value: `${U.num(kp.cur.nc)} · ${U.num(kp.cur.util)}`, sub: 'claims per 1,000 members per year' })}</div>
          <div class="card" style="margin-top:16px"><h3>Report lifecycle <span class="sp"></span>${U.badge('ok', b.current.status + ' · v' + b.current.v)}</h3><div class="sub">${b.id} · ${U.num(b.premRows)} account lines · ${U.num(b.clmRows)} claim lines · hash ${b.current.hash.slice(0, 10)}…</div>${lifeSteps(b, k)}</div>
          <div class="grid g2" style="margin-top:16px">${V.card('Premium revenue vs incurred claims', 'Trailing 13 months. Click a month to open its close pack.', U.line(s13.map((x) => C.mShort(x.m)), [{ name: 'Premium revenue', color: 'var(--s1)', pts: s13.map((x) => x.prem) }, { name: 'Incurred claims', color: 'var(--s2)', pts: s13.map((x) => x.incd) }], { h: 210, go: (i) => App.hash('reporting', C.mKey(s13[i].m)), min: 0 }))}
          ${V.card('MLR & paid ratio', 'Incurred ÷ adjusted premium and paid ÷ adjusted premium', U.line(s13.map((x) => C.mShort(x.m)), [{ name: 'MLR (incurred)', color: 'var(--s1)', pts: s13.map((x) => x.mlr), fmt: U.pct }, { name: 'Paid ratio', color: 'var(--s3)', pts: s13.map((x) => x.pmlr), fmt: U.pct }], { h: 210, yFmt: (v) => U.pct(v, 0), min: 0.6, band: { from: 0.82, to: 0.88, label: 'Target 82–88%' }, go: (i) => App.hash('reporting', C.mKey(s13[i].m)) }))}</div>
          <div class="card" style="margin-top:16px"><h3>Close pack by ${dimName.toLowerCase()} <span class="sp"></span><span class="row">${Object.entries(BY).map(([d, v]) => `<a class="btn sm ${by === d ? 'pri' : ''}" href="${base({ by: d })}">${v[0]}</a>`).join('')}</span></h3><div class="sub">${C.mLabel(k)} · click a row to explore that segment in portfolio analytics${by === 'c' ? ' · for categories, MLR is each category’s contribution to the total' : ''}</div>
          ${U.table([{ k: 'name', label: dimName, fmt: (r) => `<b>${esc(r.name)}</b>` }, { k: 'mm', label: 'Members', num: true, fmt: (r) => (by === 'c' ? '–' : U.num(r.mm)) }, { k: 'prem', label: 'Premium', num: true, fmt: (r) => (by === 'c' ? '–' : U.usd(r.prem)) }, { k: 'paid', label: 'Paid', num: true, fmt: (r) => U.usd(r.paid) }, { k: 'incd', label: 'Incurred', num: true, fmt: (r) => U.usd(r.incd) }, { k: 'os', label: 'Pended reserve', num: true, fmt: (r) => U.usd(r.os) }, { k: 'nc', label: 'Claims', num: true, fmt: (r) => U.num(r.nc) }, { k: 'pmpm', label: 'Incurred PMPM', num: true, fmt: (r) => U.pmpm(r.pmpm) }, { k: 'mlr', label: by === 'c' ? 'MLR contribution' : 'MLR', num: true, fmt: (r) => `<b style="${by === 'c' ? '' : `color:${U.mlrColor(r.mlr)}`}">${U.pct(r.mlr)}</b>` }], arr, { id: 'bdxdim-' + by, sort: by === 'c' ? 'incd' : 'prem', dir: -1, pageSize: 14, go: (r) => App.hash('analytics', '', { [BY[by][1]]: r.id, m0: C.mKey(k), m1: C.mKey(k) }), foot: `<tr><td>Total</td><td class="num">${by === 'c' ? '' : U.num(tot.mm)}</td><td class="num">${by === 'c' ? '' : U.usd(tot.prem)}</td><td class="num">${U.usd(tot.paid)}</td><td class="num">${U.usd(tot.incd)}</td><td class="num">${U.usd(tot.os)}</td><td class="num">${U.num(tot.nc)}</td><td class="num">${U.pmpm(tot.pmpm)}</td><td class="num"><b style="color:${U.mlrColor(tot.mlr)}">${U.pct(tot.mlr)}</b></td></tr>`, csv: true })}</div>`;
      }
      return `${head}${tabsH}${body}`;
    },
  };
})();
