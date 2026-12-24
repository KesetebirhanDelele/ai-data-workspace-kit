/* Exports the Claims360 Health model (console-health/js/data.js + ops.js) to CSV files for Power BI.
 * Run from the repo root:  node powerbi/export-csv.js
 * Writes powerbi/data/*.csv, then re-reads the files and checks them against the console's own figures.
 * All names and IDs are fictional (Harborview Health Plan is a made-up regional plan). */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'data');
require(path.join(ROOT, 'console-health/js/data.js'));
require(path.join(ROOT, 'console-health/js/ops.js'));
const C = globalThis.C360, O = C.ops, AM = C.ASOF_M, ASOF = C.ASOF_DAY;

fs.mkdirSync(OUT, { recursive: true });

// ---------- helpers ----------
const cell = (v) => {
  if (v == null) return '';
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const written = {};
function write(name, cols, rows) {
  const lines = [cols.join(',')];
  for (const r of rows) lines.push(r.map(cell).join(','));
  fs.writeFileSync(path.join(OUT, name + '.csv'), lines.join('\n') + '\n', 'utf8');
  written[name] = rows.length;
}
const iso = (d) => (d == null ? '' : C.isoDay(d));
const monthStart = (k) => C.isoDay(C.MONTHS[k].start);
const pad = (n) => String(n).padStart(2, '0');

// ---------- dimensions ----------
const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
{
  const rows = [];
  for (let d = -122; d <= ASOF; d++) {
    const t = C.dayToDate(d), y = t.getUTCFullYear(), m = t.getUTCMonth() + 1, dd = t.getUTCDate();
    rows.push([y * 10000 + m * 100 + dd, iso(d), y, m, MN[m - 1], `${y}-${pad(m)}`, `${y}-${pad(m)}-01`, dd === 1 ? 1 : 0]);
  }
  write('dim_date', ['date_key', 'date', 'year', 'month_num', 'month_name', 'year_month', 'month_start', 'is_month_start'], rows);
}
write('dim_lob', ['lob_key', 'lob_name', 'tax_fee_rate', 'mlr_floor'], C.LOBS.map((l) => [l.id, l.name, l.tax, l.min]));
write('dim_region', ['region_key', 'region_name', 'state'], C.REGIONS.map((r) => [r.id, r.name, r.st]));
write('dim_age', ['age_key', 'age_band', 'sort_order'], C.AGES.map((a, i) => [a.id, a.name, i + 1]));
write('dim_category', ['category_key', 'category_name', 'category_short', 'sort_order'], C.CATS.map((c, i) => [c.id, c.name, c.short, i + 1]));
write('dim_denial', ['denial_code', 'denial_reason'], C.DENIALS.map((d) => [d[0], d[1]]));
write('dim_account', ['account_key', 'account_name', 'lob_key', 'region_key', 'account_type'], C.ACCOUNTS.map((a) => [a.id, a.name, C.LOBS[a.l].id, C.REGIONS[a.r].id, a.size]));
write('dim_provider', ['provider_key', 'provider_name', 'provider_type', 'region_key', 'network_status', 'npi'],
  C.providers.map((p) => [p.id, p.name, p.type, p.r >= 0 ? C.REGIONS[p.r].id : '', p.net, p.npi]));
write('dim_member', ['member_key', 'first_name', 'last_name', 'sex', 'age_years', 'age_key', 'lob_key', 'region_key', 'account_key', 'plan', 'coverage_start', 'coverage_end', 'status'],
  C.members.map((m) => [m.id, m.first, m.last, m.sex, m.ageY, C.AGES[m.a].id, C.LOBS[m.l].id, C.REGIONS[m.r].id, C.ACCOUNTS[m.acct].id, m.plan,
    monthStart(m.sm), m.em == null ? '' : iso(C.mEnd(m.em)), m.em == null ? 'Active' : 'Termed']));

// ---------- facts ----------
// premium and membership at month x line x region x age band (cube rows with category 7)
const prem = C.cube.filter((c) => c.c === 7 && c.mm > 0).sort((a, b) => a.m - b.m || a.l - b.l || a.r - b.r || a.a - b.a);
write('fact_premium_monthly', ['month_start', 'lob_key', 'region_key', 'age_key', 'member_months', 'premium', 'taxes_fees', 'adjusted_premium'],
  prem.map((c) => [monthStart(c.m), C.LOBS[c.l].id, C.REGIONS[c.r].id, C.AGES[c.a].id, c.mm, c.prem, c.tax, c.prem - c.tax]));

// one row per claim, valued at the as-of date (30 Sep 2026): incurred = paid + outstanding
write('fact_claim', ['claim_id', 'member_key', 'lob_key', 'region_key', 'age_key', 'category_key', 'provider_key', 'account_key', 'service_date', 'received_date', 'adjudicated_date',
  'first_payment_date', 'billed_amount', 'allowed_amount', 'member_share', 'settled_plan_amount', 'initial_reserve', 'denial_code', 'auto_adjudicated', 'claim_status',
  'paid_to_date', 'outstanding_to_date', 'incurred_to_date'],
C.claims.map((c) => {
  const mem = C.members[c.mem], paid = C.paidTo(c, ASOF), inc = C.incTo(c, ASOF), os = C.osTo(c, ASOF);
  return [c.id, mem.id, C.LOBS[c.l].id, C.REGIONS[c.r].id, C.AGES[c.a].id, C.CATS[c.cat].id, C.providers[c.prov].id, C.ACCOUNTS[mem.acct].id, iso(c.svc), iso(c.rec),
    iso(c.adj), iso(c.payD), c.billed, c.allowed, c.cs, c.base, c.R0, c.den >= 0 ? C.DENIALS[c.den][0] : '', c.auto ? 1 : 0, C.statusAt(c, ASOF), paid, os, inc];
}));

// payments and adjustments issued up to the as-of date (cash basis; feeds paid in month and the lag triangle)
{
  const rows = []; let n = 0;
  for (const c of C.claims) {
    if (c.payD != null && c.payD <= ASOF) rows.push([`PAY${String(++n).padStart(7, '0')}`, c.id, iso(c.payD), iso(c.svc), iso(c.rec), c.base, 'Payment']);
    if (c.adjs) for (const x of c.adjs) if (x.d <= ASOF) rows.push([`PAY${String(++n).padStart(7, '0')}`, c.id, iso(x.d), iso(c.svc), iso(c.rec), x.a, x.a < 0 ? 'Recoupment' : 'Supplemental payment']);
  }
  write('fact_payment', ['payment_id', 'claim_id', 'payment_date', 'service_date', 'received_date', 'amount', 'payment_type'], rows);
}

// ---------- operations tables ----------
write('ops_rules', ['rule_id', 'rule_name', 'entity', 'dimension', 'severity', 'action', 'records_checked', 'records_failed', 'pass_rate', 'threshold', 'status'],
  O.rules.map((r) => [r.id, r.name, r.entity, r.dim, r.sev, r.action, r.checked, r.failed, r.rate, r.thr, r.status]));
write('ops_reconciliation', ['month_start', 'warehouse_premium', 'gl_premium', 'premium_variance', 'variance_pct', 'tolerance_pct', 'warehouse_paid', 'system_paid', 'paid_variance', 'status', 'note'],
  O.recon.map((r) => [monthStart(r.k), r.wh, r.gl, r.diff, r.pct, r.tol, r.paidWh, r.paidSys, r.paidDiff, r.status, r.note]));
write('ops_runs', ['run_id', 'run_date', 'status', 'trigger', 'attempt', 'duration_sec', 'rows_total', 'rows_rejected', 'dq_score', 'note'],
  O.runs.map((r) => [r.id, iso(r.day), r.status, r.trigger, r.attempt, r.dur, r.rowsTotal, r.rejected, r.score, r.note]));
write('ops_run_stages', ['run_id', 'stage_id', 'stage_name', 'stage_group', 'status', 'duration_sec', 'rows_in', 'rows_out', 'rows_rejected', 'message'],
  O.runs.flatMap((r) => r.stages.map((s) => [r.id, s.id, s.name, s.group, s.status, s.dur, s.rowsIn, s.rowsOut, s.rejected, s.msg])));
write('ops_controls', ['control_id', 'control_name', 'frequency', 'status', 'owner', 'evidence', 'rule_id', 'last_executed'],
  O.controls.map((c) => [c.id, c.name, c.freq, c.status, c.owner, c.evidence, c.rule, iso(c.last)]));
write('ops_report_versions', ['report_id', 'month_start', 'version', 'status', 'generated_date', 'rows', 'sha256', 'note'],
  O.rpt.flatMap((b) => b.versions.map((v) => [b.id, monthStart(b.k), v.v, v.status, iso(v.day), v.rows, v.hash, v.note])));
write('ops_dictionary', ['table_name', 'column_name', 'data_type', 'description', 'source', 'owner', 'rule'], O.dict.map((d) => [d.table, d.col, d.type, d.desc, d.source, d.owner, d.rule]));
write('ops_definitions', ['term', 'definition', 'formula', 'source_field'], O.defs.map((d) => [d.term, d.def, d.formula, d.field]));
write('ops_lineage_nodes', ['node_id', 'label', 'layer', 'kind', 'owner', 'rows', 'status', 'description'], O.lineage.nodes.map((n) => [n.id, n.label, n.layer, n.kind, n.owner, n.rows, n.status, n.desc]));
write('ops_lineage_edges', ['source_node', 'target_node'], O.lineage.edges.map((e) => [e[0], e[1]]));

// ---------- verify: re-read the files and compare with the console ----------
function readCsv(name) {
  const text = fs.readFileSync(path.join(OUT, name + '.csv'), 'utf8').replace(/\n$/, '');
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(f); f = ''; }
    else if (ch === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else f += ch;
  }
  row.push(f); rows.push(row);
  const head = rows.shift();
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const fail = [];
const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;
const check = (label, got, want, tol = 1) => { const ok = near(got, want, tol); if (!ok) fail.push(label); console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}: csv ${Math.round(got).toLocaleString('en-US')} | console ${Math.round(want).toLocaleString('en-US')}`); };

const from12 = monthStart(AM - 11), sep = monthStart(AM);
const y12 = C.agg({ m0: AM - 11, m1: AM }), s0 = C.agg({ m0: AM, m1: AM });
const claims = readCsv('fact_claim'), premium = readCsv('fact_premium_monthly'), pay = readCsv('fact_payment');

const cur = claims.filter((r) => r.received_date >= from12), curSep = claims.filter((r) => r.received_date >= sep);
const sum = (rows, k) => rows.reduce((a, r) => a + Number(r[k]), 0);
check('Last 12 months paid (claims received)', sum(cur, 'paid_to_date'), y12.paid);
check('Last 12 months incurred', sum(cur, 'incurred_to_date'), y12.incd);
check('Last 12 months outstanding', sum(cur, 'outstanding_to_date'), y12.pend);
check('Sep 2026 paid', sum(curSep, 'paid_to_date'), s0.paid);
check('Sep 2026 incurred', sum(curSep, 'incurred_to_date'), s0.incd);
const p12 = premium.filter((r) => r.month_start >= from12);
check('Last 12 months premium', sum(p12, 'premium'), y12.prem);
check('Last 12 months member months', sum(p12, 'member_months'), y12.mm);
check('Last 12 months adjusted premium', sum(p12, 'adjusted_premium'), y12.nprem);
check('Last 12 months MLR x1000', (sum(cur, 'incurred_to_date') / sum(p12, 'adjusted_premium')) * 1000, y12.mlr * 1000, 0.5);
check('Sep 2026 cash paid (payments dated in month)', sum(pay.filter((r) => r.payment_date >= sep), 'amount'), s0.paidCal);
const tri = C.triangle(AM, 'paid', {}).rows.find((r) => r.short === C.mShort(AM));
check('Sep 2026 lag-0 paid (triangle)', sum(pay.filter((r) => r.service_date >= sep), 'amount'), tri.cells[0]);
check('Claim rows', claims.length, C.claims.length, 0);
check('Incurred = paid + outstanding on every claim (bad rows)', claims.filter((r) => Math.abs(Number(r.paid_to_date) + Number(r.outstanding_to_date) - Number(r.incurred_to_date)) > 0.02).length, 0, 0);

console.log('\nRows written:');
for (const [k, v] of Object.entries(written)) console.log(`  ${k}.csv  ${v.toLocaleString('en-US')}`);
if (fail.length) { console.error(`\n${fail.length} check(s) failed: ${fail.join('; ')}`); process.exit(1); }
console.log('\nAll checks passed.');
