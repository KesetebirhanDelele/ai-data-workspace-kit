/* Preview engine page types. A kit's pages (js/kit/kit.js, KIT.pages) pick one of these types by name.
 * Types: overview, dashboard, pipeline, quality, lineage, model, explorer, metrics, checks, semantic, feeds, access, release, tuning, learn, glossary, quiz.
 * Do not edit per kit; add a new type here only if no existing type fits, and document it in preview-template/README.md. */
(function () {
  const E = globalThis.ENGINE, U = globalThis.UI, App = U.App, esc = U.esc;
  const K = () => globalThis.KIT;
  const T = App.types;

  // ---------- shared helpers ----------
  const PERIODS = [['L12', 'Last 12 months'], ['M', 'Latest month'], ['ALL', 'All months']];
  function filterOf(page, ctx) {
    const f = { months: E.periodMonths(ctx.q.period || page.period || 'L12') };
    for (const d of page.filters || []) if (ctx.q[d]) f[d] = ctx.q[d];
    return f;
  }
  function priorOf(page, ctx) {
    const p = ctx.q.period || page.period || 'L12';
    const prev = p === 'M' ? 'MLY' : p === 'L12' ? 'P12' : null;
    if (!prev) return null;
    const f = filterOf(page, ctx); f.months = E.periodMonths(prev); return f;
  }
  function filterBar(page, ctx) {
    const per = ctx.q.period || page.period || 'L12';
    const sel = (key, label, opts, cur) => `<label class="fl"><span>${esc(label)}</span><select class="search" data-sel>${opts.map(([v, t]) => `<option value="${esc(App.withQ(ctx, { [key]: v }))}" ${String(cur || '') === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
    let h = sel('period', 'Period', PERIODS, per);
    for (const d of page.filters || []) {
      const dim = K().dims[d] || { label: d };
      h += sel(d, dim.label, [['', 'All']].concat(E.dimValues(d).map((v) => [v, v])), ctx.q[d]);
    }
    const chips = (page.filters || []).filter((d) => ctx.q[d]).map((d) => `<button class="chip x" data-go="${esc(App.withQ(ctx, { [d]: null }))}">${esc((K().dims[d] || {}).label || d)}: <b>${esc(ctx.q[d])}</b> ✕</button>`).join('');
    return `<div class="filters">${h}</div>${chips ? `<div class="chips">${chips}<span class="muted" style="font-size:12px">Click a chip to remove the filter.</span></div>` : ''}`;
  }
  function head(page, extra) {
    return `<div class="ph"><div><h1>${esc(page.title)}</h1>${page.intro ? `<p>${page.intro}</p>` : ''}</div><span class="sp"></span>${extra || ''}</div>`;
  }
  function kpiCard(id, f, prior) {
    const m = K().metrics[id]; const v = E.metric(id, f);
    const pv = prior && !m.noDelta ? E.metric(id, prior) : null;
    const d = pv != null ? U.delta(v, pv, { pts: m.fmt === 'pct', invert: m.good === 'down' }) : '';
    return `<div class="card kpi" data-go="${esc(metricLink(id))}" title="Open in the metric dictionary"><div class="l">${esc(m.label)}</div><div class="v">${E.metricFmt(id, v)}</div><div class="d">${d}${d ? `<span>vs ${prior.months.length === 1 ? 'same month last year' : 'prior 12 months'}</span>` : ''}</div></div>`;
  }
  function metricLink(id) { const p = K().pages.find((x) => x.type === 'metrics'); return p ? `#/${p.id}?d=metric:${id}` : '#/'; }
  /** Replace {{metric:id}}, {{metric:id:PERIOD}}, {{metric:id:PERIOD:col=value}} in kit-written HTML with live values. */
  function live(html) {
    return String(html || '').replace(/\{\{metric:(\w+)(?::([\w-]+))?(?::([^}]+))?\}\}/g, (_, id, per, flt) => {
      const f = { months: E.periodMonths(per || 'L12') };
      if (flt) flt.split(',').forEach((kv) => { const [k, v] = kv.split('='); f[k] = v; });
      try { return `<b class="livev" title="Live value from the generator">${E.metricFmt(id, E.metric(id, f))}</b>`; } catch (err) { return `[unknown metric ${esc(id)}]`; }
    });
  }
  App.live = live;
  const kgrid = (n) => (n >= 5 ? 'g5' : n === 4 ? 'g4' : n === 3 ? 'g3' : 'g2');

  function chart(c, page, ctx, f) {
    const M = K().metrics;
    if (c.kind === 'trend') {
      const months = E.allMonths.slice(-(c.months || 24));
      const base = Object.assign({}, f); delete base.months;
      const series = c.metrics.map((id, i) => ({ name: M[id].label, color: U.SC[i], fmt: (v) => E.metricFmt(id, v), pts: months.map((m) => E.metric(id, Object.assign({}, base, { months: [m] }))) }));
      const fmt = M[c.metrics[0]].fmt;
      return `<div class="card"><h3>${esc(c.title || 'Trend')}</h3><div class="sub">${esc(c.sub || 'Monthly, ' + E.monthLabel(months[0]) + ' to ' + E.monthLabel(months[months.length - 1]))}</div>${U.line(months.map(E.monthLabel), series, { yFmt: (v) => E.format(fmt, v), area: series.length === 1, min: c.min })}</div>`;
    }
    if (c.kind === 'bars') {
      const vals = E.dimValues(c.by).map((v) => ({ label: String(v), value: E.metric(c.metric, Object.assign({}, f, { [c.by]: v })) }));
      if (c.sort !== false) vals.sort((a, b) => (b.value || 0) - (a.value || 0));
      const items = vals.map((d, i) => ({ ...d, color: c.color || U.SC[c.colorBy ? i % 8 : 0], text: E.metricFmt(c.metric, d.value), tip: U.tipRows(d.label, [[null, M[c.metric].label, E.metricFmt(c.metric, d.value)]]) + '<div class="muted">Click to filter</div>', go: (page.filters || []).includes(c.by) ? App.withQ(ctx, { [c.by]: d.label }) : null }));
      return `<div class="card"><h3>${esc(c.title || M[c.metric].label + ' by ' + ((K().dims[c.by] || {}).label || c.by))}</h3><div class="sub">${esc(c.sub || E.periodLabel(ctx.q.period || page.period || 'L12'))}</div>${U.hbars(items, { fmt: (v) => E.metricFmt(c.metric, v) })}</div>`;
    }
    if (c.kind === 'table') {
      const vals = E.dimValues(c.by);
      const rows = vals.map((v) => { const r = { k: v }; for (const id of c.metrics) r[id] = E.metric(id, Object.assign({}, f, { [c.by]: v })); return r; });
      const tot = { k: 'Total' }; for (const id of c.metrics) tot[id] = E.metric(id, f);
      const cols = [{ k: 'k', label: (K().dims[c.by] || {}).label || c.by }].concat(c.metrics.map((id) => ({ k: id, label: M[id].label, num: true, fmt: (r) => E.metricFmt(id, r[id]), csv: (r) => r[id] })));
      const foot = `<tr>${cols.map((col, i) => `<td class="${i ? 'num' : ''}">${i ? E.metricFmt(col.k, tot[col.k]) : 'Total'}</td>`).join('')}</tr>`;
      return `<div class="card"><h3>${esc(c.title || 'Breakdown')}</h3><div class="sub">${esc(c.sub || E.periodLabel(ctx.q.period || page.period || 'L12'))}</div>${U.table(cols, rows, { id: page.id + '-' + c.by, pageSize: 20, csv: true, sort: c.metrics[0], foot, go: (page.filters || []).includes(c.by) ? (r) => App.withQ(ctx, { [c.by]: r.k }) : null })}</div>`;
    }
    if (c.kind === 'note') return `<div class="card"><h3>${esc(c.title || 'Note')}</h3><div class="prose">${live(c.html)}</div></div>`;
    return `<div class="card">Unknown chart kind "${esc(c.kind)}"</div>`;
  }
  function layout(cards, cols) { return `<div class="grid ${cols === 1 ? '' : 'g2'}" style="margin-top:16px">${cards.join('')}</div>`; }

  // ---------- overview ----------
  T.overview = {
    render(page, ctx) {
      const D = E.load(), runs = D.ops.runs || [], last = runs[0];
      const rules = E.runRules(), warn = rules.filter((r) => r.status === 'warn').length, fail = rules.filter((r) => r.status === 'fail').length;
      const f = filterOf(page, ctx), pr = priorOf(page, ctx);
      const ring = last ? (last.status === 'failed' ? 'fail' : last.status === 'warning' || warn ? 'warn' : 'ok') : warn ? 'warn' : 'ok';
      const pipePage = K().pages.find((p) => p.type === 'pipeline'), dqPage = K().pages.find((p) => p.type === 'quality');
      const status = `<div class="big-status"><div class="ring ${ring}">${ring === 'ok' ? '✓' : ring === 'warn' ? '!' : '✕'}</div><div><h2>${last ? (last.status === 'failed' ? 'Last run failed' : 'Data is ready, ' + (warn ? warn + ' warning' + (warn > 1 ? 's' : '') + ' open' : 'no open warnings')) : 'Data loaded'}</h2><span class="muted">Data as of ${esc(E.dayLabel(K().meta.asOf))}</span></div>
        <div class="meta">${last ? `<div>Last run<b>${esc(last.start.replace('T', ' ').slice(0, 16))} UTC</b></div><div>Duration<b>${E.fmt.dur(last.durationSec)}</b></div>` : ''}<div>Data quality<b>${rules.length - warn - fail} of ${rules.length} rules pass</b></div></div></div>`;
      const kpis = `<div class="grid ${kgrid((page.kpis || []).length)}" style="margin-top:16px">${(page.kpis || []).map((id) => kpiCard(id, f, pr)).join('')}</div>`;
      const att = [];
      if (last && last.status === 'failed') att.push(['crit', 'Last pipeline run failed', last.stages.find((s) => s.status === 'failed')?.msg || 'See the run log', pipePage ? `#/${pipePage.id}?d=run:${last.id}` : null]);
      for (const r of rules.filter((x) => x.status === 'warn' || x.status === 'fail')) att.push([r.status === 'fail' ? 'crit' : 'warn', `${r.id}: ${r.name}`, `${E.fmt.num(r.failed)} of ${E.fmt.num(r.checked)} rows. ${r.owner ? 'Owner: ' + r.owner + '.' : ''}`, dqPage ? `#/${dqPage.id}?d=rule:${r.id}` : null]);
      for (const a of K().attention ? K().attention(E) : []) att.push(a);
      const attention = `<div class="card"><h3>Needs attention</h3><div class="sub">Open items a person must look at</div><div class="stack">${att.length ? att.map(([lv, t, s, go]) => `<div class="alert ${lv}"${go ? ` data-go="${esc(go)}"` : ''}><div class="ic">${lv === 'crit' ? '✕' : lv === 'warn' ? '!' : 'i'}</div><div><b>${esc(t)}</b><span>${esc(s)}</span></div></div>`).join('') : '<div class="alert ok"><div class="ic">✓</div><div><b>Nothing open</b><span>All rules pass.</span></div></div>'}</div></div>`;
      const charts = (page.charts || []).map((c) => chart(c, page, ctx, f));
      return head(page) + status + kpis + `<div class="grid g21" style="margin-top:16px">${charts[0] || ''}${attention}</div>` + (charts.length > 1 ? layout(charts.slice(1)) : '');
    },
  };

  // ---------- dashboard ----------
  T.dashboard = {
    render(page, ctx) {
      const f = filterOf(page, ctx), pr = priorOf(page, ctx);
      const look = page.look ? `<span class="pill" title="In your real build this page is made in ${esc(page.look)}">Built in ${esc(page.look)}</span>` : '';
      const kpis = (page.kpis || []).length ? `<div class="grid ${kgrid(page.kpis.length)}">${page.kpis.map((id) => kpiCard(id, f, pr)).join('')}</div>` : '';
      const charts = (page.charts || []).map((c) => chart(c, page, ctx, f));
      const full = charts.filter((_, i) => (page.charts[i].wide)), half = charts.filter((_, i) => !page.charts[i].wide);
      return head(page, look) + filterBar(page, ctx) + kpis + full.map((c) => `<div style="margin-top:16px">${c}</div>`).join('') + (half.length ? layout(half) : '');
    },
  };

  // ---------- pipeline ----------
  const stageBar = (stages, run, go) => `<div class="stagebar">${stages.map((s) => { const rs = run.stages.find((x) => x.id === s.id) || { status: 'pending' }; return `<div class="stg ${rs.status}"${go ? ` data-go="${esc(go)}"` : ''} title="${esc(s.desc || '')}"><b>${esc(s.name)}</b>${esc(s.tool || '')}<br><span class="muted">${rs.sec != null ? E.fmt.dur(rs.sec) : rs.status}</span>${rs.rows != null ? ` · ${E.fmt.num(rs.rows)} rows` : ''}</div>`; }).join('')}</div>`;
  T.pipeline = {
    render(page, ctx) {
      const D = E.load(), stages = D.ops.stages || [], runs = D.ops.runs || [];
      if (!runs.length) return head(page) + '<div class="card">No pipeline runs in this kit.</div>';
      const cur = App.sim ? App.sim.run : runs[0];
      const ok = runs.filter((r) => r.status !== 'failed').length;
      const top = `<div class="card"><h3>${App.sim ? 'Run in progress' : 'Latest run'} <span class="sp"></span>${U.badge(cur.status)}</h3><div class="sub">${esc(cur.id)} · ${esc(cur.trigger)} · started ${esc(cur.start.replace('T', ' ').slice(0, 16))} UTC</div>${stageBar(stages, cur, App.sim ? null : App.withQ(ctx, { d: 'run:' + cur.id }))}</div>`;
      const durs = runs.slice(0, 30).reverse().map((r) => ({ label: r.start.slice(5, 10), value: r.durationSec / 60, color: r.status === 'failed' ? 'var(--crit)' : r.status === 'warning' ? 'var(--warn)' : 'var(--s1)', tip: U.tipRows(r.id, [[null, 'Status', r.status], [null, 'Duration', E.fmt.dur(r.durationSec)]]), go: App.withQ(ctx, { d: 'run:' + r.id }) }));
      const stats = `<div class="grid g4" style="margin-top:16px"><div class="card kpi"><div class="l">Runs (last 30)</div><div class="v">${Math.min(30, runs.length)}</div></div><div class="card kpi"><div class="l">Success rate</div><div class="v">${E.fmt.pct(ok / runs.length)}</div></div><div class="card kpi"><div class="l">Median duration</div><div class="v">${E.fmt.dur([...runs].map((r) => r.durationSec).sort((a, b) => a - b)[Math.floor(runs.length / 2)])}</div></div><div class="card kpi"><div class="l">Schedule</div><div class="v" style="font-size:18px;margin-top:10px">${esc(D.ops.schedule || 'Daily')}</div></div></div>`;
      const chartCard = `<div class="card" style="margin-top:16px"><h3>Run duration (minutes)</h3><div class="sub">Red = failed, amber = finished with warnings. Click a bar for the run log.</div>${U.cols(durs, { yFmt: (v) => v.toFixed(0) })}</div>`;
      const cols = [{ k: 'id', label: 'Run', fmt: (r) => `<span class="mono">${esc(r.id)}</span>` }, { k: 'start', label: 'Started (UTC)', fmt: (r) => esc(r.start.replace('T', ' ').slice(0, 16)) }, { k: 'trigger', label: 'Trigger' }, { k: 'status', label: 'Status', fmt: (r) => U.badge(r.status) }, { k: 'durationSec', label: 'Duration', num: true, fmt: (r) => E.fmt.dur(r.durationSec) }, { k: 'rows', label: 'Rows loaded', num: true, fmt: (r) => E.fmt.num(r.rows) }];
      const hist = `<div class="card" style="margin-top:16px"><h3>Run history</h3><div class="sub">Click a run to see each stage and the log</div>${U.table(cols, runs, { id: 'runs', pageSize: 10, go: (r) => App.withQ(ctx, { d: 'run:' + r.id }) })}</div>`;
      const stageCols = [{ k: 'name', label: 'Stage' }, { k: 'tool', label: 'Tool' }, { k: 'desc', label: 'What it does' }];
      const stageCard = `<div class="card" style="margin-top:16px"><h3>Stages</h3><div class="sub">What each step of the pipeline does</div>${U.table(stageCols, stages, { id: 'stages', pageSize: 20 })}</div>`;
      return head(page) + top + stats + chartCard + hist + stageCard;
    },
  };
  App.drawers.run = (id) => {
    const D = E.load(), run = (D.ops.runs || []).find((r) => r.id === id); if (!run) return '<p>Run not found.</p>';
    const log = (run.log || []).map(([t, lv, msg]) => `<div><span class="t">${esc(t)}</span> <span class="${lv}">${esc(lv)}</span> ${esc(msg)}</div>`).join('');
    return `<h2>${esc(run.id)}</h2><p class="muted">${esc(run.trigger)} · ${U.badge(run.status)}</p><dl class="kv"><dt>Started</dt><dd>${esc(run.start.replace('T', ' '))} UTC</dd><dt>Duration</dt><dd>${E.fmt.dur(run.durationSec)}</dd><dt>Rows loaded</dt><dd>${E.fmt.num(run.rows)}</dd></dl>${stageBar(D.ops.stages, run)}<h3 style="margin:18px 0 8px">Log</h3><div class="log">${log || 'No log lines.'}</div>`;
  };
  App.runPipeline = function () {
    if (App.sim) return;
    const D = E.load(), stages = D.ops.stages || [], runs = D.ops.runs || []; if (!stages.length) return;
    const pipe = K().pages.find((p) => p.type === 'pipeline');
    const warn = E.runRules().some((r) => r.status === 'warn');
    const now = new Date(), start = now.toISOString().slice(0, 19);
    const base = runs.find((r) => r.status !== 'failed') || runs[0];
    const run = { id: 'run-manual-' + String(runs.length + 1).padStart(3, '0'), start, trigger: 'Manual (preview)', status: 'running', durationSec: 0, rows: base.rows, stages: [], log: [] };
    App.sim = { run, i: 0 }; location.hash = '#/' + pipe.id;
    const tick = () => {
      const s = stages[App.sim.i];
      if (!s) { run.status = warn ? 'warning' : 'success'; run.log.push([start.slice(11), warn ? 'WARN' : 'INFO', warn ? 'Finished with data quality warnings. See the Data quality page.' : 'Finished successfully.']); runs.unshift(run); App.sim = null; App.go(App.hash(pipe.id, '', { d: 'run:' + run.id })); return; }
      const b = base.stages.find((x) => x.id === s.id) || { sec: 30, rows: null };
      const st = s.quality && warn ? 'warning' : 'success';
      run.stages.push({ id: s.id, status: st, sec: b.sec, rows: b.rows });
      run.durationSec += b.sec;
      run.log.push([start.slice(11), st === 'warning' ? 'WARN' : 'INFO', `${s.name}: ${st === 'warning' ? 'completed with warnings' : 'completed'}${b.rows != null ? ', ' + E.fmt.num(b.rows) + ' rows' : ''}`]);
      App.sim.i++; App.render(); setTimeout(tick, 550);
    };
    App.render(); setTimeout(tick, 400);
  };

  // ---------- data quality ----------
  T.quality = {
    render(page, ctx) {
      const rules = E.runRules();
      const n = (s) => rules.filter((r) => r.status === s).length;
      const kp = `<div class="grid g4"><div class="card kpi"><div class="l">Rules</div><div class="v">${rules.length}</div></div><div class="card kpi"><div class="l">Pass</div><div class="v" style="color:var(--good-ink)">${n('pass')}</div></div><div class="card kpi"><div class="l">Warnings</div><div class="v" style="color:var(--warn-ink)">${n('warn')}</div></div><div class="card kpi"><div class="l">Failures</div><div class="v" style="color:var(--crit-ink)">${n('fail')}</div></div></div>`;
      const cols = [{ k: 'id', label: 'Rule', fmt: (r) => `<span class="mono">${esc(r.id)}</span>` }, { k: 'name', label: 'Check' }, { k: 'table', label: 'Table', fmt: (r) => `<span class="mono">${esc(r.table)}</span>` }, { k: 'kind', label: 'Type' }, { k: 'severity', label: 'Severity' }, { k: 'checked', label: 'Rows checked', num: true, fmt: (r) => E.fmt.num(r.checked) }, { k: 'failed', label: 'Rows failing', num: true, fmt: (r) => E.fmt.num(r.failed) }, { k: 'status', label: 'Status', fmt: (r) => U.badge(r.status) }];
      return head(page) + kp + `<div class="card" style="margin-top:16px"><h3>Rules</h3><div class="sub">Each rule runs against the generated data every time the page loads. Click a rule for the failing rows.</div>${U.table(cols, rules, { id: 'rules', pageSize: 25, search: ['id', 'name', 'table'], sort: 'failed', go: (r) => App.withQ(ctx, { d: 'rule:' + r.id }) })}</div>`;
    },
  };
  App.drawers.rule = (id) => {
    const r = E.runRules().find((x) => x.id === id); if (!r) return '<p>Rule not found.</p>';
    const keys = r.sample.length ? Object.keys(r.sample[0]).slice(0, 9) : [];
    const tbl = r.sample.length ? `<div class="tw"><table><thead><tr>${keys.map((k) => `<th>${esc(k)}</th>`).join('')}</tr></thead><tbody>${r.sample.map((row) => `<tr>${keys.map((k) => `<td>${esc(row[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="muted">No failing rows.</p>';
    return `<h2>${esc(r.id)}: ${esc(r.name)}</h2><p>${U.badge(r.status)}</p><dl class="kv"><dt>Table</dt><dd class="mono">${esc(r.table)}</dd><dt>Type</dt><dd>${esc(r.kind || '')}</dd><dt>Severity</dt><dd>${esc(r.severity)}</dd><dt>Owner</dt><dd>${esc(r.owner || '–')}</dd><dt>Rows failing</dt><dd>${E.fmt.num(r.failed)} of ${E.fmt.num(r.checked)}</dd></dl><div class="prose">${live(r.why || '')}</div>${r.sql ? `<pre class="sql">${esc(r.sql)}</pre>` : ''}<h3 style="margin:18px 0 8px">Failing rows (first 25)</h3>${tbl}`;
  };

  // ---------- lineage ----------
  T.lineage = {
    render(page, ctx) {
      const L = E.load().ops.lineage || { nodes: [], edges: [] };
      const layers = page.layers || [...new Set(L.nodes.map((n) => n.layer))];
      const colW = page.colW || 210, rowH = 54, nodeW = page.nodeW || 170, nodeH = 38, pad = 20;
      const pos = {};
      let maxRows = 0;
      layers.forEach((ly, ci) => { const ns = L.nodes.filter((n) => n.layer === ly); maxRows = Math.max(maxRows, ns.length); ns.forEach((n, ri) => { pos[n.id] = { x: pad + ci * colW, y: 40 + ri * rowH }; }); });
      const W = pad * 2 + layers.length * colW, H = 50 + maxRows * rowH;
      const sel = ctx.q.sel;
      const up = new Set(), down = new Set();
      if (sel) { const walk = (id, dir, set) => { for (const [a, b] of L.edges) { const nx = dir === 'up' ? (b === id ? a : null) : a === id ? b : null; if (nx && !set.has(nx)) { set.add(nx); walk(nx, dir, set); } } }; walk(sel, 'up', up); walk(sel, 'down', down); }
      let svg = layers.map((ly, ci) => `<text x="${pad + ci * colW}" y="22" style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;fill:var(--ink-3)">${esc(ly)}</text>`).join('');
      for (const [a, b] of L.edges) { const p = pos[a], q = pos[b]; if (!p || !q) continue; const x1 = p.x + nodeW, y1 = p.y + nodeH / 2, x2 = q.x, y2 = q.y + nodeH / 2, mx = (x1 + x2) / 2; const cls = !sel ? '' : (a === sel || down.has(a)) && (b === sel || down.has(b)) ? 'down' : (b === sel || up.has(b)) && (a === sel || up.has(a)) ? 'up' : 'dim'; svg += `<path class="ln-edge ${cls}" d="M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}"/>`; }
      for (const n of L.nodes) { const p = pos[n.id]; if (!p) continue; const cls = !sel ? '' : n.id === sel ? 'sel' : up.has(n.id) || down.has(n.id) ? '' : 'dim'; svg += `<g class="ln-node ${cls}" data-go="${esc(App.withQ(ctx, { sel: n.id, d: 'node:' + n.id }))}"><rect class="b" x="${p.x}" y="${p.y}" width="${nodeW}" height="${nodeH}" rx="8"/><text x="${p.x + 10}" y="${p.y + 16}">${esc(n.name.length > 22 ? n.name.slice(0, 21) + '…' : n.name)}</text><text class="k" x="${p.x + 10}" y="${p.y + 30}">${esc(n.kind || '')}</text></g>`; }
      return head(page, sel ? `<button class="btn" data-go="${esc(App.withQ(ctx, { sel: null, d: null }))}">Clear selection</button>` : '') + `<div class="legend" style="margin-bottom:10px"><span><i style="background:var(--s2)"></i>Upstream (feeds the selected node)</span><span><i style="background:var(--s1)"></i>Downstream (affected if it breaks)</span></div><div class="lineage-wrap"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${svg}</svg></div>`;
    },
  };
  App.drawers.node = (id) => {
    const D = E.load(), L = D.ops.lineage, n = L.nodes.find((x) => x.id === id); if (!n) return '<p>Not found.</p>';
    const ups = L.edges.filter(([, b]) => b === id).map(([a]) => a), downs = L.edges.filter(([a]) => a === id).map(([, b]) => b);
    const nm = (x) => (L.nodes.find((k) => k.id === x) || { name: x }).name;
    const rows = n.table && D.tables[n.table] ? D.tables[n.table].length : n.rows;
    return `<h2>${esc(n.name)}</h2><p class="muted">${esc(n.kind || '')} · ${esc(n.layer)}</p><div class="prose">${live(n.desc || '')}</div><dl class="kv">${rows != null ? `<dt>Rows</dt><dd>${E.fmt.num(rows)}</dd>` : ''}${n.owner ? `<dt>Owner</dt><dd>${esc(n.owner)}</dd>` : ''}<dt>Reads from</dt><dd>${ups.map(nm).map(esc).join(', ') || '–'}</dd><dt>Feeds</dt><dd>${downs.map(nm).map(esc).join(', ') || '–'}</dd></dl>${n.sql ? `<h3 style="margin:14px 0 4px">Code</h3><pre class="sql">${esc(n.sql)}</pre>` : ''}`;
  };

  // ---------- model (data science) ----------
  function auc(scores) {
    const s = [...scores].sort((a, b) => a.p - b.p); let rank = 0, sumPos = 0, nPos = 0, nNeg = 0;
    for (let i = 0; i < s.length; ) { let j = i; while (j < s.length && s[j].p === s[i].p) j++; const avg = (i + 1 + j) / 2; for (let k = i; k < j; k++) { if (s[k].y) { sumPos += avg; nPos++; } else nNeg++; } i = j; rank = j; }
    return nPos && nNeg ? (sumPos - (nPos * (nPos + 1)) / 2) / (nPos * nNeg) : null;
  }
  T.model = {
    render(page, ctx) {
      const md = (E.load().ops.models || {})[page.model]; if (!md) return head(page) + '<div class="card">Model not found in the generator output.</div>';
      const t = Number(ctx.q.t || md.threshold || 0.5);
      const S = md.scores, n = S.length, pos = S.filter((s) => s.y).length;
      let tp = 0, fp = 0, fn = 0, tn = 0; for (const s of S) { const pr = s.p >= t; if (pr && s.y) tp++; else if (pr) fp++; else if (s.y) fn++; else tn++; }
      const A = auc(S);
      const sorted = [...S].sort((a, b) => b.p - a.p), dec = [];
      for (let d = 0; d < 10; d++) { const part = sorted.slice(Math.floor((d * n) / 10), Math.floor(((d + 1) * n) / 10)); const rate = part.filter((s) => s.y).length / part.length; dec.push({ d: d + 1, n: part.length, rate, lift: rate / (pos / n), minP: part[part.length - 1].p }); }
      const thr = [0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5].map((v) => [String(v), 'Threshold ' + v]);
      const sel = `<label class="fl"><span>Flag when score ≥</span><select class="search" data-sel>${thr.map(([v, l]) => `<option value="${esc(App.withQ(ctx, { t: v }))}" ${Number(v) === t ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
      const k = (l, v, s) => `<div class="card kpi"><div class="l">${esc(l)}</div><div class="v">${v}</div><div class="d">${esc(s || '')}</div></div>`;
      const kp = `<div class="grid g5">${k('AUC', E.fmt.dec(A, 3), '0.5 = guessing, 1.0 = perfect')}${k('Base rate', E.fmt.pct(pos / n), md.target)}${k('Precision', E.fmt.pct(tp / (tp + fp || 1)), 'Of flagged, share that were positive')}${k('Recall', E.fmt.pct(tp / (tp + fn || 1)), 'Of positives, share that were flagged')}${k('Flagged', E.fmt.pct((tp + fp) / n), E.fmt.num(tp + fp) + ' of ' + E.fmt.num(n))}</div>`;
      const cm = `<div class="card"><h3>Confusion matrix</h3><div class="sub">Test set, ${E.fmt.num(n)} rows, threshold ${t}</div><table><thead><tr><th></th><th class="num">Predicted yes</th><th class="num">Predicted no</th></tr></thead><tbody><tr><td><b>Actual yes</b></td><td class="num">${E.fmt.num(tp)}</td><td class="num">${E.fmt.num(fn)}</td></tr><tr><td><b>Actual no</b></td><td class="num">${E.fmt.num(fp)}</td><td class="num">${E.fmt.num(tn)}</td></tr></tbody></table><p class="muted" style="font-size:12.5px">Raising the threshold flags fewer rows: precision usually rises and recall falls. The business decides the trade-off, not the model.</p></div>`;
      const fi = `<div class="card"><h3>What drives the score</h3><div class="sub">Relative importance of each input</div>${U.hbars(md.features.map((f, i) => ({ label: f.name, value: f.importance, text: E.fmt.pct(f.importance, 0), color: U.SC[0], tip: f.note ? U.tipRows(f.name, [[null, 'Note', f.note]]) : null })), { fmt: (v) => E.fmt.pct(v, 0) })}</div>`;
      const lift = `<div class="card"><h3>Lift by score decile</h3><div class="sub">Decile 1 = the 10% of rows with the highest scores</div>${U.cols(dec.map((d) => ({ label: 'D' + d.d, value: d.lift, tip: U.tipRows('Decile ' + d.d, [[null, 'Positive rate', E.fmt.pct(d.rate)], [null, 'Lift', E.fmt.dec(d.lift) + '×'], [null, 'Lowest score', E.fmt.dec(d.minP, 3)]]) })), { yFmt: (v) => v.toFixed(1) + '×' })}</div>`;
      const notes = md.notes ? `<div class="card"><h3>Read before trusting this model</h3><div class="prose">${live(md.notes)}</div></div>` : '';
      return head(page, sel) + `<p class="muted" style="margin-top:-8px">${esc(md.desc || '')}</p>` + kp + layout([cm, fi, lift, notes].filter(Boolean));
    },
  };

  // ---------- data explorer ----------
  T.explorer = {
    render(page, ctx) {
      const D = E.load(), meta = K().tables || {};
      const names = page.tables || Object.keys(D.tables);
      const cur = ctx.sub && names.includes(ctx.sub) ? ctx.sub : names[0];
      const rows = D.tables[cur] || [], m = meta[cur] || {};
      const keys = rows.length ? Object.keys(rows[0]) : [];
      const tabs = `<div class="tabs">${names.map((nm) => `<a href="${esc(App.hash(page.id, nm))}" class="${nm === cur ? 'on' : ''}">${esc(nm)} <span class="muted">${E.fmt.num((D.tables[nm] || []).length)}</span></a>`).join('')}</div>`;
      const dict = keys.map((k) => ({ col: k, desc: (m.columns || {})[k] || '', ex: rows[0][k] }));
      const info = `<div class="card"><h3 class="mono">${esc(cur)}</h3><div class="sub">${esc(m.desc || '')}${m.grain ? ' Grain: ' + esc(m.grain) + '.' : ''}</div>${U.table([{ k: 'col', label: 'Column', fmt: (r) => `<span class="mono">${esc(r.col)}</span>` }, { k: 'desc', label: 'Meaning' }, { k: 'ex', label: 'Example' }], dict, { id: 'dict-' + cur, pageSize: 40 })}</div>`;
      const cols = keys.map((k) => ({ k, label: k, num: typeof rows[0][k] === 'number', fmt: (r) => esc(typeof r[k] === 'number' && !Number.isInteger(r[k]) ? r[k].toFixed(2) : r[k]) }));
      const data = `<div class="card" style="margin-top:16px"><h3>Rows</h3><div class="sub">Search, sort and export. This is the same data your real build loads.</div>${U.table(cols, rows, { id: 'ex-' + cur, pageSize: 15, search: keys.slice(0, 6), csv: true })}</div>`;
      return head(page) + tabs + info + data;
    },
  };

  // ---------- metric dictionary ----------
  T.metrics = {
    render(page, ctx) {
      const M = K().metrics, ids = page.metrics || Object.keys(M);
      const f = { months: E.periodMonths('L12') };
      const rows = ids.map((id) => ({ id, label: M[id].label, def: M[id].definition || '', v: E.metric(id, f), trap: M[id].trap ? 'Yes' : '' }));
      const cols = [{ k: 'label', label: 'Metric', fmt: (r) => `<b>${esc(r.label)}</b>` }, { k: 'def', label: 'Definition' }, { k: 'v', label: 'Last 12 months', num: true, fmt: (r) => E.metricFmt(r.id, r.v) }, { k: 'trap', label: 'Has a trap', fmt: (r) => (r.trap ? U.badge('warn', 'Trap') : '') }];
      return head(page) + `<div class="card">${U.table(cols, rows, { id: 'metrics', pageSize: 40, search: ['label', 'def'], go: (r) => App.withQ(ctx, { d: 'metric:' + r.id }) })}</div>`;
    },
  };
  App.drawers.metric = (id) => {
    const m = K().metrics[id]; if (!m) return '<p>Unknown metric.</p>';
    const months = E.allMonths.slice(-24), vals = months.map((mm) => E.metric(id, { months: [mm] }));
    const tbl = `<div class="tw"><table><thead><tr><th>Month</th><th class="num">${esc(m.label)}</th></tr></thead><tbody>${months.map((mm, i) => `<tr><td>${E.monthLong(mm)}</td><td class="num">${E.metricFmt(id, vals[i])}</td></tr>`).reverse().join('')}</tbody></table></div>`;
    return `<h2>${esc(m.label)}</h2><p class="muted">${esc(m.owner ? 'Owner: ' + m.owner : '')}</p><div class="prose"><p>${live(m.definition || '')}</p>${m.formula ? `<p><b>Formula.</b> <span class="mono">${esc(m.formula)}</span></p>` : ''}${m.basis ? `<p><b>Basis.</b> ${live(m.basis)}</p>` : ''}${m.trap ? `<div class="alert warn" style="margin:10px 0"><div class="ic">!</div><div><b>Trap</b><span>${live(m.trap)}</span></div></div>` : ''}</div><div class="card" style="margin:12px 0">${U.line(months.map(E.monthLabel), [{ name: m.label, color: 'var(--s1)', pts: vals, fmt: (v) => E.metricFmt(id, v) }], { yFmt: (v) => E.metricFmt(id, v), h: 180, area: true })}</div>${tbl}`;
  };

  // ---------- verification ----------
  T.checks = {
    render(page) {
      const checks = E.runChecks(), key = E.answerKey();
      const pass = checks.filter((c) => c.pass).length;
      const ring = pass === checks.length ? 'ok' : 'fail';
      const st = `<div class="big-status"><div class="ring ${ring}">${ring === 'ok' ? '✓' : '✕'}</div><div><h2>${pass} of ${checks.length} integrity checks pass</h2><span class="muted">The same checks run in tools/export-kit.js on every export.</span></div></div>`;
      const cc = [{ k: 'id', label: 'Check', fmt: (r) => `<span class="mono">${esc(r.id)}</span>` }, { k: 'name', label: 'What it proves' }, { k: 'detail', label: 'Result' }, { k: 'pass', label: 'Status', fmt: (r) => U.badge(r.pass ? 'pass' : 'fail') }];
      const kc = [{ k: 'label', label: 'Figure' }, { k: 'period', label: 'Period' }, { k: 'filter', label: 'Filter', fmt: (r) => (r.filter ? esc(Object.entries(r.filter).map(([a, b]) => a + ' = ' + b).join(', ')) : 'None') }, { k: 'shown', label: 'Expected value', num: true, fmt: (r) => `<b>${esc(r.shown)}</b>` }, { k: 'value', label: 'Exact', num: true, fmt: (r) => `<span class="mono">${esc(typeof r.value === 'number' ? (Number.isInteger(r.value) ? r.value : r.value.toFixed(4)) : r.value)}</span>`, csv: (r) => r.value }];
      return head(page) + st + `<div class="card" style="margin-top:16px"><h3>Integrity checks</h3><div class="sub">Prove the generated data hangs together before anyone builds on it</div>${U.table(cc, checks, { id: 'checks', pageSize: 30 })}</div>` + `<div class="card" style="margin-top:16px"><h3>Answer key for your build</h3><div class="sub">Your real pipeline, model or dashboard must reproduce these figures. Compare to the exact value: a difference larger than rounding means something in your build differs.</div>${U.table(kc, key, { id: 'answer', pageSize: 40, csv: true })}</div>`;
    },
  };

  // ---------- semantic model (the model behind the warehouse and dashboards) ----------
  /* KIT.semantic = { tool, language, desc,
       tables: [{ name, role: 'fact'|'dimension', grain, key, desc }],
       relationships: [{ from, fromCol, to, toCol, card: 'many-to-one'|'one-to-one'|'many-to-many', active, note }],
       measures: [{ metric, name?, folder, expression, format? }] }   metric = id in KIT.metrics (definition, formula, value) */
  T.semantic = {
    render(page, ctx) {
      const S = K().semantic; if (!S) return head(page) + '<div class="card">No semantic model defined in this kit (KIT.semantic).</div>';
      const D = E.load(), M = K().metrics, tab = ctx.sub || 'diagram';
      const tabs = `<div class="tabs">${[['diagram', 'Diagram'], ['measures', `Measures (${S.measures.length})`], ['tables', `Tables (${S.tables.length})`], ['relationships', `Relationships (${S.relationships.length})`]].map(([id, t]) => `<a href="${esc(App.hash(page.id, id))}" class="${tab === id ? 'on' : ''}">${esc(t)}</a>`).join('')}</div>`;
      const info = `<div class="row" style="margin:-6px 0 14px"><span class="pill">${esc(S.tool || 'Semantic model')}</span>${S.language ? `<span class="pill">Measures written in ${esc(S.language)}</span>` : ''}<span class="muted" style="font-size:12.5px">${esc(S.desc || '')}</span></div>`;
      let body = '';
      if (tab === 'diagram') {
        const facts = S.tables.filter((t) => t.role === 'fact'), dims = S.tables.filter((t) => t.role !== 'fact');
        const bw = 210, bh = 62, W = 860, colX = { L: 20, C: (W - bw) / 2, R: W - bw - 20 }, pos = {};
        facts.forEach((t, i) => { pos[t.name] = { x: colX.C, y: 30 + i * 170 }; });
        const left = dims.filter((_, i) => i % 2 === 0), right = dims.filter((_, i) => i % 2 === 1);
        const H = Math.max(30 + facts.length * 170, 30 + Math.max(left.length, right.length) * 100) + 10;
        left.forEach((t, i) => { pos[t.name] = { x: colX.L, y: 20 + i * 100 }; });
        right.forEach((t, i) => { pos[t.name] = { x: colX.R, y: 20 + i * 100 }; });
        let svg = '';
        for (const r of S.relationships) {
          const a = pos[r.from], b = pos[r.to]; if (!a || !b) continue;
          const ax = a.x + (b.x > a.x ? bw : b.x < a.x ? 0 : bw / 2), ay = a.y + (b.x === a.x ? (b.y > a.y ? bh : 0) : bh / 2);
          const bx = b.x + (a.x > b.x ? bw : a.x < b.x ? 0 : bw / 2), by = b.y + (b.x === a.x ? (b.y > a.y ? 0 : bh) : bh / 2);
          const many = r.card === 'one-to-one' ? '1' : '*', one = r.card === 'many-to-many' ? '*' : '1';
          svg += `<g data-tip="${esc(U.tipRows(r.from + ' → ' + r.to, [[null, 'Join', `${r.fromCol} = ${r.toCol}`], [null, 'Cardinality', r.card], [null, 'Active', r.active === false ? 'No (used only when a measure asks for it)' : 'Yes']]) + (r.note ? '<div class="muted">' + esc(r.note) + '</div>' : ''))}"><line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="var(--axis)" stroke-width="2"${r.active === false ? ' stroke-dasharray="6 5"' : ''}/><line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="transparent" stroke-width="12"/><text x="${ax + (bx - ax) * 0.12}" y="${ay + (by - ay) * 0.12 - 5}" style="font-weight:700;fill:var(--ink-2)">${many}</text><text x="${ax + (bx - ax) * 0.88}" y="${ay + (by - ay) * 0.88 - 5}" style="font-weight:700;fill:var(--ink-2)">${one}</text></g>`;
        }
        for (const t of S.tables) {
          const p = pos[t.name], rows = (D.tables[t.name] || []).length, fact = t.role === 'fact';
          svg += `<g class="ln-node" data-go="${esc(App.hash(page.id, 'tables', { d: 'stable:' + t.name }))}"><rect class="b" x="${p.x}" y="${p.y}" width="${bw}" height="${bh}" rx="10" style="${fact ? 'fill:var(--accent-wash);stroke:var(--accent)' : ''}"/><text x="${p.x + 12}" y="${p.y + 22}" style="font-weight:650">${esc(t.name)}</text><text class="k" x="${p.x + 12}" y="${p.y + 38}">${fact ? 'Fact' : 'Dimension'} · ${E.fmt.num(rows)} rows</text><text class="k" x="${p.x + 12}" y="${p.y + 52}">Key: ${esc(t.key || '')}</text></g>`;
        }
        body = `<div class="card"><h3>How the tables connect</h3><div class="sub">Facts (shaded) hold the events to add up; dimensions describe them. * = many, 1 = one. Dashed = inactive relationship. Hover a line for the join; click a table for its detail.</div><div class="lineage-wrap"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="max-width:100%">${svg}</svg></div></div>
          <div class="card" style="margin-top:16px"><h3>Measures by folder</h3><div class="sub">Every KPI on the dashboards is one of these measures. Click a measure for its definition and history.</div>${folders(S, M)}</div>`;
      } else if (tab === 'measures') {
        const f = { months: E.periodMonths('L12') };
        const rows = S.measures.map((m) => ({ id: m.metric, name: m.name || M[m.metric].label, folder: m.folder || '', expr: m.expression, desc: M[m.metric].definition || '', v: E.metric(m.metric, f) }));
        const cols = [{ k: 'folder', label: 'Folder' }, { k: 'name', label: 'Measure', fmt: (r) => `<b>${esc(r.name)}</b>` }, { k: 'expr', label: `Formula (${S.language || 'expression'})`, fmt: (r) => `<code class="mono" style="white-space:pre-wrap">${esc(r.expr)}</code>` }, { k: 'desc', label: 'Description' }, { k: 'v', label: 'Last 12 months', num: true, fmt: (r) => E.metricFmt(r.id, r.v) }];
        body = `<div class="card">${U.table(cols, rows, { id: 'sem-measures', pageSize: 50, search: ['name', 'folder', 'expr', 'desc'], go: (r) => App.withQ(ctx, { d: 'metric:' + r.id }) })}</div>`;
      } else if (tab === 'tables') {
        const rows = S.tables.map((t) => ({ name: t.name, role: t.role === 'fact' ? 'Fact' : 'Dimension', grain: t.grain || '', key: t.key || '', rows: (D.tables[t.name] || []).length, cols: (D.tables[t.name] || [{}])[0] ? Object.keys((D.tables[t.name] || [{}])[0]).length : 0, desc: t.desc || '' }));
        const cols = [{ k: 'name', label: 'Table', fmt: (r) => `<span class="mono">${esc(r.name)}</span>` }, { k: 'role', label: 'Type' }, { k: 'grain', label: 'Grain (one row per…)' }, { k: 'key', label: 'Key', fmt: (r) => `<span class="mono">${esc(r.key)}</span>` }, { k: 'rows', label: 'Rows', num: true, fmt: (r) => E.fmt.num(r.rows) }, { k: 'cols', label: 'Columns', num: true }, { k: 'desc', label: 'What it holds' }];
        body = `<div class="card">${U.table(cols, rows, { id: 'sem-tables', pageSize: 30, go: (r) => App.withQ(ctx, { d: 'stable:' + r.name }) })}</div>`;
      } else {
        const cols = [{ k: 'from', label: 'From (many side)', fmt: (r) => `<span class="mono">${esc(r.from)}.${esc(r.fromCol)}</span>` }, { k: 'to', label: 'To (one side)', fmt: (r) => `<span class="mono">${esc(r.to)}.${esc(r.toCol)}</span>` }, { k: 'card', label: 'Cardinality' }, { k: 'active', label: 'Active', fmt: (r) => (r.active === false ? U.badge('skipped', 'Inactive') : U.badge('ok', 'Active')) }, { k: 'note', label: 'Why' }];
        body = `<div class="card">${U.table(cols, S.relationships, { id: 'sem-rel', pageSize: 30 })}<p class="muted" style="font-size:12.5px;margin-top:10px">Filters flow from the one side to the many side. Avoid many-to-many and two-way filters unless there is no other way; they make totals hard to explain.</p></div>`;
      }
      return head(page) + info + tabs + body;
    },
  };
  function folders(S, M) {
    const by = {}; for (const m of S.measures) (by[m.folder || 'Measures'] = by[m.folder || 'Measures'] || []).push(m);
    const metricsPage = K().pages.find((p) => p.type === 'metrics');
    return `<div class="grid g3">${Object.entries(by).map(([f, ms]) => `<div><div class="navgrp" style="padding-left:0;color:var(--ink-3)">📁 ${esc(f)}</div>${ms.map((m) => `<div class="alert info" style="margin-bottom:6px"${metricsPage ? ` data-go="${esc(App.hash(App.ctx.view, App.ctx.sub, { d: 'metric:' + m.metric }))}"` : ''}><div class="ic">Σ</div><div><b>${esc(m.name || M[m.metric].label)}</b><span class="mono">${esc(m.expression.length > 60 ? m.expression.slice(0, 59) + '…' : m.expression)}</span></div></div>`).join('')}</div>`).join('')}</div>`;
  }
  App.drawers.stable = (name) => {
    const S = K().semantic, t = S.tables.find((x) => x.name === name), D = E.load(); if (!t) return '<p>Not found.</p>';
    const rows = D.tables[name] || [], meta = (K().tables || {})[name] || {};
    const cols = rows.length ? Object.keys(rows[0]) : [];
    const rels = S.relationships.filter((r) => r.from === name || r.to === name);
    const exp = K().pages.find((p) => p.type === 'explorer');
    return `<h2 class="mono">${esc(name)}</h2><p class="muted">${t.role === 'fact' ? 'Fact table' : 'Dimension table'} · ${E.fmt.num(rows.length)} rows</p><div class="prose"><p>${esc(t.desc || meta.desc || '')}</p></div><dl class="kv"><dt>Grain</dt><dd>${esc(t.grain || meta.grain || '')}</dd><dt>Key</dt><dd class="mono">${esc(t.key || '')}</dd><dt>Relationships</dt><dd>${rels.map((r) => esc(`${r.from}.${r.fromCol} → ${r.to}.${r.toCol} (${r.card}${r.active === false ? ', inactive' : ''})`)).join('<br>') || '–'}</dd></dl><h3 style="margin:14px 0 6px">Columns</h3><div class="tw"><table><thead><tr><th>Column</th><th>Meaning</th></tr></thead><tbody>${cols.map((c) => `<tr><td class="mono">${esc(c)}</td><td>${esc((meta.columns || {})[c] || '')}</td></tr>`).join('')}</tbody></table></div>${exp ? `<p style="margin-top:12px"><a href="${esc(App.hash(exp.id, name))}">Browse the rows in the data explorer ›</a></p>` : ''}`;
  };

  // ---------- platform engineering pages (capability modules, see modules/README.md) ----------
  const kpiBox = (l, v, color) => `<div class="card kpi"><div class="l">${esc(l)}</div><div class="v"${color ? ` style="color:var(--${color})"` : ''}>${v}</div></div>`;
  const codeBlock = (title, code) => (code ? `<div class="card" style="margin-top:16px"><h3>${esc(title)}</h3><pre class="sql">${esc(code)}</pre></div>` : '');

  /* feeds: incoming files, incremental loads, monitoring and schema drift. Page option feed: '<id in ops.feeds>'.
     ops.feeds[id] = { name, table, key, watermark, desc, layers: [{ layer, table, rows, note }],
       batches: [{ id, file, arrived, period, rows, expected: [lo, hi], duplicates, drift: 'from → to' | null, status, note }] } */
  T.feeds = {
    render(page, ctx) {
      const F = (E.load().ops.feeds || {})[page.feed || Object.keys(E.load().ops.feeds || {})[0]];
      if (!F) return head(page) + '<div class="card">No data feed in this kit (ops.feeds).</div>';
      const B = F.batches, alerts = B.filter((b) => b.status !== 'success').length;
      const kp = `<div class="grid g4">${kpiBox('Files received', B.length)}${kpiBox('Rows received', E.fmt.num(E.sum(B, 'rows')))}${kpiBox('Alerts raised', alerts, alerts ? 'warn-ink' : 'good-ink')}${kpiBox('Watermark', `<span style="font-size:18px">${esc(F.watermark || '–')}</span>`)}</div>`;
      const lay = F.layers && F.layers.length ? `<div class="card" style="margin-top:16px"><h3>Rows by layer</h3><div class="sub">What each layer keeps, and what it removes on the way</div><div class="stagebar">${F.layers.map((l) => `<div class="stg success" title="${esc(l.note || '')}"><b>${esc(l.layer)}</b><span class="mono">${esc(l.table || '')}</span><br><span class="muted">${E.fmt.num(l.rows)} rows</span>${l.note ? `<br><span class="muted" style="font-size:11.5px">${esc(l.note)}</span>` : ''}</div>`).join('')}</div></div>` : '';
      const cols = [{ k: 'file', label: 'File', fmt: (r) => `<span class="mono">${esc(r.file)}</span>` }, { k: 'arrived', label: 'Arrived' }, { k: 'period', label: 'Covers' }, { k: 'rows', label: 'Rows', num: true, fmt: (r) => E.fmt.num(r.rows) }, { k: 'expected', label: 'Expected range', fmt: (r) => (r.expected ? `${E.fmt.num(r.expected[0])} to ${E.fmt.num(r.expected[1])}` : '–') }, { k: 'duplicates', label: 'Duplicates', num: true, fmt: (r) => E.fmt.num(r.duplicates || 0) }, { k: 'drift', label: 'Schema change', fmt: (r) => (r.drift ? `<span class="mono">${esc(r.drift)}</span>` : '–') }, { k: 'status', label: 'Status', fmt: (r) => U.badge(r.status) }];
      const tbl = `<div class="card" style="margin-top:16px"><h3>Files received</h3><div class="sub">${esc(F.desc || '')} Click a file for what happened.</div>${U.table(cols, B, { id: 'feed-' + (page.feed || ''), pageSize: 15, go: (r) => App.withQ(ctx, { d: 'batch:' + r.id }) })}</div>`;
      return head(page) + kp + lay + tbl + (page.notes ? `<div class="card prose" style="margin-top:16px">${live(page.notes)}</div>` : '') + codeBlock(page.codeTitle || 'Load logic', page.code);
    },
  };
  App.drawers.batch = (id) => {
    let b = null; for (const F of Object.values(E.load().ops.feeds || {})) { b = F.batches.find((x) => x.id === id) || b; }
    if (!b) return '<p>File not found.</p>';
    return `<h2 class="mono">${esc(b.file)}</h2><p>${U.badge(b.status)}</p><dl class="kv"><dt>Arrived</dt><dd>${esc(b.arrived)}</dd><dt>Covers</dt><dd>${esc(b.period)}</dd><dt>Rows</dt><dd>${E.fmt.num(b.rows)}</dd><dt>Expected</dt><dd>${b.expected ? E.fmt.num(b.expected[0]) + ' to ' + E.fmt.num(b.expected[1]) : '–'}</dd><dt>Duplicates</dt><dd>${E.fmt.num(b.duplicates || 0)}</dd><dt>Schema change</dt><dd>${esc(b.drift || 'none')}</dd></dl><div class="prose"><p>${live(b.note || 'Loaded normally.')}</p></div>`;
  };

  /* access: who can see what, and the tests that prove it. KIT.access = { tool, desc, code,
       roles: [{ role, who, scope }], tests: [{ user, role, expect, metric, period?, filter, status: 'pass'|'fail', note }] } */
  T.access = {
    render(page) {
      const A = K().access; if (!A) return head(page) + '<div class="card">No access model in this kit (KIT.access).</div>';
      const pass = A.tests.filter((t) => t.status === 'pass').length;
      const kp = `<div class="grid g3">${kpiBox('Roles', A.roles.length)}${kpiBox('Access tests passing', `${pass} of ${A.tests.length}`, pass === A.tests.length ? 'good-ink' : 'warn-ink')}${kpiBox('Enforced in', `<span style="font-size:18px">${esc(A.tool || '–')}</span>`)}</div>`;
      const rc = [{ k: 'role', label: 'Role', fmt: (r) => `<span class="mono">${esc(r.role)}</span>` }, { k: 'who', label: 'Who has it' }, { k: 'scope', label: 'What it can see or do' }];
      const tc = [{ k: 'user', label: 'Test user', fmt: (r) => `<span class="mono">${esc(r.user)}</span>` }, { k: 'expect', label: 'Should see' }, { k: 'v', label: 'Actually sees', num: true, fmt: (r) => (r.metric ? E.metricFmt(r.metric, r.v) : '–') }, { k: 'status', label: 'Result', fmt: (r) => U.badge(r.status) }, { k: 'note', label: 'Why', fmt: (r) => live(r.note || '') }];
      const tests = A.tests.map((t) => Object.assign({}, t, { v: t.metric ? E.metric(t.metric, Object.assign({ months: E.periodMonths(t.period || 'L12') }, t.filter || {})) : null }));
      return head(page) + (A.desc ? `<div class="card prose"><p>${live(A.desc)}</p></div>` : '') + `<div style="margin-top:16px">${kp}</div><div class="card" style="margin-top:16px"><h3>Roles</h3><div class="sub">Defined in code, reviewed in pull requests</div>${U.table(rc, A.roles, { id: 'roles', pageSize: 20 })}</div><div class="card" style="margin-top:16px"><h3>Access tests</h3><div class="sub">Each test signs in as a user and checks what they can see, using the same figures as the answer key</div>${U.table(tc, tests, { id: 'acctests', pageSize: 20 })}</div>` + codeBlock('Policy code', A.code);
    },
  };

  /* release: CI checks on every change and promotion through environments.
     ops.releases = { environments: [{ id, name, version, updated, note }], changes: [{ id, title, author, opened, status: 'merged'|'blocked'|'open',
       checks: [{ name, status, detail }], promoted: { test, prod } }] }, page option workflow: '<CI file text>' */
  T.release = {
    render(page, ctx) {
      const R = E.load().ops.releases; if (!R) return head(page) + '<div class="card">No release history in this kit (ops.releases).</div>';
      const env = `<div class="grid g${Math.min(4, R.environments.length)}">${R.environments.map((e) => `<div class="card kpi"><div class="l">${esc(e.name)}</div><div class="v" style="font-size:20px">${esc(e.version)}</div><div class="d"><span>${esc(e.updated || '')}${e.note ? ' · ' + esc(e.note) : ''}</span></div></div>`).join('')}</div>`;
      const st = (c) => (c.checks.some((x) => x.status === 'fail') ? 'fail' : 'pass');
      const cols = [{ k: 'id', label: 'Change', fmt: (r) => `<span class="mono">${esc(r.id)}</span>` }, { k: 'title', label: 'What it changes' }, { k: 'author', label: 'Author' }, { k: 'opened', label: 'Opened' }, { k: 'checks', label: 'Checks', fmt: (r) => U.badge(st(r), `${r.checks.filter((x) => x.status === 'pass').length} of ${r.checks.length} pass`) }, { k: 'status', label: 'Status', fmt: (r) => U.badge(r.status === 'merged' ? 'success' : r.status === 'blocked' ? 'failed' : 'info', r.status) }, { k: 'promoted', label: 'In production', fmt: (r) => esc((r.promoted && r.promoted.prod) || '–') }];
      return head(page) + env + `<div class="card" style="margin-top:16px"><h3>Changes</h3><div class="sub">Every change runs the same checks before it can merge. Click one for the check results.</div>${U.table(cols, R.changes, { id: 'changes', pageSize: 15, go: (r) => App.withQ(ctx, { d: 'change:' + r.id }) })}</div>` + (page.notes ? `<div class="card prose" style="margin-top:16px">${live(page.notes)}</div>` : '') + codeBlock(page.workflowTitle || 'CI workflow', page.workflow);
    },
  };
  App.drawers.change = (id) => {
    const c = ((E.load().ops.releases || {}).changes || []).find((x) => x.id === id); if (!c) return '<p>Change not found.</p>';
    return `<h2>${esc(c.id)}: ${esc(c.title)}</h2><p class="muted">${esc(c.author)} · opened ${esc(c.opened)} · ${esc(c.status)}</p><div class="stack" style="margin-top:12px">${c.checks.map((x) => `<div class="alert ${x.status === 'fail' ? 'crit' : 'ok'}"><div class="ic">${x.status === 'fail' ? '✕' : '✓'}</div><div><b>${esc(x.name)}</b><span>${live(x.detail || '')}</span></div></div>`).join('')}</div><dl class="kv" style="margin-top:14px"><dt>In test</dt><dd>${esc((c.promoted && c.promoted.test) || '–')}</dd><dt>In production</dt><dd>${esc((c.promoted && c.promoted.prod) || '–')}</dd></dl>`;
  };

  /* tuning: before-and-after query performance. KIT.tuning = [{ id, title, problem, lesson, unit,
       before: { label, sql, scanned: n | (D) => n, note }, after: { ... } }]   scanned = rows read (or bytes, set unit) */
  T.tuning = {
    render(page) {
      const TU = K().tuning || []; if (!TU.length) return head(page) + '<div class="card">No tuning cases in this kit (KIT.tuning).</div>';
      const D = E.load(), val = (x) => (typeof x === 'function' ? x(D, E) : x);
      return head(page) + `<div class="stack" style="gap:16px">${TU.map((t) => {
        const b = val(t.before.scanned), a = val(t.after.scanned), unit = t.unit || 'rows read';
        const bars = U.hbars([{ label: t.before.label || 'Before', value: b, color: 'var(--warn)', text: E.fmt.num(b) }, { label: t.after.label || 'After', value: a, color: 'var(--s1)', text: E.fmt.num(a) }], { fmt: E.fmt.num });
        return `<div class="card"><h3>${esc(t.title)} <span class="sp"></span><span class="pill">${b && a ? (b / a).toFixed(b / a >= 10 ? 0 : 1) + '× fewer ' + esc(unit) : ''}</span></h3><div class="prose"><p>${live(t.problem)}</p></div>${bars}<div class="grid g2" style="margin-top:12px"><div><b>${esc(t.before.label || 'Before')}</b><pre class="sql">${esc(t.before.sql)}</pre>${t.before.note ? `<p class="muted">${esc(t.before.note)}</p>` : ''}</div><div><b>${esc(t.after.label || 'After')}</b><pre class="sql">${esc(t.after.sql)}</pre>${t.after.note ? `<p class="muted">${esc(t.after.note)}</p>` : ''}</div></div>${t.lesson ? `<div class="prose"><p><b>Lesson:</b> ${live(t.lesson)}</p></div>` : ''}</div>`;
      }).join('')}</div>`;
    },
  };

  // ---------- learn, glossary, quiz ----------
  T.learn = {
    render(page) {
      const S = (K().learn || {}).sections || {};
      const ids = page.sections || Object.keys(S);
      return head(page) + `<div class="stack" style="gap:16px">${ids.map((id) => S[id] ? `<div class="card prose"><h3>${esc(S[id].title)}</h3>${live(S[id].html)}</div>` : `<div class="card">Missing section ${esc(id)}</div>`).join('')}</div>`;
    },
  };
  T.glossary = {
    render(page) {
      const G = (K().learn || {}).glossary || [];
      return head(page) + `<div class="card">${U.table([{ k: 'term', label: 'Term', fmt: (r) => `<b>${esc(r.term)}</b>` }, { k: 'def', label: 'Meaning' }, { k: 'area', label: 'Area' }], G, { id: 'gloss', pageSize: 50, search: ['term', 'def', 'area'], sort: 'term', dir: 1 })}</div>`;
    },
  };
  const QA = (App.quiz = {});
  App.actions.quiz = (el) => { QA[el.dataset.q] = Number(el.dataset.o); App.render(); };
  App.actions.quizReset = () => { for (const k of Object.keys(QA)) delete QA[k]; App.render(); };
  T.quiz = {
    render(page) {
      const Q = (K().learn || {}).quiz || [];
      const done = Q.filter((_, i) => QA[i] != null).length, right = Q.filter((q, i) => QA[i] === q.answer).length;
      const items = Q.map((q, i) => {
        const a = QA[i];
        return `<div class="card"><h3>${i + 1}. ${esc(q.q)}</h3><div class="stack" style="margin-top:10px">${q.options.map((o, j) => { const cls = a == null ? '' : j === q.answer ? 'ok' : j === a ? 'crit' : ''; return `<button class="alert ${cls}" data-act="quiz" data-q="${i}" data-o="${j}" style="text-align:left;width:100%"${a != null ? ' disabled' : ''}><div class="ic">${String.fromCharCode(65 + j)}</div><div><b style="font-weight:500">${esc(o)}</b></div></button>`; }).join('')}</div>${a != null ? `<p class="${a === q.answer ? '' : ''}" style="margin:10px 0 0"><b>${a === q.answer ? 'Correct.' : 'Not quite.'}</b> ${live(q.why || '')}</p>` : ''}</div>`;
      }).join('');
      return head(page, `<span class="pill">${right} of ${done} correct · ${Q.length} questions</span><button class="btn" data-act="quizReset">Start again</button>`) + `<div class="stack" style="gap:16px">${items}</div>`;
    },
  };
})();
