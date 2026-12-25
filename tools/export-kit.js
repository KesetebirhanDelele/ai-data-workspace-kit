#!/usr/bin/env node
/* Export a kit's practice data, answer key and checks from the preview's own generator.
 *
 *   node tools/export-kit.js                    exports my-kit/preview (or the demo in preview-template/ if my-kit does not exist yet)
 *   node tools/export-kit.js preview-template   exports the demo
 *   node tools/export-kit.js my-kit/preview --no-csv   runs the checks only
 *
 * Writes, next to the preview folder:
 *   data/<table>.csv            one file per generated table (what the reference build loads)
 *   data/ops_*.csv              pipeline runs, data quality results, lineage
 *   data/<dir>/<file>.csv       incoming batch files, if the generator returns `feeds` (capability modules:
 *                               incremental loading, monitoring, schema drift). Written exactly as the generator
 *                               made them, planted problems included.
 *   expected-totals.json        the answer key: figures the reference build must reproduce
 * Then re-reads every CSV and checks it against the generator. Exit code 1 if any check fails.
 * The export never invents numbers: it only loads js/engine/core.js and the kit's own files. */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const noCsv = args.includes('--no-csv');
let target = args.find((a) => !a.startsWith('--'));
if (!target) target = fs.existsSync(path.join(ROOT, 'my-kit', 'preview')) ? 'my-kit/preview' : 'preview-template';
const PREVIEW = path.resolve(ROOT, target);
const OUTROOT = path.basename(PREVIEW) === 'preview' ? path.dirname(PREVIEW) : PREVIEW;
const DATA = path.join(OUTROOT, 'data');

for (const f of ['js/engine/core.js', 'js/kit/kit.js', 'js/kit/generator.js']) {
  if (!fs.existsSync(path.join(PREVIEW, f))) { console.error(`Missing ${path.join(target, f)}. Is "${target}" a preview folder?`); process.exit(1); }
}
require(path.join(PREVIEW, 'js/engine/core.js'));
require(path.join(PREVIEW, 'js/kit/kit.js'));
if (fs.existsSync(path.join(PREVIEW, 'js/kit/learn.js'))) require(path.join(PREVIEW, 'js/kit/learn.js'));
require(path.join(PREVIEW, 'js/kit/generator.js'));
const E = globalThis.ENGINE, K = globalThis.KIT;

const t0 = Date.now();
const D = E.load();
console.log(`${K.meta.company}: ${K.meta.role} kit (seed ${K.meta.seed}, data as of ${K.meta.asOf})`);
console.log(`Generated in ${((Date.now() - t0) / 1000).toFixed(1)} s from ${path.relative(ROOT, PREVIEW)}\n`);

// ---------- CSV helpers ----------
const cell = (v) => {
  if (v == null) return '';
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
function writeCsv(name, rows, cols) {
  if (!rows.length) return 0;
  cols = cols || Object.keys(rows[0]);
  const lines = [cols.join(',')];
  for (const r of rows) lines.push(cols.map((c) => cell(r[c])).join(','));
  fs.writeFileSync(path.join(DATA, name + '.csv'), lines.join('\n') + '\n', 'utf8');
  return rows.length;
}
function readCsv(name) {
  const txt = fs.readFileSync(path.join(DATA, name + '.csv'), 'utf8').replace(/\n$/, '');
  const out = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (q) { if (ch === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur); out.push(row); row = []; cur = ''; } else if (ch !== '\r') cur += ch;
  }
  row.push(cur); out.push(row);
  const [head, ...body] = out;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

let failures = 0;
const report = (ok, label, detail) => { if (!ok) failures++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  (' + detail + ')' : ''}`); };

// ---------- write ----------
if (!noCsv) {
  fs.mkdirSync(DATA, { recursive: true });
  console.log(`Writing ${path.relative(ROOT, DATA)}/`);
  for (const [name, rows] of Object.entries(D.tables)) console.log(`  ${(name + '.csv').padEnd(28)} ${E.fmt.num(writeCsv(name, rows)).padStart(9)} rows`);
  const O = D.ops || {};
  if (O.runs) {
    writeCsv('ops_runs', O.runs.map((r) => ({ run_id: r.id, start_utc: r.start, trigger: r.trigger, status: r.status, duration_sec: r.durationSec, rows_loaded: r.rows })));
    writeCsv('ops_run_stages', O.runs.flatMap((r) => r.stages.map((s, i) => ({ run_id: r.id, stage_order: i + 1, stage_id: s.id, status: s.status, duration_sec: s.sec ?? '', rows: s.rows ?? '', message: s.msg || '' }))));
  }
  writeCsv('ops_quality_results', E.runRules().map((r) => ({ rule_id: r.id, rule: r.name, table: r.table, kind: r.kind || '', severity: r.severity, owner: r.owner || '', rows_checked: r.checked, rows_failing: r.failed, status: r.status })));
  if (O.lineage) {
    writeCsv('ops_lineage_nodes', O.lineage.nodes.map((n) => ({ node_id: n.id, name: n.name, layer: n.layer, kind: n.kind || '', table: n.table || '' })));
    writeCsv('ops_lineage_edges', O.lineage.edges.map(([a, b]) => ({ source_node: a, target_node: b })));
  }
  console.log('  ops_*.csv                    pipeline runs, quality results, lineage');
  for (const fd of D.feeds || []) {
    fs.mkdirSync(path.join(DATA, fd.dir), { recursive: true });
    for (const f of fd.files) console.log(`  ${(fd.dir + '/' + f.name + '.csv').padEnd(28)} ${E.fmt.num(writeCsv(path.join(fd.dir, f.name), f.rows, f.columns)).padStart(9)} rows`);
  }
  console.log('');
}

// ---------- answer key ----------
const key = E.answerKey();
const expected = {
  kit: { company: K.meta.company, role: K.meta.role, seed: K.meta.seed, asOf: K.meta.asOf, generatedBy: 'tools/export-kit.js' },
  note: 'Figures the reference build must reproduce. Compare to "value"; "shown" is the rounded display.',
  rowCounts: Object.fromEntries(Object.entries(D.tables).map(([k, v]) => [k, v.length])),
  figures: key.map((a, i) => { const ms = E.periodMonths((K.answerKey[i] || {}).period || 'L12'); return { label: a.label, metric: a.metric, period: a.period, firstMonth: ms[0], lastMonth: ms[ms.length - 1], filter: a.filter, value: typeof a.value === 'number' ? Math.round(a.value * 10000) / 10000 : a.value, shown: a.shown }; }),
};
fs.writeFileSync(path.join(OUTROOT, 'expected-totals.json'), JSON.stringify(expected, null, 2) + '\n', 'utf8');
console.log(`Answer key written to ${path.relative(ROOT, path.join(OUTROOT, 'expected-totals.json'))}`);
for (const a of key) console.log(`  ${a.label.padEnd(36)} ${a.period.padEnd(22)} ${(a.filter ? Object.entries(a.filter).map(([x, y]) => x + '=' + y).join(',') : '').padEnd(18)} ${a.shown}`);
console.log('');

// ---------- checks ----------
console.log('Integrity checks (KIT.checks)');
for (const c of E.runChecks()) report(c.pass, `${c.id} ${c.name}`, c.detail);
console.log('\nData quality rules (KIT.rules): warnings are expected where the kit plants a teaching issue');
for (const r of E.runRules()) console.log(`${r.status === 'fail' ? 'FAIL' : r.status === 'warn' ? 'WARN' : r.status === 'info' ? 'INFO' : 'PASS'}  ${r.id} ${r.name}  (${E.fmt.num(r.failed)} of ${E.fmt.num(r.checked)} rows)`);
const ruleFails = E.runRules().filter((r) => r.status === 'fail').length;
failures += ruleFails;

// ---------- round trip: the CSV files say the same as the generator ----------
if (!noCsv) {
  console.log('\nRound trip: re-read the CSV files and compare with the generator');
  for (const [name, rows] of Object.entries(D.tables)) {
    const back = readCsv(name);
    report(back.length === rows.length, `${name}.csv row count`, `${E.fmt.num(back.length)} rows`);
    const numCols = rows.length ? Object.keys(rows[0]).filter((k) => typeof rows[0][k] === 'number' && !/_id$|^id$/.test(k)) : [];
    for (const col of numCols.slice(0, 4)) {
      const a = rows.reduce((s, r) => s + (Number(r[col]) || 0), 0), b = back.reduce((s, r) => s + (Number(r[col]) || 0), 0);
      report(Math.abs(a - b) <= Math.max(1, rows.length * 0.005), `${name}.csv sum of ${col}`, `generator ${a.toFixed(2)}, file ${b.toFixed(2)}`);
    }
  }
}

console.log(`\n${failures ? failures + ' check(s) FAILED. Fix the generator, not the files.' : 'All checks passed.'}`);
process.exit(failures ? 1 : 0);
