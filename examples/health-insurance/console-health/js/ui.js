/* Claims360 Health console - UI toolkit: formatters, SVG charts, tables, tooltip, router. */
(function () {
  const C = globalThis.C360;
  const U = (globalThis.UI = {});
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  U.esc = esc;

  // ---------- formatters ----------
  U.money = (n, d) => { if (n == null) return '–'; const a = Math.abs(n), s = n < 0 ? '-' : ''; if (a >= 1e9) return `${s}$${(a / 1e9).toFixed(2)}B`; if (a >= 1e6) return `${s}$${(a / 1e6).toFixed(d ?? 2)}M`; if (a >= 1e4) return `${s}$${(a / 1e3).toFixed(0)}K`; if (a >= 1e3) return `${s}$${(a / 1e3).toFixed(1)}K`; return `${s}$${Math.round(a)}`; };
  U.usd = (n) => (n == null ? '–' : (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US'));
  U.pct = (x, d = 1) => (x == null ? '–' : (x * 100).toFixed(d) + '%');
  U.num = (n) => (n == null ? '–' : Math.round(n).toLocaleString('en-US'));
  U.dur = (s) => (s >= 60 ? `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s` : `${s.toFixed(s < 10 ? 1 : 0)}s`);
  U.ts = (day, sec) => `${C.fmtDay(day)} ${C.ops.hms(sec)} UTC`;
  const ICON = { ok: '✓', success: '✓', pass: '✓', warn: '!', warning: '!', fail: '✕', failed: '✕', breach: '✕', skipped: '–', tol: '!', run: '●' };
  U.badge = (s, label) => `<span class="badge ${esc(s)}">${ICON[s] ? `<span aria-hidden="true">${ICON[s]}</span>` : ''}${esc(label ?? { ok: 'OK', success: 'Success', pass: 'Pass', warn: 'Warning', warning: 'Warning', fail: 'Fail', failed: 'Failed', breach: 'Breach', skipped: 'Skipped', tol: 'Within tol.' }[s] ?? s)}</span>`;
  U.mlrColor = (x) => (x == null ? 'var(--ink-3)' : x > 0.92 ? 'var(--crit-ink)' : x > 0.88 ? 'var(--warn-ink)' : 'var(--good-ink)');
  U.lrColor = U.mlrColor;
  U.delta = (cur, prev, opts = {}) => {
    if (prev == null || cur == null || prev === 0) return '';
    const kind = opts.pts ? cur - prev : (cur - prev) / Math.abs(prev), up = kind >= 0;
    const good = opts.invert ? !up : up, flat = Math.abs(kind) < (opts.pts ? 0.002 : 0.002);
    const txt = opts.pts ? `${up ? '+' : '−'}${Math.abs(kind * 100).toFixed(1)} pts` : `${up ? '+' : '−'}${Math.abs(kind * 100).toFixed(1)}%`;
    return `<span class="delta ${flat ? 'flat' : (up ? 'up' : 'dn') + '-' + (good ? 'good' : 'bad')}">${flat ? '▬' : up ? '▲' : '▼'} ${txt}</span>`;
  };

  // ---------- chart helpers ----------
  const SC = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)', 'var(--s7)', 'var(--s8)'];
  U.SC = SC;
  function nice(max, n = 4) {
    if (max <= 0) return { max: 1, step: 0.25 };
    const raw = max / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
    return { max: Math.ceil(max / step) * step, step };
  }
  const tipAttr = (html) => (html ? ` data-tip="${esc(html)}"` : '');
  U.tipRows = (title, rows) => `<b>${esc(title)}</b>` + rows.map(([c, l, v]) => `<div class="r"><span>${c ? `<i style="background:${c}"></i>` : ''}${esc(l)}</span><span>${esc(v)}</span></div>`).join('');

  /** line chart. series:[{name,color,dash,pts:[y|null]}], labels:[x], opts:{h,yFmt,min,band:{from,to,label},go:(i)=>hash,tip:(i)=>html,area} */
  U.line = function (labels, series, o = {}) {
    const W = 760, H = o.h || 240, m = { l: 52, r: 14, t: 12, b: 28 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
    const all = series.flatMap((s) => s.pts).filter((v) => v != null);
    const lo = o.min ?? Math.min(0, ...all), hiRaw = Math.max(...all, o.band ? o.band.to : 0), sc = nice(hiRaw - lo), hi = lo + sc.max;
    const x = (i) => m.l + (labels.length === 1 ? iw / 2 : (iw * i) / (labels.length - 1)), y = (v) => m.t + ih - ((v - lo) / (hi - lo)) * ih;
    let g = '';
    for (let v = lo; v <= hi + 1e-9; v += sc.step) g += `<g class="grid"><line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/></g><text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${(o.yFmt || U.money)(v)}</text>`;
    const every = Math.ceil(labels.length / (o.maxTicks || 12));
    labels.forEach((l, i) => { if (i % every === 0 || i === labels.length - 1) g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>`; });
    if (o.band) g += `<rect x="${m.l}" y="${y(o.band.to)}" width="${iw}" height="${y(o.band.from) - y(o.band.to)}" fill="var(--s3)" opacity=".10"/><text x="${W - m.r - 4}" y="${y(o.band.to) + 12}" text-anchor="end">${esc(o.band.label || '')}</text>`;
    let paths = '';
    series.forEach((s, si) => {
      const pts = s.pts.map((v, i) => (v == null ? null : [x(i), y(v)]));
      let d = ''; pts.forEach((p, i) => { if (p) d += (d && pts[i - 1] ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); });
      if (o.area && si === 0) paths += `<path d="${d}L${x(labels.length - 1)} ${y(lo)}L${x(0)} ${y(lo)}Z" fill="${s.color}" opacity=".10"/>`;
      paths += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"${s.dash ? ' stroke-dasharray="5 4"' : ''}/>`;
    });
    const slot = iw / Math.max(1, labels.length - 1);
    let hv = '';
    labels.forEach((l, i) => {
      const dots = series.map((s) => (s.pts[i] == null ? '' : `<circle class="pt" cx="${x(i)}" cy="${y(s.pts[i])}" r="4.5" fill="${s.color}"/>`)).join('');
      const tip = o.tip ? o.tip(i) : U.tipRows(l, series.map((s) => [s.color, s.name, (s.fmt || o.yFmt || U.money)(s.pts[i])]));
      hv += `<g class="hv"${o.go ? ` data-go="${esc(o.go(i))}"` : ''}${tipAttr(tip)}><line class="ln" x1="${x(i)}" x2="${x(i)}" y1="${m.t}" y2="${m.t + ih}"/>${dots}<rect class="hit" x="${x(i) - slot / 2}" y="${m.t}" width="${slot}" height="${ih}"/></g>`;
    });
    const legend = series.length > 1 ? `<div class="legend">${series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}${o.band ? `<span><i style="background:var(--s3);opacity:.4"></i>${esc(o.band.label)}</span>` : ''}</div>` : '';
    return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || 'line chart')}">${g}<line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${y(lo)}" y2="${y(lo)}"/>${paths}${hv}</svg>${legend}`;
  };

  /** column chart. items:[{label,value,color,tip,go}] */
  U.cols = function (items, o = {}) {
    const W = 760, H = o.h || 200, m = { l: 48, r: 10, t: 10, b: 26 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
    const sc = nice(Math.max(...items.map((d) => d.value), 0.0001)), y = (v) => m.t + ih - (v / sc.max) * ih;
    let g = ''; for (let v = 0; v <= sc.max + 1e-9; v += sc.step) g += `<g class="grid"><line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/></g><text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${(o.yFmt || U.num)(v)}</text>`;
    const bw = iw / items.length, w = Math.min(28, bw * 0.62), every = Math.ceil(items.length / (o.maxTicks || 15));
    items.forEach((d, i) => {
      const cx = m.l + bw * i + bw / 2, h = Math.max(1, (d.value / sc.max) * ih);
      g += `<rect class="bar"${d.go ? ` data-go="${esc(d.go)}"` : ''}${tipAttr(d.tip)} x="${cx - w / 2}" y="${y(d.value)}" width="${w}" height="${h}" rx="3" fill="${d.color || 'var(--s1)'}"/>`;
      if (i % every === 0) g += `<text x="${cx}" y="${H - 8}" text-anchor="middle">${esc(d.label)}</text>`;
    });
    return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || 'column chart')}">${g}<line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}"/></svg>`;
  };

  /** horizontal bars. items:[{label,value,color,tip,go,sub}] */
  U.hbars = function (items, o = {}) {
    const rowH = o.rowH || 28, W = o.W || 400, lw = o.labelW || 140, vw = 52, H = items.length * rowH + 6, max = Math.max(...items.map((d) => d.value), 0.0001) * (o.headroom || 1);
    let g = '';
    items.forEach((d, i) => {
      const yy = i * rowH + 3, bw = Math.max(2, (d.value / max) * (W - lw - vw));
      g += `<g class="bar"${d.go ? ` data-go="${esc(d.go)}"` : ''}${tipAttr(d.tip)}><rect x="0" y="${yy}" width="${W}" height="${rowH - 2}" fill="transparent"/><text class="cl" x="0" y="${yy + rowH / 2 + 3}">${esc(d.label.length > 21 ? d.label.slice(0, 20) + '…' : d.label)}</text><rect x="${lw}" y="${yy + 5}" width="${bw}" height="${rowH - 12}" rx="3" fill="${d.color || 'var(--s1)'}"/><text class="vl" x="${lw + bw + 6}" y="${yy + rowH / 2 + 3}">${esc(d.text ?? (o.fmt || U.money)(d.value))}</text></g>`;
    });
    return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || 'bar chart')}">${g}</svg>`;
  };

  U.spark = function (vals, color = 'var(--s1)', w = 96, h = 26) {
    const lo = Math.min(...vals), hi = Math.max(...vals), r = hi - lo || 1;
    const pts = vals.map((v, i) => `${((i / (vals.length - 1)) * (w - 4) + 2).toFixed(1)},${(h - 3 - ((v - lo) / r) * (h - 6)).toFixed(1)}`);
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${pts[pts.length - 1].split(',')[0]}" cy="${pts[pts.length - 1].split(',')[1]}" r="2.5" fill="${color}"/></svg>`;
  };
  U.meter = (v, color) => `<div class="meter"><i style="width:${Math.max(0, Math.min(1, v)) * 100}%;background:${color || 'var(--s1)'}"></i></div>`;

  // ---------- table component ----------
  const T = (U.tstate = {});
  /** cols:[{k,label,num,fmt(row)->html,sort(row)->val,cls}] rows:[obj] opts:{id,pageSize,go(row)->hash,search:[keys],foot:html,tall} */
  U.table = function (cols, rows, o) {
    const st = (T[o.id] = T[o.id] || { sort: o.sort || null, dir: o.dir || -1, page: 0, q: '' });
    let data = rows;
    if (o.search && st.q) { const q = st.q.toLowerCase(); data = data.filter((r) => o.search.some((k) => String(r[k] ?? '').toLowerCase().includes(q))); }
    if (st.sort) { const c = cols.find((c) => c.k === st.sort); const g = c.sort || ((r) => r[c.k]); data = [...data].sort((a, b) => { const x = g(a), y = g(b); return (x > y ? 1 : x < y ? -1 : 0) * st.dir; }); }
    const ps = o.pageSize || 15, pages = Math.max(1, Math.ceil(data.length / ps)); if (st.page >= pages) st.page = 0;
    const slice = data.slice(st.page * ps, (st.page + 1) * ps);
    const head = cols.map((c) => `<th class="${c.num ? 'num' : ''}" data-sort="${c.k}" data-t="${o.id}" title="Sort">${esc(c.label)}${st.sort === c.k ? (st.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('');
    const body = slice.map((r) => `<tr${o.go ? ` data-go="${esc(o.go(r))}"` : ''}>${cols.map((c) => `<td class="${c.num ? 'num' : ''} ${c.cls || ''}">${c.fmt ? c.fmt(r) : esc(r[c.k])}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}" class="muted" style="padding:20px;text-align:center">No rows match.</td></tr>`;
    const bar = o.search ? `<div class="row" style="margin-bottom:10px"><input class="search" id="q-${o.id}" data-tq="${o.id}" placeholder="Search…" value="${esc(st.q)}"><span class="muted" style="font-size:12.5px">${U.num(data.length)} rows</span><span class="sp"></span>${o.csv ? `<button class="btn sm" data-csv="${o.id}">⬇ Export CSV</button>` : ''}</div>` : o.csv ? `<div class="row" style="margin-bottom:10px"><span class="muted" style="font-size:12.5px">${U.num(data.length)} rows</span><span class="sp"></span><button class="btn sm" data-csv="${o.id}">⬇ Export CSV</button></div>` : '';
    U._csv[o.id] = { cols, rows: data };
    return `${bar}<div class="tw ${o.tall ? 'tall' : ''}"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody>${o.foot ? `<tfoot>${o.foot}</tfoot>` : ''}</table></div>${pages > 1 ? `<div class="pager"><span>Page ${st.page + 1} of ${pages}</span><button class="btn sm" data-pg="${o.id}:-1" ${st.page === 0 ? 'disabled' : ''}>‹ Prev</button><button class="btn sm" data-pg="${o.id}:1" ${st.page >= pages - 1 ? 'disabled' : ''}>Next ›</button></div>` : ''}`;
  };
  U._csv = {};
  U.downloadCSV = function (name, cols, rows) {
    const q = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const txt = [cols.map((c) => q(c.label)).join(',')].concat(rows.map((r) => cols.map((c) => q(c.csv ? c.csv(r) : r[c.k])).join(','))).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  // ---------- router ----------
  const App = (U.App = { views: {}, sim: null, guide: false });
  App.parse = function () {
    const h = location.hash.replace(/^#\/?/, '') || 'overview';
    const [path, qs] = h.split('?'); const [view, ...sub] = path.split('/');
    const q = {}; (qs || '').split('&').filter(Boolean).forEach((p) => { const [k, v] = p.split('='); q[k] = decodeURIComponent(v || ''); });
    return { view, sub: sub.join('/'), q, hash: '#/' + h };
  };
  App.hash = (view, sub, q) => `#/${view}${sub ? '/' + sub : ''}${q && Object.keys(q).filter((k) => q[k] != null && q[k] !== '').length ? '?' + Object.entries(q).filter(([, v]) => v != null && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&') : ''}`;
  App.go = (h) => { if (location.hash === h) App.render(); else location.hash = h; };
  App.withQ = (ctx, patch) => App.hash(ctx.view, ctx.sub, Object.assign({}, ctx.q, patch));

  const NAV = [
    ['Platform operations', [['overview', '◎', 'Platform overview'], ['pipeline', '⇉', 'Pipeline monitor'], ['quality', '✓', 'Data quality'], ['lineage', '⑂', 'Data lineage'], ['governance', '⚖', 'Audit & governance']]],
    ['Business analytics', [['reporting', '▤', 'Close pack & MLR'], ['analytics', '◔', 'Portfolio analytics']]],
    ['Learn', [['learn', '◧', 'Learn the console']]],
  ];
  const TITLES = { overview: 'Platform overview', pipeline: 'Pipeline monitor', quality: 'Data quality', lineage: 'Data lineage', governance: 'Audit & governance', reporting: 'Close pack & MLR reporting', learn: 'Learn the console', analytics: 'Portfolio analytics' };

  App.render = function () {
    const ctx = App.parse(); if (!App.views[ctx.view]) { location.hash = '#/overview'; return; }
    App.ctx = ctx;
    const v = App.views[ctx.view];
    const alerts = App.alertCount ? App.alertCount() : 0;
    const crumbs = (v.crumbs ? v.crumbs(ctx) : [[TITLES[ctx.view]]]).map(([t, h], i, a) => (i < a.length - 1 && h ? `<a href="${h}">${esc(t)}</a><span>›</span>` : i < a.length - 1 ? `<span>${esc(t)}</span><span>›</span>` : `<b>${esc(t)}</b>`)).join('');
    const nav = NAV.map(([g, items]) => `<div class="navgrp">${g}</div>` + items.map(([id, ic, t]) => `<a href="#/${id}" class="${ctx.view === id ? 'on' : ''}"><span class="ico">${ic}</span><span class="t">${t}</span>${id === 'quality' && alerts ? '<span class="dot" title="Warnings open"></span>' : ''}</a>`).join('')).join('');
    const running = !!App.sim;
    document.getElementById('app').innerHTML = `
      <div class="app">
        <aside class="side"><div class="brand"><i>H</i><span>Claims360 Health<small>Harborview Health Plan</small></span></div><nav class="nav">${nav}</nav>
          <div class="sidefoot"><button class="linkbtn" data-about>About Claims360 Health</button><br>Version 3.1.0</div></aside>
        <div class="main"><header class="top"><div class="crumbs">${crumbs}</div><span class="sp"></span>
          <button class="btn" id="b-guide">Guided tour</button>
          <button class="btn pri" id="b-run" ${running ? 'disabled' : ''}>${running ? 'Pipeline running…' : '⟳ Run pipeline'}</button>
          <button class="btn" id="b-theme" title="Toggle light / dark">◐</button></header>
          <div class="page">${v.render(ctx)}</div></div></div>
      <div id="drawer"></div><div id="guide"></div>`;
    if (ctx.q.d) drawer(ctx);
    renderGuide();
    document.title = `${TITLES[ctx.view]} · Claims360 Health`;
    if (v.after) v.after(ctx);
    if (App.afterRender) App.afterRender();
    if (App._focus) { const el = document.getElementById(App._focus.id); if (el) { el.focus(); el.setSelectionRange(App._focus.pos, App._focus.pos); } App._focus = null; }
  };
  function drawer(ctx) {
    const [kind, id] = ctx.q.d.split(':'); const fn = App.drawers[kind]; if (!fn) return;
    const close = App.withQ(ctx, { d: null });
    document.getElementById('drawer').innerHTML = `<div class="drawer-bg" data-go="${close}"></div><aside class="drawer" role="dialog" aria-modal="true"><button class="btn sm x" data-go="${close}">✕ Close</button>${fn(id, ctx)}</aside>`;
  }
  App.drawers = {};

  // ---------- global events ----------
  const tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip);
  document.addEventListener('mousemove', (e) => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) { tip.style.display = 'none'; return; }
    tip.innerHTML = t.getAttribute('data-tip'); tip.style.display = 'block';
    const r = tip.getBoundingClientRect(); let x = e.clientX + 14, y = e.clientY + 14;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14; if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  });
  document.addEventListener('click', (e) => {
    const t = e.target;
    const go = t.closest('[data-go]'); const sort = t.closest('th[data-sort]'); const pg = t.closest('[data-pg]'); const csv = t.closest('[data-csv]');
    if (t.closest('#b-theme')) { const d = document.documentElement; const cur = d.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); const nx = cur === 'dark' ? 'light' : 'dark'; d.setAttribute('data-theme', nx); try { localStorage.setItem('c360h-theme', nx); } catch (_) {} return; }
    if (t.closest('#b-guide')) { App.guide = !App.guide; renderGuide(); return; }
    if (t.closest('#b-run')) { App.runPipeline && App.runPipeline(); return; }
    if (t.closest('[data-gx]')) { App.guide = false; renderGuide(); return; }
    if (sort) { const s = (T[sort.dataset.t] = T[sort.dataset.t] || { dir: -1, page: 0, q: '' }); if (s.sort === sort.dataset.sort) s.dir *= -1; else { s.sort = sort.dataset.sort; s.dir = -1; } App.render(); return; }
    if (pg) { const [id, d] = pg.dataset.pg.split(':'); T[id].page += +d; App.render(); return; }
    if (csv) { const x = U._csv[csv.dataset.csv]; U.downloadCSV(`claims360h_${csv.dataset.csv}.csv`, x.cols.filter((c) => !c.nocsv), x.rows); return; }
    if (go) { e.preventDefault(); App.go(go.dataset.go); }
  });
  let qt; document.addEventListener('input', (e) => {
    const i = e.target.closest && e.target.closest('[data-tq]'); if (!i) return;
    clearTimeout(qt); qt = setTimeout(() => { T[i.dataset.tq].q = i.value; T[i.dataset.tq].page = 0; App._focus = { id: i.id, pos: i.selectionStart }; App.render(); }, 180);
  });
  document.addEventListener('change', (e) => { const s = e.target.closest && e.target.closest('[data-sel]'); if (s) App.go(s.value); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && App.ctx && App.ctx.q.d) App.go(App.withQ(App.ctx, { d: null })); });
  window.addEventListener('hashchange', () => App.render());

  function renderGuide() { if (App.guideRender) App.guideRender(); }

  // ---------- pipeline simulation ----------
  App.runPipeline = function () {
    if (App.sim) return; const O = C.ops;
    const run = O.simulate(); App.sim = { run, step: -1 };
    location.hash = '#/pipeline';
    const tick = () => {
      App.sim.step++;
      if (App.sim.step >= run.stages.length) { O.runs.push(run); App.sim = null; App.simDone = run.id; App.go('#/pipeline/run/' + run.id); return; }
      App.render(); setTimeout(tick, 520);
    };
    tick();
  };

  U.start = function () {
    try { const t = localStorage.getItem('c360h-theme'); if (t) document.documentElement.setAttribute('data-theme', t); } catch (_) {}
    App.render();
  };
})();
