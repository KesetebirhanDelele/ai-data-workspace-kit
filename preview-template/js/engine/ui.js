/* Preview engine UI toolkit: SVG charts, tables, tooltip, drawer, router, theme.
 * Adapted from the Claims360 Health console (examples/health-insurance). Do not edit per kit. */
(function () {
  const E = globalThis.ENGINE;
  const U = (globalThis.UI = {});
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  U.esc = esc;
  Object.assign(U, E.fmt);

  const ICON = { ok: '✓', success: '✓', pass: '✓', warn: '!', warning: '!', fail: '✕', failed: '✕', skipped: '–', info: 'i', running: '●' };
  const LABEL = { ok: 'OK', success: 'Success', pass: 'Pass', warn: 'Warning', warning: 'Warning', fail: 'Fail', failed: 'Failed', skipped: 'Skipped', info: 'Info', running: 'Running' };
  U.badge = (s, label) => `<span class="badge ${esc(s)}">${ICON[s] ? `<span aria-hidden="true">${ICON[s]}</span>` : ''}${esc(label ?? LABEL[s] ?? s)}</span>`;
  U.delta = (cur, prev, opts = {}) => {
    if (prev == null || cur == null || prev === 0) return '';
    const ch = opts.pts ? cur - prev : (cur - prev) / Math.abs(prev), up = ch >= 0;
    const good = opts.invert ? !up : up, flat = Math.abs(ch) < 0.002;
    const txt = opts.pts ? `${up ? '+' : '−'}${Math.abs(ch * 100).toFixed(1)} pts` : `${up ? '+' : '−'}${Math.abs(ch * 100).toFixed(1)}%`;
    return `<span class="delta ${flat ? 'flat' : (up ? 'up' : 'dn') + '-' + (good ? 'good' : 'bad')}">${flat ? '▬' : up ? '▲' : '▼'} ${txt}</span>`;
  };

  // ---------- charts ----------
  const SC = (U.SC = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)', 'var(--s7)', 'var(--s8)']);
  function nice(max, n = 4) {
    if (!(max > 0)) return { max: 1, step: 0.25 };
    const raw = max / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
    return { max: Math.ceil(max / step) * step, step };
  }
  const tipAttr = (html) => (html ? ` data-tip="${esc(html)}"` : '');
  U.tipRows = (title, rows) => `<b>${esc(title)}</b>` + rows.map(([c, l, v]) => `<div class="r"><span>${c ? `<i style="background:${c}"></i>` : ''}${esc(l)}</span><span>${esc(v)}</span></div>`).join('');

  /** series:[{name,color,dash,pts:[y|null],fmt}] labels:[x] o:{h,yFmt,min,go:(i)=>hash} */
  U.line = function (labels, series, o = {}) {
    const W = 760, H = o.h || 240, m = { l: 56, r: 14, t: 12, b: 28 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
    const all = series.flatMap((s) => s.pts).filter((v) => v != null);
    if (!all.length) return '<p class="muted">No data for this selection.</p>';
    const lo = o.min ?? Math.min(0, ...all), sc = nice(Math.max(...all) - lo), hi = lo + sc.max;
    const yf = o.yFmt || U.money;
    const x = (i) => m.l + (labels.length === 1 ? iw / 2 : (iw * i) / (labels.length - 1)), y = (v) => m.t + ih - ((v - lo) / (hi - lo)) * ih;
    let g = '';
    for (let v = lo; v <= hi + 1e-9; v += sc.step) g += `<g class="grid"><line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/></g><text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${yf(v)}</text>`;
    const every = Math.ceil(labels.length / (o.maxTicks || 12));
    labels.forEach((l, i) => { if (i % every === 0 || i === labels.length - 1) g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>`; });
    let paths = '';
    series.forEach((s, si) => {
      const pts = s.pts.map((v, i) => (v == null ? null : [x(i), y(v)]));
      let d = ''; pts.forEach((p, i) => { if (p) d += (d && pts[i - 1] ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); });
      if (o.area && si === 0 && d) paths += `<path d="${d}L${x(labels.length - 1)} ${y(lo)}L${x(0)} ${y(lo)}Z" fill="${s.color}" opacity=".10"/>`;
      paths += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"${s.dash ? ' stroke-dasharray="5 4"' : ''}/>`;
    });
    const slot = iw / Math.max(1, labels.length - 1);
    let hv = '';
    labels.forEach((l, i) => {
      const dots = series.map((s) => (s.pts[i] == null ? '' : `<circle class="pt" cx="${x(i)}" cy="${y(s.pts[i])}" r="4.5" fill="${s.color}"/>`)).join('');
      const tip = U.tipRows(l, series.map((s) => [s.color, s.name, (s.fmt || yf)(s.pts[i])]));
      hv += `<g class="hv"${o.go ? ` data-go="${esc(o.go(i))}"` : ''}${tipAttr(tip)}><line class="ln" x1="${x(i)}" x2="${x(i)}" y1="${m.t}" y2="${m.t + ih}"/>${dots}<rect class="hit" x="${x(i) - slot / 2}" y="${m.t}" width="${slot}" height="${ih}"/></g>`;
    });
    const legend = series.length > 1 ? `<div class="legend">${series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>` : '';
    return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || 'line chart')}">${g}<line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${y(lo)}" y2="${y(lo)}"/>${paths}${hv}</svg>${legend}`;
  };

  /** items:[{label,value,color,tip,go}] */
  U.cols = function (items, o = {}) {
    if (!items.length) return '<p class="muted">No data for this selection.</p>';
    const W = 760, H = o.h || 200, m = { l: 52, r: 10, t: 10, b: 26 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
    const sc = nice(Math.max(...items.map((d) => d.value || 0), 0.0001)), y = (v) => m.t + ih - (v / sc.max) * ih;
    const yf = o.yFmt || U.num;
    let g = ''; for (let v = 0; v <= sc.max + 1e-9; v += sc.step) g += `<g class="grid"><line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/></g><text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${yf(v)}</text>`;
    const bw = iw / items.length, w = Math.min(28, bw * 0.62), every = Math.ceil(items.length / (o.maxTicks || 15));
    items.forEach((d, i) => {
      const cx = m.l + bw * i + bw / 2, h = Math.max(1, ((d.value || 0) / sc.max) * ih);
      g += `<rect class="bar"${d.go ? ` data-go="${esc(d.go)}"` : ''}${tipAttr(d.tip)} x="${cx - w / 2}" y="${y(d.value || 0)}" width="${w}" height="${h}" rx="3" fill="${d.color || 'var(--s1)'}"/>`;
      if (i % every === 0) g += `<text x="${cx}" y="${H - 8}" text-anchor="middle">${esc(d.label)}</text>`;
    });
    return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || 'column chart')}">${g}<line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}"/></svg>`;
  };

  /** items:[{label,value,color,tip,go,text}] */
  U.hbars = function (items, o = {}) {
    if (!items.length) return '<p class="muted">No data for this selection.</p>';
    const rowH = o.rowH || 28, W = o.W || 420, lw = o.labelW || 150, vw = 64, H = items.length * rowH + 6, max = Math.max(...items.map((d) => Math.abs(d.value || 0)), 0.0001);
    let g = '';
    items.forEach((d, i) => {
      const yy = i * rowH + 3, bw = Math.max(2, (Math.abs(d.value || 0) / max) * (W - lw - vw));
      g += `<g class="bar"${d.go ? ` data-go="${esc(d.go)}"` : ''}${tipAttr(d.tip)}><rect x="0" y="${yy}" width="${W}" height="${rowH - 2}" fill="transparent"/><text class="cl" x="0" y="${yy + rowH / 2 + 3}">${esc(d.label.length > 22 ? d.label.slice(0, 21) + '…' : d.label)}</text><rect x="${lw}" y="${yy + 5}" width="${bw}" height="${rowH - 12}" rx="3" fill="${d.color || 'var(--s1)'}"/><text class="vl" x="${lw + bw + 6}" y="${yy + rowH / 2 + 3}">${esc(d.text ?? (o.fmt || U.money)(d.value))}</text></g>`;
    });
    return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || 'bar chart')}">${g}</svg>`;
  };

  U.spark = function (vals, color = 'var(--s1)', w = 96, h = 26) {
    const v = vals.filter((x) => x != null); if (v.length < 2) return '';
    const lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1;
    const pts = v.map((x, i) => `${((i / (v.length - 1)) * (w - 4) + 2).toFixed(1)},${(h - 3 - ((x - lo) / r) * (h - 6)).toFixed(1)}`);
    const [lx, ly] = pts[pts.length - 1].split(',');
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${lx}" cy="${ly}" r="2.5" fill="${color}"/></svg>`;
  };
  U.meter = (v, color) => `<div class="meter"><i style="width:${Math.max(0, Math.min(1, v || 0)) * 100}%;background:${color || 'var(--s1)'}"></i></div>`;

  // ---------- table ----------
  const T = (U.tstate = {});
  U._csv = {};
  /** cols:[{k,label,num,fmt(row)->html,sort(row),csv(row)}] rows:[obj] o:{id,pageSize,go(row),search:[keys],foot,csv,tall} */
  U.table = function (cols, rows, o) {
    const st = (T[o.id] = T[o.id] || { sort: o.sort || null, dir: o.dir || -1, page: 0, q: '' });
    let data = rows;
    if (o.search && st.q) { const q = st.q.toLowerCase(); data = data.filter((r) => o.search.some((k) => String(r[k] ?? '').toLowerCase().includes(q))); }
    if (st.sort) { const c = cols.find((c) => c.k === st.sort); if (c) { const g = c.sort || ((r) => r[c.k]); data = [...data].sort((a, b) => { const x = g(a), y = g(b); return (x > y ? 1 : x < y ? -1 : 0) * st.dir; }); } }
    const ps = o.pageSize || 15, pages = Math.max(1, Math.ceil(data.length / ps)); if (st.page >= pages) st.page = 0;
    const slice = data.slice(st.page * ps, (st.page + 1) * ps);
    const head = cols.map((c) => `<th class="${c.num ? 'num' : ''}" data-sort="${esc(c.k)}" data-t="${o.id}" title="Sort">${esc(c.label)}${st.sort === c.k ? (st.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('');
    const body = slice.map((r) => `<tr${o.go ? ` data-go="${esc(o.go(r))}"` : ''}>${cols.map((c) => `<td class="${c.num ? 'num' : ''} ${c.cls || ''}">${c.fmt ? c.fmt(r) : esc(r[c.k])}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}" class="muted" style="padding:20px;text-align:center">No rows match.</td></tr>`;
    const tools = `${o.search ? `<input class="search" id="q-${o.id}" data-tq="${o.id}" placeholder="Search…" value="${esc(st.q)}">` : ''}<span class="muted" style="font-size:12.5px">${U.num(data.length)} rows</span><span class="sp"></span>${o.csv ? `<button class="btn sm" data-csv="${o.id}">⬇ Export CSV</button>` : ''}`;
    U._csv[o.id] = { cols, rows: data };
    return `${o.search || o.csv ? `<div class="row" style="margin-bottom:10px">${tools}</div>` : ''}<div class="tw ${o.tall ? 'tall' : ''}"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody>${o.foot ? `<tfoot>${o.foot}</tfoot>` : ''}</table></div>${pages > 1 ? `<div class="pager"><span>Page ${st.page + 1} of ${pages}</span><button class="btn sm" data-pg="${o.id}:-1" ${st.page === 0 ? 'disabled' : ''}>‹ Prev</button><button class="btn sm" data-pg="${o.id}:1" ${st.page >= pages - 1 ? 'disabled' : ''}>Next ›</button></div>` : ''}`;
  };
  U.downloadCSV = function (name, cols, rows) {
    const q = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const txt = [cols.map((c) => q(c.label)).join(',')].concat(rows.map((r) => cols.map((c) => q(c.csv ? c.csv(r) : r[c.k])).join(','))).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  // ---------- router ----------
  const App = (U.App = { types: {}, drawers: {}, sim: null });
  App.parse = function () {
    const K = globalThis.KIT;
    const h = location.hash.replace(/^#\/?/, '') || K.pages[0].id;
    const [path, qs] = h.split('?'); const [view, ...sub] = path.split('/');
    const q = {}; (qs || '').split('&').filter(Boolean).forEach((p) => { const [k, v] = p.split('='); q[k] = decodeURIComponent(v || ''); });
    return { view, sub: sub.join('/'), q, hash: '#/' + h };
  };
  App.hash = (view, sub, q) => { const qq = Object.entries(q || {}).filter(([, v]) => v != null && v !== ''); return `#/${view}${sub ? '/' + sub : ''}${qq.length ? '?' + qq.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&') : ''}`; };
  App.go = (h) => { if (location.hash === h) App.render(); else location.hash = h; };
  App.withQ = (ctx, patch) => App.hash(ctx.view, ctx.sub, Object.assign({}, ctx.q, patch));
  App.page = (id) => globalThis.KIT.pages.find((p) => p.id === id);

  App.render = function () {
    const K = globalThis.KIT, M = K.meta;
    const ctx = App.parse(); const page = App.page(ctx.view);
    if (!page) { location.hash = '#/' + K.pages[0].id; return; }
    const type = App.types[page.type];
    App.ctx = ctx; ctx.page = page;
    const groups = [];
    for (const p of K.pages) { if (p.hidden) continue; let g = groups.find((x) => x[0] === (p.group || '')); if (!g) groups.push((g = [p.group || '', []])); g[1].push(p); }
    const warnDot = (p) => p.type === 'quality' && E.runRules().some((r) => r.status === 'warn' || r.status === 'fail');
    const nav = groups.map(([g, items]) => (g ? `<div class="navgrp">${esc(g)}</div>` : '') + items.map((p) => `<a href="#/${p.id}" class="${ctx.view === p.id ? 'on' : ''}"><span class="ico">${p.icon || '•'}</span><span class="t">${esc(p.title)}</span>${warnDot(p) ? '<span class="dot" title="Warnings open"></span>' : ''}</a>`).join('')).join('');
    let body;
    try { body = type ? type.render(page, ctx) : `<div class="card">Unknown page type "${esc(page.type)}".</div>`; }
    catch (err) { body = `<div class="alert crit"><div class="ic">✕</div><div><b>This page failed to render</b><span>${esc(err.message)}</span></div></div>`; console.error(err); }
    const hasRun = K.pages.some((p) => p.type === 'pipeline');
    document.getElementById('app').innerHTML = `
      <div class="app">
        <aside class="side"><div class="brand"><i>${esc(M.brandLetter || M.company[0])}</i><span>${esc(M.product)}<small>${esc(M.company)}</small></span></div><nav class="nav">${nav}</nav>
          <div class="sidefoot"><button class="linkbtn" data-about>About this preview</button><br>${esc(M.role)} · v${esc(M.version || '1.0')}</div></aside>
        <div class="main"><header class="top"><div class="crumbs"><span>${esc(page.group || '')}</span>${page.group ? '<span>›</span>' : ''}<b>${esc(page.title)}</b>${ctx.sub ? `<span>›</span><b>${esc(ctx.sub)}</b>` : ''}</div><span class="sp"></span>
          <span class="pill syn" title="All data is synthetic">Preview · synthetic data</span>
          <button class="btn" id="b-tour" title="A step-by-step walk through this preview">▶ Guided tour</button>
          ${hasRun ? `<button class="btn pri" id="b-run" ${App.sim ? 'disabled' : ''}>${App.sim ? 'Pipeline running…' : '⟳ Run pipeline'}</button>` : ''}
          <button class="btn" id="b-theme" title="Toggle light / dark">◐</button></header>
          <div class="page">${body}</div></div></div>
      <div id="drawer"></div><div id="modal"></div>`;
    if (ctx.q.d) drawer(ctx);
    if (App.showAbout) about();
    document.title = `${page.title} · ${M.product}`;
    if (type && type.after) type.after(page, ctx);
    if (App.afterRender) App.afterRender();
    if (App._focus) { const el = document.getElementById(App._focus.id); if (el) { el.focus(); el.setSelectionRange(App._focus.pos, App._focus.pos); } App._focus = null; }
  };
  function drawer(ctx) {
    const [kind, ...rest] = ctx.q.d.split(':'); const fn = App.drawers[kind]; if (!fn) return;
    const close = App.withQ(ctx, { d: null });
    document.getElementById('drawer').innerHTML = `<div class="drawer-bg" data-go="${close}"></div><aside class="drawer" role="dialog" aria-modal="true"><button class="btn sm x" data-go="${close}">✕ Close</button>${fn(rest.join(':'), ctx)}</aside>`;
  }
  function about() {
    const K = globalThis.KIT, M = K.meta;
    const st = M.stack || {};
    document.getElementById('modal').innerHTML = `<div class="modal-bg" data-about-x><div class="modal" role="dialog" aria-modal="true" onclick="event.stopPropagation()">
      <h2>About this preview</h2>
      <p class="muted" style="margin:0 0 12px">${esc(M.product)} for ${esc(M.company)}, a fictional ${esc(M.industry)} organisation.</p>
      <p>This is <b>part 5 of your kit: the interactive preview</b>. It shows what the finished ${esc(M.role)} work looks like before you build it. The real build (part 6) runs in your own tools; it must produce the same numbers shown here.</p>
      <dl class="kv">${Object.entries(st).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}<dt>Data as of</dt><dd>${esc(E.dayLabel(M.asOf))}</dd><dt>Seed</dt><dd class="mono">${esc(M.seed)}</dd></dl>
      <p class="muted" style="font-size:12.5px">All names, figures and records are synthetic, generated from the seed above. Nothing here describes a real company.</p>
      <div class="row"><span class="sp"></span><button class="btn pri" data-about-x>Close</button></div></div></div>`;
  }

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
    if (t.closest('#b-theme')) { const d = document.documentElement; const cur = d.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); const nx = cur === 'dark' ? 'light' : 'dark'; d.setAttribute('data-theme', nx); try { localStorage.setItem('kit-theme', nx); } catch (_) {} return; }
    if (t.closest('#b-run')) { App.runPipeline && App.runPipeline(); return; }
    if (t.closest('[data-about-x]')) { App.showAbout = false; document.getElementById('modal').innerHTML = ''; return; }
    if (t.closest('[data-about]')) { App.showAbout = true; about(); return; }
    const act = t.closest('[data-act]'); if (act && App.actions[act.dataset.act]) { App.actions[act.dataset.act](act); return; }
    const sort = t.closest('th[data-sort]'); const pg = t.closest('[data-pg]'); const csv = t.closest('[data-csv]'); const go = t.closest('[data-go]');
    if (sort) { const s = (T[sort.dataset.t] = T[sort.dataset.t] || { dir: -1, page: 0, q: '' }); if (s.sort === sort.dataset.sort) s.dir *= -1; else { s.sort = sort.dataset.sort; s.dir = -1; } App.render(); return; }
    if (pg) { const [id, d] = pg.dataset.pg.split(':'); T[id].page += +d; App.render(); return; }
    if (csv) { const x = U._csv[csv.dataset.csv]; U.downloadCSV(`${csv.dataset.csv}.csv`, x.cols.filter((c) => !c.nocsv), x.rows); return; }
    if (go) { e.preventDefault(); App.go(go.dataset.go); }
  });
  App.actions = {};
  let qt; document.addEventListener('input', (e) => {
    const i = e.target.closest && e.target.closest('[data-tq]'); if (!i) return;
    clearTimeout(qt); qt = setTimeout(() => { T[i.dataset.tq] = T[i.dataset.tq] || { dir: -1, page: 0, q: '' }; T[i.dataset.tq].q = i.value; T[i.dataset.tq].page = 0; App._focus = { id: i.id, pos: i.selectionStart }; App.render(); }, 180);
  });
  document.addEventListener('change', (e) => { const s = e.target.closest && e.target.closest('[data-sel]'); if (s) App.go(s.value); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && App.ctx && App.ctx.q.d) App.go(App.withQ(App.ctx, { d: null })); });
  window.addEventListener('hashchange', () => App.render());

  U.start = function () {
    try { const t = localStorage.getItem('kit-theme'); if (t) document.documentElement.setAttribute('data-theme', t); } catch (_) {}
    try { E.load(); } catch (err) { document.getElementById('app').innerHTML = `<div style="padding:40px"><h2>The preview could not load its data</h2><p>${esc(err.message)}</p><p>Check js/kit/generator.js and js/kit/kit.js.</p></div>`; throw err; }
    App.render();
    if (App.maybeWelcome) App.maybeWelcome();
  };
})();
