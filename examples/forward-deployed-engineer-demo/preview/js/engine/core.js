/* Preview engine core: seeded random numbers, months, formatting, filtering and metric evaluation.
 * Runs in the browser and in Node (the export script loads it), so it must not touch the DOM.
 * Do not edit per kit. Kit-specific content lives in js/kit/. */
(function () {
  const E = (globalThis.ENGINE = globalThis.ENGINE || {});

  // ---------- seeded random numbers (mulberry32): same seed, same data, every time ----------
  E.rng = function (seed) {
    let a = seed >>> 0;
    const r = function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
    r.pick = (arr) => arr[Math.floor(r() * arr.length)];
    r.chance = (p) => r() < p;
    r.normal = () => { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    /** pairs: [[value, weight], ...] */
    r.weighted = (pairs) => { const tot = pairs.reduce((s, p) => s + p[1], 0); let x = r() * tot; for (const [v, w] of pairs) { if ((x -= w) <= 0) return v; } return pairs[pairs.length - 1][0]; };
    return r;
  };

  // ---------- months and days (strings, no time zones) ----------
  E.addMonths = (ym, k) => { const [y, m] = ym.split('-').map(Number); const t = y * 12 + (m - 1) + k; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`; };
  E.months = (start, n) => Array.from({ length: n }, (_, i) => E.addMonths(start, i));
  E.monthsBetween = (a, b) => { const [y1, m1] = a.split('-').map(Number), [y2, m2] = b.split('-').map(Number); return (y2 - y1) * 12 + (m2 - m1); };
  E.daysIn = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
  E.day = (ym, d) => `${ym}-${String(d).padStart(2, '0')}`;
  E.addDays = (iso, k) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); };
  const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  E.monthLabel = (ym) => { const [y, m] = ym.split('-'); return `${MN[Number(m) - 1]} ${y.slice(2)}`; };
  E.monthLong = (ym) => { const [y, m] = ym.split('-'); return `${MN[Number(m) - 1]} ${y}`; };
  E.dayLabel = (iso) => { const [y, m, d] = iso.split('-'); return `${Number(d)} ${MN[Number(m) - 1]} ${y}`; };

  // ---------- formatting ----------
  const F = (E.fmt = {});
  F.money = (n, d) => { if (n == null || isNaN(n)) return '–'; const a = Math.abs(n), s = n < 0 ? '-' : ''; if (a >= 1e9) return `${s}$${(a / 1e9).toFixed(2)}B`; if (a >= 1e6) return `${s}$${(a / 1e6).toFixed(d ?? 2)}M`; if (a >= 1e4) return `${s}$${(a / 1e3).toFixed(0)}K`; if (a >= 1e3) return `${s}$${(a / 1e3).toFixed(1)}K`; return `${s}$${Math.round(a)}`; };
  F.usd = (n) => (n == null || isNaN(n) ? '–' : (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US'));
  F.usd2 = (n) => (n == null || isNaN(n) ? '–' : (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  F.pct = (x, d = 1) => (x == null || isNaN(x) ? '–' : (x * 100).toFixed(d) + '%');
  F.num = (n) => (n == null || isNaN(n) ? '–' : Math.round(n).toLocaleString('en-US'));
  F.dec = (n, d = 2) => (n == null || isNaN(n) ? '–' : Number(n).toFixed(d));
  F.dur = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m` : s >= 60 ? `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s` : `${Math.round(s)}s`);
  E.format = (fmt, v) => (F[fmt] || F.num)(v);

  // ---------- data loading ----------
  /** Builds the kit's data once. KIT.build() is defined in js/kit/generator.js. */
  E.load = function () {
    const K = globalThis.KIT;
    if (!K || typeof K.build !== 'function') throw new Error('KIT.build() is missing: check js/kit/generator.js');
    if (!E.D) {
      E.D = K.build();
      E.D.tables = E.D.tables || {};
      E.D.ops = E.D.ops || {};
      const all = new Set();
      for (const rows of Object.values(E.D.tables)) for (const r of rows) if (r.month) all.add(r.month);
      E.allMonths = [...all].sort();
      E.lastMonth = K.meta.asOfMonth || E.allMonths[E.allMonths.length - 1];
    }
    return E.D;
  };

  // ---------- periods ----------
  /** period: 'L12' (last 12 months), 'P12' (the 12 before that), 'M' (latest month), 'MLY' (same month last year), 'ALL', or 'YYYY-MM' */
  E.periodMonths = function (period) {
    const last = E.lastMonth;
    if (period === 'M') return [last];
    if (period === 'MLY') return [E.addMonths(last, -12)];
    if (period === 'L12') return E.months(E.addMonths(last, -11), 12);
    if (period === 'P12') return E.months(E.addMonths(last, -23), 12);
    if (period === 'ALL') return E.allMonths.slice();
    if (/^\d{4}-\d{2}$/.test(period)) return [period];
    return E.months(E.addMonths(last, -11), 12);
  };
  E.periodLabel = function (period) {
    const ms = E.periodMonths(period);
    return ms.length === 1 ? E.monthLong(ms[0]) : `${E.monthLabel(ms[0])} to ${E.monthLabel(ms[ms.length - 1])}`;
  };

  // ---------- filtering ----------
  /** A filter is { months: [...], <column>: value, ... }. It applies to a table only if the table has that column.
   *  Metric functions receive V: { <table>: filteredRows, __all: unfiltered tables, __f: the filter }. */
  const memo = new Map();
  E.view = function (f) {
    const D = E.load();
    const key = JSON.stringify(f, Object.keys(f).sort());
    if (memo.has(key)) return memo.get(key);
    const V = { __all: D.tables, __f: f };
    const mset = f.months ? new Set(f.months) : null;
    const dimKeys = Object.keys(f).filter((k) => k !== 'months' && f[k] != null && f[k] !== '');
    for (const [name, rows] of Object.entries(D.tables)) {
      if (!rows.length) { V[name] = rows; continue; }
      const sample = rows[0];
      const useM = mset && 'month' in sample;
      const keys = dimKeys.filter((k) => k in sample);
      if (!useM && !keys.length) { V[name] = rows; continue; }
      V[name] = rows.filter((r) => (!useM || mset.has(r.month)) && keys.every((k) => String(r[k]) === String(f[k])));
    }
    if (memo.size > 400) memo.clear();
    memo.set(key, V);
    return V;
  };
  /** Does a row match the filter's dimension columns (ignoring months)? For metrics that need their own date basis. */
  E.matchDims = (r, f) => Object.keys(f).every((k) => k === 'months' || f[k] == null || f[k] === '' || !(k in r) || String(r[k]) === String(f[k]));
  E.clearCache = () => memo.clear();

  // ---------- metrics ----------
  E.metric = function (id, f) {
    const m = globalThis.KIT.metrics[id];
    if (!m) throw new Error('Unknown metric: ' + id);
    const v = m.calc(E.view(f), f);
    return v;
  };
  E.metricFmt = (id, v) => E.format(globalThis.KIT.metrics[id].fmt, v);
  E.sum = (rows, f) => { let s = 0; for (const r of rows) s += typeof f === 'string' ? Number(r[f]) || 0 : f(r); return s; };
  E.count = (rows, pred) => { if (!pred) return rows.length; let n = 0; for (const r of rows) if (pred(r)) n++; return n; };
  E.distinct = (rows, k) => { const s = new Set(); for (const r of rows) if (r[k] != null && r[k] !== '') s.add(r[k]); return s.size; };
  E.div = (a, b) => (b ? a / b : null);

  /** Distinct values of a dimension column across all tables (for filter lists). */
  E.dimValues = function (col) {
    const KD = globalThis.KIT.dims[col];
    if (KD && KD.values) return KD.values;
    const s = new Set();
    for (const rows of Object.values(E.load().tables)) { if (rows.length && col in rows[0]) for (const r of rows) if (r[col] != null && r[col] !== '') s.add(r[col]); }
    return [...s].sort();
  };

  // ---------- answer key and checks (shared by the Verification page and tools/export-kit.js) ----------
  E.answerKey = function () {
    const K = globalThis.KIT;
    return (K.answerKey || []).map((a) => {
      const f = Object.assign({ months: E.periodMonths(a.period || 'L12') }, a.filter || {});
      const v = E.metric(a.metric, f);
      return { label: a.label || K.metrics[a.metric].label, metric: a.metric, period: E.periodLabel(a.period || 'L12'), filter: a.filter || null, value: v, shown: E.metricFmt(a.metric, v) };
    });
  };
  E.runChecks = function () {
    const K = globalThis.KIT, D = E.load();
    return (K.checks || []).map((c) => {
      let res;
      try { res = c.run(D, E); } catch (err) { res = { pass: false, detail: 'Check crashed: ' + err.message }; }
      return { id: c.id, name: c.name, why: c.why || '', pass: !!res.pass, detail: res.detail || '' };
    });
  };
  E.runRules = function () {
    const K = globalThis.KIT, D = E.load();
    if (E._rules) return E._rules;
    E._rules = (K.rules || []).map((rule) => {
      const rows = D.tables[rule.table] || [];
      const ctx = rule.setup ? rule.setup(D, E) : null;
      const bad = [];
      for (const r of rows) if (!rule.test(r, ctx)) bad.push(r);
      const status = bad.length === 0 ? 'pass' : rule.severity === 'error' ? 'fail' : rule.severity === 'info' ? 'info' : 'warn';
      return Object.assign({}, rule, { checked: rows.length, failed: bad.length, sample: bad.slice(0, 25), status });
    });
    return E._rules;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})();
