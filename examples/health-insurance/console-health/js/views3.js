/* Views: Portfolio analytics (with drill-downs), Audit & governance, member / claim drawers */
(function () {
  const C = globalThis.C360, O = C.ops, U = globalThis.UI, App = U.App, esc = U.esc, V = globalThis.V;
  const AM = C.ASOF_M;
  const DIM = {
    lob: { key: 'l', list: C.LOBS, byId: C.lobById, label: 'Line of business' }, region: { key: 'r', list: C.REGIONS, byId: C.regById, label: 'Region' },
    age: { key: 'a', list: C.AGES, byId: C.ageById, label: 'Age band' }, cat: { key: 'c', list: C.CATS, byId: C.catById, label: 'Service category' },
  };
  const nm = (d, i) => d.list[i].name;
  const METRICS = { mlr: ['MLR', (v) => U.pct(v)], prem: ['Premium revenue', U.money], incd: ['Incurred claims', U.money], pmpm: ['Incurred PMPM', U.pmpm], util: ['Utilization / 1,000 members', (v) => Math.round(v).toLocaleString('en-US')], sev: ['Cost per claim', U.money], mm: ['Member months', U.num] };
  const mlrCol = (v) => (v > 0.92 ? 'var(--crit)' : v > 0.88 ? 'var(--warn)' : 'var(--good)');

  function filt(ctx) {
    const q = ctx.q, f = { m0: q.m0 ? C.mFromKey(q.m0) : AM - 11, m1: q.m1 ? C.mFromKey(q.m1) : AM };
    for (const [name, d] of Object.entries(DIM)) f[d.key] = q[name] != null && q[name] !== '' && d.byId[q[name]] != null ? d.byId[q[name]] : null;
    return f;
  }
  // row caches so sorting / paging does not rebuild 60k rows
  let claimCache = { key: '', rows: [] }, memCache = { key: '', rows: [] };
  const inF = (o, f) => (f.l == null || o.l === f.l) && (f.r == null || o.r === f.r) && (f.a == null || o.a === f.a);

  App.views.analytics = {
    crumbs(ctx) {
      const out = [['Portfolio analytics', '#/analytics']], names = ['lob', 'region', 'age', 'cat'];
      for (const name of names) if (ctx.q[name] && DIM[name].byId[ctx.q[name]] != null) out.push([nm(DIM[name], DIM[name].byId[ctx.q[name]]), App.hash('analytics', '', { ...ctx.q, ...Object.fromEntries(names.filter((n) => n !== name && !ctx.q[n]).map((n) => [n, null])), d: null })]);
      return out;
    },
    render(ctx) {
      const f = filt(ctx), q = ctx.q, metric = q.metric && METRICS[q.metric] ? q.metric : 'mlr', tab = q.t || 'claims';
      const patch = (p) => App.hash('analytics', '', { ...q, ...p, d: null });
      const len = f.m1 - f.m0 + 1, pf = { ...f, m0: f.m0 - len, m1: f.m0 - 1 };
      const cur = C.agg(f), prev = f.m0 - len >= 0 ? C.agg(pf) : null;
      const preset = (a, b, t) => `<a class="btn sm ${f.m0 === a && f.m1 === b ? 'pri' : ''}" href="${patch({ m0: C.mKey(a), m1: C.mKey(b) })}">${t}</a>`;
      const chips = Object.entries(DIM).filter(([n]) => q[n] && DIM[n].byId[q[n]] != null).map(([n, d]) => `<span class="chip x" data-go="${patch({ [n]: null })}">${d.label}: <b>${esc(nm(d, d.byId[q[n]]))}</b> ✕</span>`).join('');
      const bar = `<div class="chips">${preset(AM - 11, AM, 'Last 12 months')}${preset(AM - 8, AM, 'YTD 2026')}${preset(AM - 23, AM, 'Last 24 months')}${preset(AM, AM, C.mShort(AM))}<span class="muted" style="margin-left:6px">${C.mLabel(f.m0)} – ${C.mLabel(f.m1)}</span><span style="width:12px"></span>${chips || '<span class="muted">Click any bar, cell or row below to drill down</span>'}${chips ? `<a class="btn sm" href="${patch({ lob: null, region: null, age: null, cat: null })}">Clear filters</a>` : ''}</div>`;
      const dl = (key, inv, o = {}) => (prev ? U.delta(cur[key], prev[key], { invert: inv, ...o }) : '');
      const s0 = Math.min(f.m0, f.m1 - 12), ser = C.series({ ...f, m0: Math.max(0, s0) });
      const mSel = `<select class="search" data-sel aria-label="Metric">${Object.entries(METRICS).map(([k, [l]]) => `<option value="${patch({ metric: k })}" ${k === metric ? 'selected' : ''}>${l}</option>`).join('')}</select>`;

      const breakdown = (name) => {
        const d = DIM[name], ff = { ...f, [d.key]: null }, a = C.agg(ff, d.key);
        const mt = name === 'cat' && (metric === 'prem' || metric === 'mm') ? 'incd' : metric;
        let arr = [...a.entries()].map(([i, v]) => ({ i, v, n: d.list[i] })).filter((x) => x.v[mt] != null);
        arr.sort((x, y) => y.v[mt] - x.v[mt]);
        const selI = f[d.key];
        return V.card(`${METRICS[mt][0]}${name === 'cat' && mt === 'mlr' ? ' (contribution)' : ''} by ${d.label.toLowerCase()}`, selI != null ? 'Filtered — click the selected bar to clear' : 'Click a bar to drill in', U.hbars(arr.map((x) => ({ label: x.n.name, value: Math.max(0, x.v[mt]), text: METRICS[mt][1](x.v[mt]), color: selI != null && selI !== x.i ? 'color-mix(in srgb, var(--s1) 35%, transparent)' : mt === 'mlr' && name !== 'cat' ? mlrCol(x.v.mlr) : 'var(--s1)', go: patch({ [name]: selI === x.i ? null : x.n.id }), tip: U.tipRows(x.n.name, [[null, 'Premium', name === 'cat' ? '–' : U.money(x.v.prem)], [null, 'Incurred', U.money(x.v.incd)], [null, name === 'cat' ? 'MLR contribution' : 'MLR', U.pct(x.v.mlr)], [null, 'Incurred PMPM', U.pmpm(x.v.pmpm)], [null, 'Claims', U.num(x.v.nc)], [null, 'Utilization /1,000', x.v.util == null ? '–' : Math.round(x.v.util)], [null, 'Cost per claim', U.money(x.v.sev)]]) })), { labelW: 160, rowH: 26, headroom: 1.12 }) + (mt === 'mlr' && name !== 'cat' ? '<div class="legend"><span><i style="background:var(--good)"></i>✓ ≤88%</span><span><i style="background:var(--warn)"></i>! 88–92%</span><span><i style="background:var(--crit)"></i>✕ &gt;92%</span></div>' : ''));
      };

      // heatmap: line of business x region (or x age band when a region is chosen)
      const hDim = f.r != null ? 'age' : 'region', hd = DIM[hDim];
      const cellAgg = new Map();
      for (const c of C.cube) {
        if (c.m < f.m0 || c.m > f.m1 || (f.r != null && c.r !== f.r) || (f.a != null && c.a !== f.a) || (f.l != null && c.l !== f.l)) continue;
        if (f.c != null && c.c !== 7 && c.c !== f.c) continue;
        const key = c.l * 100 + (hDim === 'region' ? c.r : c.a); let o = cellAgg.get(key); if (!o) cellAgg.set(key, (o = { np: 0, incd: 0, nc: 0 }));
        o.np += c.prem - c.tax; o.incd += c.incd; o.nc += c.nc;
      }
      const hl = hd.list, lobs = f.l != null ? [f.l] : C.LOBS.map((_, i) => i);
      const heat = `<div class="tw"><table class="heat"><thead><tr><th></th>${hl.map((x) => `<th title="${esc(x.name)}" style="text-align:center">${esc(x.id)}</th>`).join('')}</tr></thead><tbody>${lobs.map((p) => `<tr><td style="white-space:nowrap"><b>${C.LOBS[p].id}</b></td>${hl.map((x, j) => {
        const o = cellAgg.get(p * 100 + j); if (!o || o.np < 150000) return '<td class="hc muted">–</td>';
        const lr = o.incd / o.np, t = Math.min(1, Math.abs(lr - 0.85) / 0.2), col = lr >= 0.85 ? 'var(--s8)' : 'var(--s1)';
        return `<td class="hc" data-go="${patch({ lob: C.LOBS[p].id, [hDim]: x.id })}" style="background:color-mix(in srgb, ${col} ${Math.round(t * 75)}%, var(--surface))" data-tip="${esc(U.tipRows(`${C.LOBS[p].name} × ${x.name}`, [[null, 'MLR', U.pct(lr)], [null, 'Adjusted premium', U.money(o.np)], [null, 'Incurred', U.money(o.incd)], [null, 'Claims', U.num(o.nc)]]))}">${Math.round(lr * 100)}%</td>`;
      }).join('')}</tr>`).join('')}</tbody></table></div><div class="legend"><span>Cell = MLR. Teal &lt; 85% &lt; red; darker = further from 85%. Cells under $150K adjusted premium are hidden.</span></div>`;

      // drill table
      let drill = '';
      const key = JSON.stringify([f, tab]);
      if (tab === 'members') {
        if (memCache.key !== key) {
          const rows = []; const win = (m) => m >= f.m0 && m <= f.m1;
          for (const mem of C.members) {
            if (!inF(mem, f)) continue;
            const a = Math.max(mem.sm, f.m0), z = Math.min(mem.em ?? AM, f.m1); if (z < a) continue;
            let prem = 0; const L = C.LOBS[mem.l]; for (let k = a; k <= z; k++) prem += C.memPrem(mem, k) * (1 - L.tax);
            let inc = 0, paid = 0, nc = 0; for (const i of mem.claims) { const c = C.claims[i]; const rm = C.monthOfDay(c.rec); if (!win(rm) || (f.c != null && c.cat !== f.c)) continue; nc++; inc += C.incTo(c, C.mEnd(f.m1)); paid += C.paidTo(c, C.mEnd(f.m1)); }
            rows.push({ idx: mem.idx, id: mem.id, name: `${mem.first} ${mem.last}`, lob: L.id, region: C.REGIONS[mem.r].id, age: C.AGES[mem.a].name, plan: mem.plan, status: mem.em != null ? 'Termed' : 'Active', months: z - a + 1, prem, nc, inc, paid, mlr: prem > 0 ? inc / prem : null });
          }
          memCache = { key, rows };
        }
        drill = U.table([{ k: 'id', label: 'Member', fmt: (r) => `<span class="mono">${r.id}</span>` }, { k: 'name', label: 'Name' }, { k: 'lob', label: 'LOB' }, { k: 'region', label: 'Region' }, { k: 'age', label: 'Age' }, { k: 'plan', label: 'Plan' }, { k: 'status', label: 'Status' }, { k: 'months', label: 'Months', num: true }, { k: 'prem', label: 'Adj. premium', num: true, fmt: (r) => U.usd(r.prem) }, { k: 'nc', label: 'Claims', num: true }, { k: 'inc', label: 'Incurred', num: true, fmt: (r) => U.usd(r.inc) }, { k: 'mlr', label: 'Member MLR', num: true, fmt: (r) => (r.mlr == null ? '–' : `<b style="color:${U.mlrColor(r.mlr)}">${U.pct(r.mlr, 0)}</b>`) }], memCache.rows, { id: 'a-mem', pageSize: 12, sort: 'inc', dir: -1, go: (r) => patch({ d: 'mem:' + r.idx }), search: ['id', 'name', 'lob', 'region', 'plan', 'status'], csv: true });
      } else {
        if (claimCache.key !== key) {
          const rows = [], e = C.mEnd(f.m1);
          for (let m = f.m0; m <= f.m1; m++) for (const i of C.byRecMonth[m]) {
            const c = C.claims[i]; if (!inF(c, f) || (f.c != null && c.cat !== f.c)) continue;
            const mem = C.members[c.mem];
            rows.push({ idx: c.idx, id: c.id, member: mem.id, name: `${mem.first} ${mem.last}`, lob: C.LOBS[c.l].id, region: C.REGIONS[c.r].id, cat: C.CATS[c.cat].short, provider: C.providers[c.prov].name, svc: c.svc, status: C.statusAt(c, e), billed: c.billed, paid: C.paidTo(c, e), os: C.osTo(c, e), inc: C.incTo(c, e) });
          }
          claimCache = { key, rows };
        }
        drill = U.table([{ k: 'id', label: 'Claim (ICN)', fmt: (r) => `<span class="mono">${r.id}</span>` }, { k: 'name', label: 'Member' }, { k: 'lob', label: 'LOB' }, { k: 'region', label: 'Region' }, { k: 'cat', label: 'Category' }, { k: 'provider', label: 'Provider' }, { k: 'svc', label: 'Service date', fmt: (r) => C.fmtDay(r.svc), csv: (r) => C.isoDay(r.svc) }, { k: 'status', label: 'Status' }, { k: 'billed', label: 'Billed', num: true, fmt: (r) => U.usd(r.billed) }, { k: 'paid', label: 'Paid', num: true, fmt: (r) => U.usd(r.paid) }, { k: 'os', label: 'Reserve', num: true, fmt: (r) => U.usd(r.os) }, { k: 'inc', label: 'Incurred', num: true, fmt: (r) => U.usd(r.inc) }], claimCache.rows, { id: 'a-clm', pageSize: 12, sort: 'inc', dir: -1, go: (r) => patch({ d: 'clm:' + r.idx }), search: ['id', 'name', 'member', 'lob', 'region', 'cat', 'provider', 'status'], csv: true });
      }
      const dtabs = `<div class="tabs" style="margin-top:4px">${[['claims', 'Claims'], ['members', 'Members']].map(([k, l]) => `<a href="${patch({ t: k })}" class="${tab === k ? 'on' : ''}">${l}</a>`).join('')}</div>`;
      const tiles = [
        V.kpi({ label: 'Premium revenue', value: U.money(cur.prem), delta: dl('prem'), sub: `${U.num(cur.mm)} member months` }),
        V.kpi({ label: 'Paid claims', value: U.money(cur.paid), delta: dl('paid', true), sub: `${U.pct(cur.paid / cur.incd, 1)} of incurred` }),
        V.kpi({ label: 'Incurred claims', value: U.money(cur.incd), delta: dl('incd', true), sub: `paid + ${U.money(cur.pend)} outstanding` }),
        V.kpi({ label: 'Medical loss ratio', value: U.pct(cur.mlr), color: U.mlrColor(cur.mlr), delta: dl('mlr', true, { pts: true }) }),
        V.kpi({ label: 'Incurred PMPM', value: U.pmpm(cur.pmpm), sub: `premium PMPM ${U.pmpm(cur.premPmpm)}`, delta: dl('pmpm', true) }),
        V.kpi({ label: 'Utilization', value: cur.util == null ? '–' : Math.round(cur.util).toLocaleString('en-US'), sub: 'claims / 1,000 members / yr', delta: dl('util', true) }),
        V.kpi({ label: 'Cost per claim', value: U.money(cur.sev), sub: 'avg incurred / claim', delta: dl('sev', true) }),
      ].join('');
      const fsTable = (() => { const a = C.agg({ ...f, c: null }, 'c'); const rows = [...a.entries()].map(([i, v]) => ({ n: C.CATS[i].name, id: C.CATS[i].id, ...v })); return `<div class="tw"><table><thead><tr><th>Service category</th><th class="num">Util /1,000</th><th class="num">Cost / claim</th><th class="num">PMPM</th><th class="num">Share of cost</th></tr></thead><tbody>${rows.map((r) => `<tr data-go="${patch({ cat: r.id })}"><td>${esc(r.n)}</td><td class="num">${r.util == null ? '–' : Math.round(r.util).toLocaleString('en-US')}</td><td class="num">${U.money(r.sev)}</td><td class="num">${U.pmpm(r.pmpm)}</td><td class="num"><b>${U.pct(cur.incd ? r.incd / cur.incd : 0, 0)}</b></td></tr>`).join('')}</tbody></table></div>`; })();
      return `${V.page('Portfolio analytics', 'Medical-cost view: premium, claims, MLR, utilization and cost per claim. Click bars, cells and rows to drill from portfolio to line, region, age band, category, member and claim.', `<span class="muted">Metric</span>${mSel}`)}${bar}
        <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:12px">${tiles}</div>
        <div class="grid g2" style="margin-top:16px">
          ${V.card('Premium revenue vs incurred claims', 'Monthly', U.line(ser.map((x) => C.mShort(x.m)), [{ name: 'Premium revenue', color: 'var(--s1)', pts: ser.map((x) => x.prem) }, { name: 'Incurred claims', color: 'var(--s2)', pts: ser.map((x) => x.incd) }], { h: 220, min: 0, go: (i) => App.hash('reporting', C.mKey(ser[i].m)) }))}
          ${V.card('MLR trend', 'Monthly, reported basis · click a month for its close pack', U.line(ser.map((x) => C.mShort(x.m)), [{ name: 'MLR', color: 'var(--s1)', pts: ser.map((x) => x.mlr), fmt: U.pct }], { h: 220, min: 0.5, yFmt: (v) => U.pct(v, 0), band: { from: 0.82, to: 0.88, label: 'Target 82–88%' }, go: (i) => App.hash('reporting', C.mKey(ser[i].m)) }))}
        </div>
        <div class="grid g2" style="margin-top:16px">${breakdown('lob')}${breakdown('region')}${breakdown('age')}${breakdown('cat')}</div>
        <div class="grid g2" style="margin-top:16px">${V.card(`MLR heatmap — line of business × ${hDim === 'region' ? 'region' : 'age band'}`, 'Click a cell to filter both', heat)}
          ${V.card('Utilization vs cost per claim', 'Mix drives MLR: pharmacy is frequent and small, inpatient rare and large', fsTable)}</div>
        <div class="card" style="margin-top:16px"><h3>Drill-through detail</h3><div class="sub">Records behind the numbers above (current filters). Claims are those received in the period.</div>${dtabs}${drill}</div>`;
    },
  };

  // ---------- drawers ----------
  App.drawers.mem = (id, ctx) => {
    const m = C.members[+id]; if (!m) return '<p>Not found</p>';
    const L = C.LOBS[m.l], cls = m.claims.map((i) => C.claims[i]), last = Math.min(m.em ?? AM, AM), e = C.ASOF_DAY;
    let prem = 0, tax = 0; for (let k = m.sm; k <= last; k++) { const p = C.memPrem(m, k); prem += p; tax += p * L.tax; }
    const inc = cls.reduce((a, c) => a + C.incTo(c, e), 0), paid = cls.reduce((a, c) => a + C.paidTo(c, e), 0);
    const k0 = Math.max(m.sm, last - 11), items = [];
    for (let k = k0; k <= last; k++) { let v = 0; for (const c of cls) v += C.claimIncMovement(c, k); items.push({ label: C.mShort(k), value: Math.max(0, v), color: 'var(--s2)', tip: `${C.mLabel(k)}: ${U.usd(v)} incurred · premium ${U.usd(C.memPrem(m, k))}` }); }
    const mlr = prem - tax > 0 ? inc / (prem - tax) : null, rg = C.REGIONS[m.r], ac = C.ACCOUNTS[m.acct];
    const top = [...cls].sort((a, b) => C.incTo(b, e) - C.incTo(a, e)).slice(0, 12);
    return `<h2>${esc(m.first)} ${esc(m.last)}</h2><div class="row" style="margin-top:6px"><span class="mono">${m.id}</span> ${U.badge(m.em != null ? 'warn' : 'ok', m.em != null ? 'Coverage ended' : 'Active')} <span class="muted">${esc(L.name)} · ${esc(m.plan)}</span></div>
      <dl class="kv"><dt>Line of business</dt><dd><a href="${App.hash('analytics', '', { lob: L.id })}">${esc(L.name)}</a></dd><dt>Region</dt><dd><a href="${App.hash('analytics', '', { region: rg.id })}">${rg.name}</a> (${rg.st})</dd><dt>Age band / DOB</dt><dd>${C.AGES[m.a].name} · born ${C.fmtDay(m.dob)} · ${m.sex}</dd><dt>Group / account</dt><dd>${esc(ac.name)} <span class="mono muted">${ac.id}</span></dd><dt>Coverage</dt><dd>${C.fmtDay(C.MONTHS[m.sm].start)} → ${m.em != null ? C.fmtDay(C.mEnd(m.em)) : 'in force'}${m.since < C.MONTHS[m.sm].start ? ` · with Harborview since ${C.fmtDay(m.since)}` : ''}</dd><dt>Risk score</dt><dd>${m.risk.toFixed(2)}</dd><dt>Premium to date</dt><dd>${U.usd(prem)} (adjusted ${U.usd(prem - tax)})</dd><dt>Paid / incurred</dt><dd>${U.usd(paid)} / ${U.usd(inc)}</dd><dt>Member MLR</dt><dd>${mlr == null ? '–' : `<b style="color:${U.mlrColor(mlr)}">${U.pct(mlr, 0)}</b>`}</dd></dl>
      <h3>Incurred claims by month (last 12 covered)</h3>${U.cols(items, { h: 140, yFmt: U.money })}
      <h3 style="margin-top:16px">Claims (${cls.length}${cls.length > 12 ? ', top 12 by cost' : ''})</h3>${cls.length ? `<table><thead><tr><th>Claim</th><th>Service</th><th>Category</th><th class="num">Incurred</th></tr></thead><tbody>${top.map((c) => `<tr data-go="${App.withQ(ctx, { d: 'clm:' + c.idx })}"><td class="mono">${c.id}</td><td>${C.fmtDay(c.svc)}</td><td>${C.CATS[c.cat].short}</td><td class="num">${U.usd(C.incTo(c, e))}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No claims received.</p>'}
      <p class="muted" style="font-size:12.5px;margin-top:12px">Synthetic member. In production this view is limited to roles with minimum-necessary PHI access (CTL-10).</p>
      <p style="margin-top:8px"><a href="#/lineage/graph?n=dim_mem&mode=both">Trace dim_member lineage →</a></p>`;
  };
  App.drawers.clm = (id, ctx) => {
    const c = C.claims[+id]; if (!c) return '<p>Not found</p>';
    const m = C.members[c.mem], pv = C.providers[c.prov], e = C.ASOF_DAY, paid = C.paidTo(c, e), os = C.osTo(c, e), inc = C.incTo(c, e), dx = C.dxFor(c);
    const rm = C.monthOfDay(c.rec), labels = [], paidS = [], incS = [];
    for (let k = rm; k <= Math.min(AM, rm + 6); k++) { labels.push(C.mShort(k)); paidS.push(C.paidTo(c, C.mEnd(k))); incS.push(C.incTo(c, C.mEnd(k))); }
    const ev = [{ d: c.svc, t: 'Date of service', x: `${esc(C.CATS[c.cat].name)} · ${esc(dx[0])} ${esc(dx[1])}` }, { d: c.rec, t: 'Claim received', x: `Billed ${U.usd(c.billed)} · ${c.rec - c.svc} days after service${c.rec - c.svc > 90 ? ' (late filing)' : ''}` }];
    if (c.adj != null) ev.push({ d: c.adj, t: c.den >= 0 ? 'Denied' : 'Adjudicated', x: c.den >= 0 ? `${C.DENIALS[c.den][0]} · ${C.DENIALS[c.den][1]}` : `${c.auto ? 'Auto-adjudicated' : 'Manual review'} · allowed ${U.usd(c.allowed)} · plan pays ${U.usd(c.base)} · member owes ${U.usd(c.cs)}` });
    else ev.push({ d: c.rec, t: 'Pended', x: `Awaiting adjudication · reserve ${U.usd(c.R0)} · prompt-pay due ${C.fmtDay(c.rec + 30)}` });
    if (c.payD != null) ev.push({ d: c.payD, t: c.payD <= e ? 'Payment issued' : 'Payment scheduled', x: `EFT ${U.usd(c.base)}` });
    if (c.adjs) c.adjs.forEach((a) => ev.push({ d: a.d, t: a.a < 0 ? 'Recoupment' : 'Supplemental payment', x: `${U.usd(a.a)} · paid to date ${U.usd(paid)}` }));
    ev.sort((a, b) => a.d - b.d);
    const tat = c.adj != null ? c.adj - c.rec : e - c.rec, st = C.statusAt(c, e);
    return `<h2>${c.id}</h2><div class="row" style="margin-top:6px">${U.badge(st === 'Paid' || st === 'Paid - adjusted' ? 'ok' : st === 'Denied' ? 'fail' : 'warn', st)} <span class="muted">${esc(C.LOBS[c.l].name)} · ${esc(C.CATS[c.cat].name)}</span></div>
      <dl class="kv"><dt>Member</dt><dd><a href="${App.withQ(ctx, { d: 'mem:' + m.idx })}">${m.id}</a> · ${esc(m.first)} ${esc(m.last)}</dd><dt>Provider</dt><dd>${esc(pv.name)} <span class="muted">· ${esc(pv.type)} · NPI ${pv.npi} · ${pv.net}</span></dd><dt>Diagnosis</dt><dd>${esc(dx[0])} — ${esc(dx[1])}</dd><dt>Region</dt><dd>${C.REGIONS[c.r].name}</dd><dt>Billed / allowed</dt><dd>${U.usd(c.billed)} / ${c.den >= 0 ? '–' : U.usd(c.allowed)}</dd><dt>Plan paid / reserve</dt><dd>${U.usd(paid)} / ${U.usd(os)}</dd><dt>Incurred</dt><dd><b>${U.usd(inc)}</b></dd><dt>Turnaround</dt><dd>${tat} days ${c.adj != null ? '' : '(so far)'} · ${tat <= 30 ? 'within' : '<b style="color:var(--crit-ink)">outside</b>'} the 30-day prompt-pay standard</dd><dt>In close pack</dt><dd>${rm >= C.WINDOW_START ? `<a href="${App.hash('reporting', C.mKey(rm), { tab: 'claims' })}">first received in RPT-${C.mKey(rm)}</a>` : `received ${C.mLabel(rm)} (before report window)`}</dd></dl>
      ${labels.length > 1 ? `<h3>Paid vs incurred development</h3>${U.line(labels, [{ name: 'Incurred', color: 'var(--s1)', pts: incS }, { name: 'Paid', color: 'var(--s3)', pts: paidS }], { h: 170, min: 0, yFmt: U.money })}` : ''}
      <h3 style="margin-top:14px">Timeline</h3><div class="steps">${ev.map((x, i) => `<div class="st"><div class="n">${i + 1}</div><div><b>${x.t}</b> <span class="muted">${C.fmtDay(x.d)}</span><div class="muted" style="font-size:12.5px">${x.x}</div></div></div>`).join('')}</div>`;
  };

  // ======================= GOVERNANCE =======================
  const gTabs = (cur) => `<div class="tabs">${[['controls', 'Controls'], ['register', 'Report register'], ['runlog', 'Run audit log'], ['definitions', 'Business definitions'], ['dictionary', 'Data dictionary']].map(([k, t]) => `<a href="#/governance/${k}" class="${cur === k ? 'on' : ''}">${t}</a>`).join('')}</div>`;
  const TRACE = { 'Premium revenue': 'prem', 'Member months (MM)': 'mm', 'Paid claims': 'paid', 'Incurred claims (reported)': 'incd', 'Medical loss ratio (reported)': 'mlr', 'Completion factor': 'cf' };
  App.views.governance = {
    crumbs(ctx) { return [['Audit & governance', '#/governance/controls'], [{ controls: 'Controls', register: 'Report register', runlog: 'Run audit log', definitions: 'Business definitions', dictionary: 'Data dictionary' }[ctx.sub || 'controls']]]; },
    render(ctx) {
      const t = ctx.sub || 'controls'; let body = '';
      if (t === 'controls') {
        body = `<div class="grid g4" style="margin-bottom:16px">${V.kpi({ label: 'Controls passing', value: `${O.controls.filter((c) => c.status === 'pass').length} / ${O.controls.length}` })}${V.kpi({ label: 'With exceptions', value: O.controls.filter((c) => c.status !== 'pass').length, sub: 'CTL-04 eligibility holds' })}${V.kpi({ label: 'Rule changes (90d)', value: '3', sub: 'all via PR + ticket' })}${V.kpi({ label: 'Packs with 4-eyes sign-off', value: '33 / 33', sub: 'Jan 2024 → Sep 2026' })}</div>` +
          V.card('Control register', 'Evidence for each control — links go to the underlying rule or report.', U.table([{ k: 'id', label: 'ID', fmt: (c) => `<span class="mono">${c.id}</span>` }, { k: 'name', label: 'Control', fmt: (c) => `<b>${esc(c.name)}</b>` }, { k: 'freq', label: 'Frequency' }, { k: 'owner', label: 'Owner' }, { k: 'last', label: 'Last executed', fmt: (c) => C.fmtDay(c.last), sort: (c) => c.last }, { k: 'status', label: 'Result', fmt: (c) => U.badge(c.status) }, { k: 'evidence', label: 'Evidence' }, { k: 'rule', label: 'Rule', fmt: (c) => (c.rule ? `<a href="#/quality/rules?d=rule:${c.rule}">${c.rule}</a>` : '–'), nocsv: false }], O.controls, { id: 'ctl', pageSize: 16, sort: 'id', dir: 1, csv: true }));
      } else if (t === 'register') {
        const rows = []; O.rpt.forEach((b) => b.versions.forEach((v) => rows.push({ id: b.id, k: b.k, month: C.mLabel(b.k), v: v.v, status: v.status, day: v.day, rows: v.rows, hash: v.hash, note: v.note })));
        body = V.card('Report pack register', 'Every generated version of the monthly close pack (roster, claims register, inventory, triangles, MLR), with row count and SHA-256 for tamper evidence. Click to open the month.', U.table([{ k: 'id', label: 'Report', fmt: (r) => `<span class="mono">${r.id}</span>` }, { k: 'v', label: 'Ver.', fmt: (r) => 'v' + r.v }, { k: 'status', label: 'Status', fmt: (r) => U.badge(r.status === 'Superseded' ? 'skipped' : 'ok', r.status) }, { k: 'day', label: 'Generated', fmt: (r) => C.fmtDay(r.day) }, { k: 'rows', label: 'Rows', num: true, fmt: (r) => U.num(r.rows) }, { k: 'hash', label: 'SHA-256', fmt: (r) => `<span class="mono">${r.hash.slice(0, 16)}…</span>` }, { k: 'note', label: 'Reason' }], rows, { id: 'reg', pageSize: 14, sort: 'day', dir: -1, go: (r) => App.hash('reporting', C.mKey(r.k), { tab: 'versions' }), search: ['id', 'status', 'note', 'month'], csv: true }));
      } else if (t === 'runlog') {
        body = V.card('Run audit log', 'Immutable record of every pipeline execution. Click for stage detail and log.', U.table([{ k: 'id', label: 'Run', fmt: (r) => `<span class="mono">${r.id}</span>` }, { k: 'day', label: 'Date', fmt: (r) => C.fmtDay(r.day) + ' ' + O.hms(r.start).slice(0, 5) }, { k: 'trigger', label: 'Trigger' }, { k: 'actor', label: 'Executed by', sort: (r) => r.trigger, fmt: (r) => (r.trigger.startsWith('Manual') ? 'k.delele (console)' : r.trigger.startsWith('Retry') ? 'svc-airflow (CHG-3108)' : 'svc-claims360h-etl') }, { k: 'status', label: 'Status', fmt: (r) => U.badge(r.status) }, { k: 'rowsTotal', label: 'Rows', num: true, fmt: (r) => U.num(r.rowsTotal) }, { k: 'rejected', label: 'Rejected', num: true }, { k: 'dur', label: 'Duration', num: true, fmt: (r) => U.dur(r.dur) }], O.runs, { id: 'audit', pageSize: 14, sort: 'day', dir: -1, go: (r) => `#/pipeline/run/${r.id}`, search: ['id', 'trigger', 'status'], csv: true }));
      } else if (t === 'definitions') {
        body = `<div class="grid g2">${O.defs.map((d) => `<div class="card"><h3>${esc(d.term)}</h3><p style="margin:6px 0">${esc(d.def)}</p><div class="mono muted">${esc(d.formula)}</div><div class="muted" style="margin-top:6px;font-size:12px">Source field: <span class="mono">${esc(d.field)}</span> ${TRACE[d.term] ? `· <a href="#/lineage/metric/${TRACE[d.term]}">trace lineage →</a>` : ''}</div></div>`).join('')}</div>`;
      } else {
        body = V.card('Data dictionary', 'Fields in the curated model with owner, source and validation rule.', U.table([{ k: 'table', label: 'Table', fmt: (r) => `<span class="mono">${r.table}</span>` }, { k: 'col', label: 'Column', fmt: (r) => `<b class="mono">${esc(r.col)}</b>` }, { k: 'type', label: 'Type', fmt: (r) => `<span class="mono">${r.type}</span>` }, { k: 'desc', label: 'Description' }, { k: 'source', label: 'Source' }, { k: 'owner', label: 'Owner' }, { k: 'rule', label: 'Validation' }], O.dict, { id: 'dict', pageSize: 20, sort: 'table', dir: 1, search: ['table', 'col', 'desc', 'source', 'owner'], csv: true }));
      }
      return `${V.page('Audit, governance & controls', 'Run logs, reconciliations, report versions, controls and the business definitions behind every number.')}${gTabs(t)}${body}`;
    },
  };
})();
