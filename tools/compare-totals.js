#!/usr/bin/env node
/* Compare the figures your reference build produced with the answer key.
 *
 *   node tools/compare-totals.js                       uses my-kit/expected-totals.json and my-kit/build/actuals.json
 *   node tools/compare-totals.js <expected.json> <actuals.json>
 *
 * actuals.json is written by you (or by your build's test script) after running the real build:
 *   { "source": "Snowflake marts via dbt, 2026-12-24", "figures": [ { "label": "Net sales", "period": "Oct 25 to Sep 26", "filter": null, "value": 7041234.56 }, ... ] }
 * Match is by label + period + filter. Money must match within $1 (or 0.01% for large totals); percentages within 0.05 points;
 * counts exactly. Anything else is a FAIL to investigate, not to round away. */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const expPath = path.resolve(ROOT, process.argv[2] || 'my-kit/expected-totals.json');
const actPath = path.resolve(ROOT, process.argv[3] || 'my-kit/build/actuals.json');
for (const p of [expPath, actPath]) if (!fs.existsSync(p)) { console.error(`Missing ${path.relative(ROOT, p)}. ${p === actPath ? 'Write your build\'s figures there first (format at the top of this script).' : 'Run node tools/export-kit.js first.'}`); process.exit(1); }

const exp = JSON.parse(fs.readFileSync(expPath, 'utf8'));
const act = JSON.parse(fs.readFileSync(actPath, 'utf8'));
const k = (f) => `${f.label}|${f.period}|${f.filter ? JSON.stringify(f.filter) : ''}`;
const actual = new Map((act.figures || []).map((f) => [k(f), f.value]));

console.log(`Answer key: ${path.relative(ROOT, expPath)}`);
console.log(`Your build: ${path.relative(ROOT, actPath)}${act.source ? '  (' + act.source + ')' : ''}\n`);
let fail = 0, missing = 0;
for (const f of exp.figures) {
  const a = actual.get(k(f));
  const name = `${f.label} · ${f.period}${f.filter ? ' · ' + Object.entries(f.filter).map(([x, y]) => x + '=' + y).join(',') : ''}`;
  if (a == null) { missing++; console.log(`MISS  ${name}  expected ${f.shown}`); continue; }
  const e = f.value, isPct = /%$/.test(f.shown), isCount = Number.isInteger(e) && !/\$/.test(f.shown);
  const tol = isPct ? 0.0005 : isCount ? 0 : Math.max(1, Math.abs(e) * 0.0001);
  const ok = Math.abs(a - e) <= tol;
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  expected ${e}  got ${a}${ok ? '' : '  difference ' + (a - e).toFixed(4)}`);
}
console.log(`\n${exp.figures.length - fail - missing} of ${exp.figures.length} figures match; ${fail} differ; ${missing} not reported.`);
if (fail || missing) console.log('A difference means your build and the generator disagree. Trace it: grain, filters, date basis, joins, duplicates.');
process.exit(fail || missing ? 1 : 0);
