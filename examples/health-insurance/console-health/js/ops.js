/* Claims360 Health - platform-operations data: pipeline runs, data-quality, reconciliation,
 * governance, lineage. Seeded; row counts are tied to the real generated membership and claims. */
(function () {
  const C = globalThis.C360;
  const R = C.mulberry32(77);
  const rr = (a, b) => a + (b - a) * R();
  const ri = (a, b) => Math.floor(rr(a, b + 1));
  const O = (C.ops = {});
  const TODAY = C.MONTHS[45].start + 5; // 06 Oct 2026
  O.TODAY = TODAY;
  const pad = (n) => String(n).padStart(2, '0');
  const hms = (s) => `${pad(Math.floor(s / 3600) % 24)}:${pad(Math.floor(s / 60) % 60)}:${pad(Math.floor(s) % 60)}`;
  O.hms = hms;
  const hash = (str, n = 64) => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57, out = ''; for (let k = 0; out.length < n; k++) { for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i) + k; h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } out += ((h1 ^ h2) >>> 0).toString(16).padStart(8, '0'); } return out.slice(0, n); };
  O.hash = hash;

  // ---------------- Pipeline ----------------
  O.STAGES = [
    { id: 'ing_enr', name: 'Ingest · Enrollment', group: 'Ingestion', src: 'Enrollment & eligibility system · X12 834 via SFTP', base: 38 },
    { id: 'ing_prem', name: 'Ingest · Premium billing', group: 'Ingestion', src: 'Billing system · JDBC incremental', base: 47 },
    { id: 'ing_clm', name: 'Ingest · Medical claims', group: 'Ingestion', src: 'Claims platform · X12 837 / 835 via clearinghouse', base: 72 },
    { id: 'ing_rx', name: 'Ingest · Pharmacy', group: 'Ingestion', src: 'PBM · NCPDP daily claims file', base: 44 },
    { id: 'ing_ref', name: 'Ingest · Provider & reference', group: 'Ingestion', src: 'Provider directory, fee schedules, code sets, rate filings', base: 14 },
    { id: 'raw', name: 'Raw landing load', group: 'Landing', src: 'raw.* (append-only, immutable)', base: 36 },
    { id: 'dq', name: 'Data-quality gate', group: 'Quality', src: '24 rules · reject / quarantine', base: 52 },
    { id: 'stg', name: 'Staging', group: 'Transform', src: 'stg.* (typed, deduplicated)', base: 33 },
    { id: 'xfm', name: 'Transform · business rules', group: 'Transform', src: 'int.* member months, premium, claim movement, lag', base: 92 },
    { id: 'mdl', name: 'Model load · dims & facts', group: 'Model', src: 'dim.* / fact.* star schema', base: 61 },
    { id: 'rec', name: 'Reconciliation', group: 'Control', src: 'GL ↔ warehouse · payment register ↔ warehouse', base: 24 },
    { id: 'rpt', name: 'Reporting build', group: 'Reporting', src: 'close pack · MLR · claims lag triangles · inventory', base: 41 },
    { id: 'pbi', name: 'Power BI dataset refresh', group: 'Reporting', src: 'Claims360 Health semantic model', base: 128 },
  ];
  const INC = { // offset-from-today -> incident
    21: { s: 'warning', stage: 'pbi', msg: 'Dataset refresh slow: 247s vs 128s median (capacity throttling)', mul: 1.95 },
    14: { s: 'warning', stage: 'ing_clm', msg: 'Clearinghouse 837 batch arrived 02:51 UTC (SLA 02:30). Retried 2× then succeeded.', mul: 3.2 },
    13: { s: 'failed', stage: 'dq', msg: "Schema drift: PBM pharmacy file added column 'specialty_tier' (contract v1.4). Run blocked at DQ gate.", retry: true },
    6: { s: 'warning', stage: 'rec', msg: 'Premium reconciliation variance +$11,860 (0.11%) — within 0.25% tolerance, flagged for review.' },
    4: { s: 'success', month: true },
    2: { s: 'success', manual: true, note: 'Manual regenerate: RPT-2026-09 v2 (late retro-enrollment batch #7719 posted).' },
    0: { s: 'warning', stage: 'dq', msg: '5 claims quarantined: member not eligible on date of service (DQ-014).' },
  };
  O.runs = [];
  const cnt = C.counts;
  const AM = C.ASOF_M, lastM = C.agg({ m0: AM, m1: AM });
  function mkRun(off, attempt) {
    const inc = attempt > 1 ? {} : INC[off] || {};
    const day = TODAY - off, dow = day % 7; // 1 Jan 2023 = Sunday, so day%7 of 0 or 6 is a weekend
    const wk = dow === 0 || dow === 6 ? 0.5 : 1;
    const month = !!inc.month;
    const rows = {
      ing_enr: Math.round((month ? 12710 : ri(240, 640)) * wk), ing_prem: Math.round((month ? 12901 : ri(380, 920)) * wk), ing_clm: Math.round((month ? 21400 : ri(520, 1240)) * wk),
      ing_rx: Math.round((month ? 14950 : ri(260, 560)) * wk), ing_ref: ri(58, 96),
    };
    const total = rows.ing_enr + rows.ing_prem + rows.ing_clm + rows.ing_rx + rows.ing_ref;
    const rej = inc.stage === 'dq' && inc.s === 'warning' ? 5 + ri(18, 34) : month ? 241 : Math.round(total * rr(0.004, 0.009));
    let t = 2 * 3600 + ri(0, 90);
    if (attempt > 1) t = 9 * 3600 + 30 * 60 + ri(0, 59);
    const stages = []; let failed = false, warn = false, cursor = t;
    const parallelEnd = {};
    for (const st of O.STAGES) {
      const par = st.group === 'Ingestion';
      const start = par ? t : cursor;
      let dur = st.base * rr(0.85, 1.2) * (month && st.id !== 'ing_ref' ? 2.4 : 1) * (inc.stage === st.id && inc.mul ? inc.mul : 1);
      let status = 'success', msg = '', rIn = 0, rOut = 0, rRej = 0;
      if (failed) { status = 'skipped'; dur = 0; }
      else {
        switch (st.id) {
          case 'ing_enr': case 'ing_prem': case 'ing_clm': case 'ing_rx': case 'ing_ref': rIn = rOut = rows[st.id]; break;
          case 'raw': rIn = rOut = total; break;
          case 'dq': rIn = total; rRej = rej; rOut = total - rej; break;
          case 'stg': rIn = total - rej; rOut = rIn - ri(5, 30); break;
          case 'xfm': rIn = total - rej - 20; rOut = rIn - ri(0, 12); break;
          case 'mdl': rIn = total - rej - 30; rOut = rIn; break;
          case 'rec': rIn = 66; rOut = 66; break;
          case 'rpt': rIn = Math.round(total * 0.8); rOut = month ? 6812 + (inc.manual ? 14 : 0) : Math.round(rIn * 0.5); break;
          case 'pbi': rIn = 11; rOut = 11; break;
        }
        if (inc.stage === st.id) { if (inc.s === 'failed') { status = 'failed'; failed = true; rOut = 0; rRej = 0; } else { status = 'warning'; warn = true; } msg = inc.msg; }
      }
      const end = start + dur;
      if (par) parallelEnd[st.id] = end; else cursor = end;
      if (st.id === 'ing_ref') cursor = Math.max(...Object.values(parallelEnd));
      stages.push({ id: st.id, name: st.name, group: st.group, status, start, end, dur, rowsIn: rIn, rowsOut: rOut, rejected: rRej, msg });
    }
    const status = failed ? 'failed' : warn ? 'warning' : 'success';
    const run = { id: `RUN-${C.isoDay(day).replace(/-/g, '')}-${attempt > 1 ? '0930' : '0200'}`, day, status, trigger: attempt > 1 ? 'Retry (CHG-3108)' : inc.manual ? 'Manual' : month ? 'Month-end close' : 'Scheduled', attempt, start: stages[0].start, end: Math.max(...stages.map((s) => s.end)), stages, rowsTotal: total, rejected: failed ? 0 : rej, note: inc.note || '', month };
    run.dur = run.end - run.start;
    run.log = mkLog(run);
    return run;
  }
  for (let off = 29; off >= 0; off--) {
    O.runs.push(mkRun(off, 1));
    if (INC[off] && INC[off].retry) O.runs.push(mkRun(off, 2));
  }
  function mkLog(run) {
    const L = []; const f = (s, lvl, m) => L.push({ t: hms(s), lvl, m });
    f(run.start, 'INFO', `Run ${run.id} started · trigger=${run.trigger}`);
    for (const s of run.stages) {
      if (s.status === 'skipped') { f(run.end, 'WARN', `${s.id}: skipped (upstream failure)`); continue; }
      f(s.start, 'INFO', `${s.id}: started`);
      if (s.rowsIn) f(s.start + s.dur * 0.6, 'INFO', `${s.id}: ${s.rowsIn.toLocaleString()} rows in${s.rejected ? `, ${s.rejected} rejected` : ''}`);
      if (s.msg) f(s.start + s.dur * 0.8, s.status === 'failed' ? 'ERROR' : 'WARN', `${s.id}: ${s.msg}`);
      f(s.end, s.status === 'failed' ? 'ERROR' : 'INFO', `${s.id}: ${s.status} in ${s.dur.toFixed(1)}s`);
    }
    if (run.note) f(run.end, 'INFO', run.note);
    f(run.end, run.status === 'failed' ? 'ERROR' : 'INFO', `Run finished · status=${run.status} · duration=${Math.round(run.dur)}s`);
    return L.sort((a, b) => a.t.localeCompare(b.t));
  }
  O.latest = () => O.runs[O.runs.length - 1];
  /** simulate a manual run (console button) - returns a new run appended to history */
  O.simulate = function () {
    const prev = O.latest();
    const r = JSON.parse(JSON.stringify(prev));
    r.id = `RUN-${C.isoDay(TODAY).replace(/-/g, '')}-${pad(10 + (O.runs.length % 9))}${pad(ri(10, 59))}`; r.trigger = 'Manual (console)'; r.status = 'success'; r.note = '';
    let c = 14 * 3600 + ri(0, 1200); r.start = c;
    r.rowsTotal = ri(260, 540); r.rejected = ri(0, 4);
    r.stages.forEach((s, i) => { s.status = 'success'; s.msg = ''; s.rowsIn = Math.round(r.rowsTotal * (i < 5 ? 0.2 : 1)); s.rowsOut = s.rowsIn - (s.id === 'dq' ? r.rejected : 0); s.rejected = s.id === 'dq' ? r.rejected : 0; s.dur = O.STAGES[i].base * rr(0.35, 0.5); s.start = c; s.end = c + s.dur; c = i < 4 ? c : s.end; });
    r.end = c; r.dur = r.end - r.start; r.log = mkLog(r); r.day = TODAY;
    return r;
  };

  // ---------------- Data quality ----------------
  const nMem = cnt.members + 137, nPrem = cnt.memberMonths + 212, nClm = cnt.claims + 410, nPay = cnt.payments;
  const RULES = [
    ['DQ-001', 'Member ID present', 'members', 'Completeness', 'Critical', 'Reject', nMem, 0, 0.999],
    ['DQ-002', 'Member ID + coverage span unique', 'members', 'Uniqueness', 'Critical', 'Reject (keep latest)', nMem, 137, 0.99],
    ['DQ-003', 'Group / account ID present (group lines)', 'members', 'Completeness', 'Major', 'Quarantine', nMem, 9, 0.9995],
    ['DQ-004', 'Date of birth and sex present', 'members', 'Completeness', 'Minor', 'Warn', nMem, 58, 0.995],
    ['DQ-005', 'ZIP code maps to a service region', 'members', 'Validity', 'Major', 'Quarantine', nMem, 23, 0.998],
    ['DQ-006', 'Coverage start ≤ end date', 'members', 'Validity', 'Critical', 'Reject', nMem, 0, 0.999],
    ['DQ-007', 'Dates plausible (DOB 1900–today, coverage 2015–2035)', 'members', 'Validity', 'Major', 'Quarantine', nMem, 6, 0.999],
    ['DQ-008', 'Line of business / plan code exists in reference', 'members', 'Consistency', 'Critical', 'Reject', nMem, 0, 0.999],
    ['DQ-009', 'Premium amount present', 'premium_txn', 'Completeness', 'Critical', 'Reject', nPrem, 0, 0.999],
    ['DQ-010', 'Premium transaction ID unique', 'premium_txn', 'Uniqueness', 'Major', 'Reject (keep latest)', nPrem, 212, 0.998],
    ['DQ-011', 'Premium within ±1% of the filed rate', 'premium_txn', 'Consistency', 'Major', 'Quarantine', nPrem, 640, 0.998],
    ['DQ-012', 'Premium or capitation > 0 for paying members', 'premium_txn', 'Validity', 'Major', 'Quarantine', nPrem, 14, 0.9995],
    ['DQ-013', 'Claim control number (ICN) unique', 'claims', 'Uniqueness', 'Critical', 'Reject (keep latest)', nClm, 410, 0.99],
    ['DQ-014', 'Member eligible on date of service', 'claims', 'Consistency', 'Critical', 'Quarantine', nClm, 1480, 0.995],
    ['DQ-015', 'Billing NPI valid (check digit) and in provider directory', 'claims', 'Validity', 'Critical', 'Quarantine', nClm, 96, 0.998],
    ['DQ-016', 'Primary diagnosis is a valid ICD-10-CM code', 'claims', 'Validity', 'Major', 'Quarantine', nClm, 188, 0.998],
    ['DQ-017', 'Paid ≤ allowed ≤ billed', 'claims', 'Consistency', 'Major', 'Warn', nClm, 0, 0.999],
    ['DQ-018', 'Payment amount ≥ 0 unless reversal flagged', 'claim_pay', 'Validity', 'Major', 'Quarantine', nPay, 7, 0.9995],
    ['DQ-019', 'Claim status in allowed list', 'claims', 'Validity', 'Minor', 'Warn', nClm, 0, 0.999],
    ['DQ-020', 'Source file arrived before 02:30 UTC SLA', 'files', 'Timeliness', 'Major', 'Alert', 120, 2, 0.97],
    ['DQ-021', 'Filing lag ≤ 365 days (timely filing)', 'claims', 'Reasonableness', 'Minor', 'Warn', nClm, 3100, 0.99],
    ['DQ-022', 'Premium: GL ↔ warehouse within tolerance', 'reconciliation', 'Reconciliation', 'Critical', 'Block report', 33, 1, 0.95],
    ['DQ-023', 'Paid claims: payment register ↔ warehouse', 'reconciliation', 'Reconciliation', 'Critical', 'Block report', 33, 0, 0.95],
    ['DQ-024', 'Source schema matches data contract', 'files', 'Schema', 'Critical', 'Block run', 120, 1, 0.99],
  ];
  const W = { Critical: 3, Major: 2, Minor: 1 };
  O.rules = RULES.map(([id, name, entity, dim, sev, action, checked, failed, thr]) => {
    const pass = 1 - failed / checked;
    const status = failed === 0 ? 'pass' : pass >= thr ? 'pass' : pass >= thr - 0.01 ? 'warn' : 'fail';
    return { id, name, entity, dim, sev, action, checked, failed, rate: pass, thr, status, w: W[sev] };
  });
  for (const id of ['DQ-014', 'DQ-021', 'DQ-003']) { const r = O.rules.find((x) => x.id === id); r.status = 'warn'; }
  O.score = O.rules.reduce((a, r) => a + r.rate * r.w, 0) / O.rules.reduce((a, r) => a + r.w, 0);
  O.dims = [...new Set(O.rules.map((r) => r.dim))].map((d) => { const rs = O.rules.filter((r) => r.dim === d); return { dim: d, score: rs.reduce((a, r) => a + r.rate * r.w, 0) / rs.reduce((a, r) => a + r.w, 0), rules: rs.length, failing: rs.filter((r) => r.failed).length }; });
  O.entities = [...new Set(O.rules.map((r) => r.entity))].map((e) => { const rs = O.rules.filter((r) => r.entity === e); return { entity: e, checked: Math.max(...rs.map((r) => r.checked)), failed: rs.reduce((a, r) => a + r.failed, 0), score: rs.reduce((a, r) => a + r.rate * r.w, 0) / rs.reduce((a, r) => a + r.w, 0) }; });
  O.runs.forEach((r) => { r.score = r.status === 'failed' ? 0.9915 : Math.min(0.9997, O.score + (R() - 0.45) * 0.0012); });

  // rejected / quarantined records (sample up to 45 per rule)
  O.rejected = [];
  const SRC = { members: 'edi_834_enrollment', premium_txn: 'billing_premium_ledger', claims: 'edi_837_claims', claim_pay: 'edi_835_remits', files: 'sftp_inbox', reconciliation: 'recon_job' };
  const REASON = {
    'DQ-001': ['member_id is null'], 'DQ-002': ['duplicate member_id + coverage span in same batch'], 'DQ-003': ['group_id is null on a group-market member'], 'DQ-004': ['dob blank', 'sex code missing'], 'DQ-005': ["zip '2l201' not numeric", 'zip not mapped to a service region'],
    'DQ-007': ['coverage start 1900-01-01 placeholder', 'dob after coverage start'], 'DQ-010': ['duplicate premium_txn_id'], 'DQ-011': ['billed premium differs from filed rate by > 1%'], 'DQ-012': ['capitation amount is zero'],
    'DQ-013': ['duplicate ICN (resubmitted claim)'], 'DQ-014': ['no eligibility segment covers date of service', 'member terminated before date of service (retro-term pending)'], 'DQ-015': ['billing NPI fails check digit', 'NPI not in provider directory'], 'DQ-016': ['diagnosis code not in ICD-10-CM FY2026 table', 'diagnosis code truncated'],
    'DQ-018': ['negative payment without reversal flag'], 'DQ-021': ['received > 365 days after service'], 'DQ-020': ['file landed late'], 'DQ-022': ['variance above tolerance'], 'DQ-024': ['unexpected column'],
  };
  const OWN = { members: 'Enrollment & Eligibility Ops', premium_txn: 'Finance Ops', claims: 'Claims Ops', claim_pay: 'Claims Ops', files: 'Data Eng', reconciliation: 'Finance Ops' };
  const ST = ['Quarantined', 'Awaiting source fix', 'Resubmitted', 'Auto-corrected'];
  for (const r of O.rules) {
    if (!r.failed) continue;
    const n = Math.min(r.failed, 45);
    for (let i = 0; i < n; i++) {
      const mem = C.members[ri(0, C.members.length - 1)], clm = C.claims[ri(0, C.claims.length - 1)];
      const key = r.entity === 'claims' || r.entity === 'claim_pay' ? (r.id === 'DQ-014' ? `${clm.id} → ${C.members[clm.mem].id}` : clm.id) : r.entity === 'files' || r.entity === 'reconciliation' ? `file ${i + 1}` : mem.id;
      const reasons = REASON[r.id] || ['rule failed'];
      O.rejected.push({ id: `REJ-${String(O.rejected.length + 1).padStart(5, '0')}`, rule: r.id, ruleName: r.name, entity: r.entity, file: `${SRC[r.entity]}_2026${pad(ri(9, 10))}${pad(ri(1, 5))}.dat`, row: ri(2, 28000), key, reason: reasons[i % reasons.length], sev: r.sev, action: r.action, status: r.action.startsWith('Reject') ? 'Rejected (not loaded)' : ST[ri(0, 3)], owner: OWN[r.entity], age: ri(0, 21), run: O.runs[ri(10, O.runs.length - 1)].id });
    }
  }
  O.openQuarantine = O.rejected.filter((x) => x.status === 'Quarantined' || x.status === 'Awaiting source fix').length;

  // ---------------- Reconciliation ----------------
  O.recon = [];
  const DIFF = { 24: 2310, 28: -7640, 31: 1180, 40: -4120, 43: -61400, 44: 11860 };
  for (let k = C.WINDOW_START; k <= AM; k++) {
    const m = C.agg({ m0: k, m1: k });
    const d = DIFF[k] || 0, dp = k === 43 ? -2400 : k === 38 ? 810 : 0;
    O.recon.push({ k, wh: m.prem, gl: m.prem - d, diff: d, pct: d / m.prem, tol: 0.0025, paidWh: m.paidCal, paidSys: m.paidCal - dp, paidDiff: dp, status: Math.abs(d / m.prem) > 0.0025 ? 'breach' : d ? 'tol' : 'ok', note: k === 43 ? 'Late-posted retro-termination batch #7701 in GL; resolved 04 Sep after re-extract' : k === 44 ? 'GL cut-off timing on 30 Sep; clears with next run' : d ? 'Timing difference; auto-cleared next cycle' : '' });
  }

  // ---------------- Report pack versions (close-pack register) ----------------
  O.rpt = [];
  for (let k = C.WINDOW_START; k <= AM; k++) {
    const pl = C.rosterLines(k).length, cl = C.claimLines(k).length;
    const gen = C.MONTHS[k + 1].start + 2;
    const mkv = (v, dayOff, status, note) => ({ v, day: gen + dayOff, sec: 3 * 3600 + ri(0, 3000), status, note, rows: pl + cl + (v - 1) * 14, hash: hash(`${k}-${v}-${pl}-${cl}`) });
    const versions = [mkv(1, 0, 'Superseded', 'Initial generation')];
    if (k === 44) versions.push(mkv(2, 2, 'Approved', 'Regenerated after late retro-enrollment batch #7719'));
    else { versions[0].status = 'Submitted'; if (k === 40 || k === 35 || k === 28) { versions[0].status = 'Superseded'; versions.push(mkv(2, 3, 'Submitted', 'Corrected account mapping for 3 small-group accounts')); } }
    O.rpt.push({ k, id: `RPT-${C.mKey(k)}`, versions, current: versions[versions.length - 1], premRows: pl, clmRows: cl, due: gen + 7 });
  }

  // ---------------- Controls ----------------
  O.controls = [
    ['CTL-01', 'Source file completeness, arrival & EDI acknowledgments (999 / 277CA)', 'Each run', 'pass', 'Data Eng', 'Row-count vs manifest; arrival vs SLA; 999 accepted for 100% of batches', 'DQ-020'],
    ['CTL-02', 'Data contract / schema validation', 'Each run', 'pass', 'Data Eng', 'Schema hash compared to contract v1.5 (CHG-3108)', 'DQ-024'],
    ['CTL-03', 'Duplicate detection (member, claim, premium transaction)', 'Each run', 'pass', 'Data Eng', 'Unique-key tests on raw layer; latest record wins', 'DQ-013'],
    ['CTL-04', 'Eligibility integrity: claim → member coverage on date of service', 'Each run', 'warn', 'Claims Ops', '1,480 claims held; retro-enrollment backlog under review with Enrollment Ops', 'DQ-014'],
    ['CTL-05', 'Premium reconciliation to GL', 'Monthly', 'pass', 'Finance Ops', 'Tolerance ±0.25% of premium revenue', 'DQ-022'],
    ['CTL-06', 'Paid-claims reconciliation to payment register (EFT / check)', 'Monthly', 'pass', 'Claims Ops', 'Zero tolerance on paid; explained differences only', 'DQ-023'],
    ['CTL-07', 'Premium recomputation (independent)', 'Monthly', 'pass', 'Actuarial', 'Member-month premium re-performed from filed rates in Python; diff < $1', ''],
    ['CTL-08', 'MLR movement review (> ±5 pts month on month)', 'Monthly', 'pass', 'Actuarial', 'Reviewer comment required when breached', ''],
    ['CTL-09', 'Report version approval (4-eyes)', 'Monthly', 'pass', 'Finance Ops', 'Preparer ≠ approver; hash stored in register', ''],
    ['CTL-10', 'PHI access review — console & warehouse roles', 'Quarterly', 'pass', 'Privacy & Security', 'Minimum-necessary roles; last review 30 Sep 2026, 0 exceptions', ''],
    ['CTL-11', 'Rule-change management', 'On change', 'pass', 'Data Eng', 'All DQ rule edits via PR + ticket; 3 in last 90 days', ''],
    ['CTL-12', 'Backup & restore test (warehouse)', 'Quarterly', 'pass', 'Platform', 'Restore verified 14 Sep 2026 in 44 min', ''],
    ['CTL-13', 'Claims register ties to claim snapshot', 'Monthly', 'pass', 'Claims Ops', 'Paid and pended-reserve totals agree to fact_claim_snapshot', ''],
    ['CTL-14', 'Lag triangle ties to payments', 'Monthly', 'pass', 'Actuarial', 'Latest diagonal equals paid to date by service month', ''],
    ['CTL-15', 'PHI de-identification in non-production (HIPAA Safe Harbor)', 'Quarterly', 'pass', 'Privacy & Security', 'Names, SSN, address masked; dates generalized to year', ''],
    ['CTL-16', 'Prompt-pay monitoring (30-day clean-claim standard)', 'Monthly', 'pass', 'Claims Ops', 'Share adjudicated within 30 days ≥ 95%; interest accrual reviewed', ''],
  ].map(([id, name, freq, status, owner, evidence, rule]) => ({ id, name, freq, status, owner, evidence, rule, last: TODAY - ri(0, freq === 'Quarterly' ? 40 : freq === 'Monthly' ? 4 : 0) }));

  // ---------------- Definitions & dictionary ----------------
  O.defs = [
    ['Premium revenue', 'Premium earned for the month: one monthly rate per covered member, set by line of business, age band, region, filed rate changes and (Medicare Advantage) the member’s risk score.', 'SUM(member-month premium)', 'fact_member_month.premium'],
    ['Member months (MM)', 'Members with coverage in the month, counted once each. Coverage counts for the whole month in which it starts and the whole month in which it ends.', 'COUNT(member) per month', 'fact_member_month.mm'],
    ['Premium taxes & fees', 'State premium tax, marketplace user fees and the FEHB service charge. Deducted from premium to reach adjusted premium.', 'premium × tax rate by line', 'fact_member_month.tax'],
    ['Adjusted premium', 'Premium revenue less taxes and fees. The denominator of every MLR in the console.', 'premium − taxes & fees', 'fact_member_month.net_premium'],
    ['Paid claims', 'Claim payments issued in the month by EFT or check, net of recoupments. Medical and pharmacy. Excludes the member’s share (deductible, copay, coinsurance).', 'SUM(payment) WHERE pay_date in month', 'fact_claim_payment.amount'],
    ['Pended reserve', 'Expected payment on claims received but not yet adjudicated, plus adjudicated claims whose payment has not been issued.', 'incurred_td − paid_td', 'fact_claim_snapshot.reserve'],
    ['Incurred claims (reported)', 'Movement in paid plus pended reserve during the month. Reported basis: no IBNR.', 'inc(m) − inc(m−1)', 'fact_claim_snapshot.inc_delta'],
    ['IBNR', 'Incurred but not reported: cost of services already delivered whose claims have not arrived or are not yet paid. Estimated from the completion triangle.', 'paid_td × (completion factor − 1)', 'mart_claims_lag_triangles.ibnr'],
    ['Medical loss ratio (reported)', 'Incurred claims ÷ adjusted premium for the same month. No IBNR, so recent months look lower than they will end up.', 'incurred / adjusted premium', 'mart_kpi_mlr.mlr'],
    ['Medical loss ratio (completed)', 'Paid claims grossed up by completion factors, ÷ adjusted premium, for the 12 service months ending three months ago. Basis for rebate testing.', 'ultimate / adjusted premium', 'mart_mlr_rebate.mlr'],
    ['MLR rebate estimate', 'If completed MLR is below the federal minimum (80% individual and small group; 85% large group and Medicare Advantage), the shortfall × adjusted premium is returned to policyholders.', '(minimum − MLR) × adjusted premium', 'mart_mlr_rebate.rebate'],
    ['PMPM', 'Per member per month: any amount divided by member months.', 'amount / MM', 'mart_portfolio_cube.pmpm'],
    ['Utilization', 'Claims received per 1,000 members per year.', 'claims / MM × 12,000', 'mart_portfolio_cube.util'],
    ['Cost per claim', 'Average incurred value per claim received.', 'incurred_td / claims received', 'mart_portfolio_cube.sev'],
    ['Auto-adjudication rate', 'Share of claims finalized by the claims system with no manual touch.', 'auto-finalized / finalized', 'fact_claims.auto_flag'],
    ['Denial rate', 'Denied claims ÷ claims adjudicated in the month. Denials carry a CARC reason code.', 'denied / finalized', 'fact_claims.denial_code'],
    ['Claim turnaround', 'Days from receipt to adjudication, averaged over claims adjudicated in the month.', 'AVG(adjudicated − received)', 'fact_claims.tat_days'],
    ['Prompt-pay compliance', 'Share of claims adjudicated within 30 days of receipt (the clean-claim standard in MD, DC and VA prompt-pay laws).', 'finalized ≤ 30d / finalized', 'fact_claims.tat_days'],
    ['Completion factor', 'Multiplier that converts paid-to-date for a service month into its expected final cost. Read from the lag triangle.', 'product of age-to-age factors', 'mart_claims_lag_triangles.cf'],
    ['Data-quality score', 'Severity-weighted pass rate across all rules (Critical×3, Major×2, Minor×1).', 'Σ(rate·w) / Σw', 'dq.rule_results'],
  ].map(([term, def, formula, field]) => ({ term, def, formula, field }));
  O.dict = [
    ['dim_member', 'member_id', 'varchar(12)', 'Member identifier, e.g. HVH412000321', 'Enrollment system (834)', 'Enrollment & Eligibility Ops', 'Not null'],
    ['dim_member', 'coverage_start / coverage_end', 'date', 'First and last month of coverage', 'Enrollment system (834)', 'Enrollment & Eligibility Ops', 'start ≤ end'],
    ['dim_member', 'dob / sex', 'date / char(1)', 'Date of birth and sex; age band derived', 'Enrollment system (834)', 'Enrollment & Eligibility Ops', 'Plausible dates'],
    ['dim_member', 'risk_score', 'decimal(5,3)', 'Risk adjustment factor (CMS-HCC for Medicare Advantage; HHS-HCC for ACA)', 'Risk adjustment engine', 'Actuarial', '0.1–8'],
    ['dim_account', 'group_id', 'varchar(8)', 'Employer group or program account', 'Billing system', 'Finance Ops', 'Not null for group lines'],
    ['dim_lob', 'lob_code', 'varchar(4)', 'LG, SG, IND, MA, MCD, FEP', 'Reference data', 'Product', 'In reference list'],
    ['dim_region', 'region_code', 'varchar(5)', 'Service region (10 across MD, DC, VA); derived from ZIP', 'Reference data', 'Network', 'In reference list'],
    ['dim_provider', 'npi', 'char(10)', 'National Provider Identifier of the billing provider', 'Provider directory', 'Provider Network', 'Check digit (Luhn)'],
    ['dim_provider', 'network_status', 'varchar(16)', 'In-network or out-of-network', 'Provider directory', 'Provider Network', 'Allowed list'],
    ['fact_member_month', 'premium', 'decimal(12,2)', 'Premium revenue for the member in the month', 'Billing system', 'Finance Ops', 'Within ±1% of filed rate'],
    ['fact_member_month', 'tax', 'decimal(12,2)', 'Premium taxes and fees on that premium', 'Derived', 'Finance Ops', '≥ 0'],
    ['fact_claims', 'claim_icn', 'varchar(12)', 'Claim control number', 'Claims platform (837)', 'Claims Ops', 'Not null, unique'],
    ['fact_claims', 'service_date', 'date', 'Date of service (admission date for inpatient)', 'Claims platform (837)', 'Claims Ops', 'Within coverage'],
    ['fact_claims', 'received_date', 'date', 'Date the claim was received', 'Clearinghouse', 'Claims Ops', '≥ service_date'],
    ['fact_claims', 'adjudicated_date', 'date', 'Date the claim reached a final status', 'Claims platform', 'Claims Ops', '≥ received_date'],
    ['fact_claims', 'billed / allowed / paid', 'decimal(12,2)', 'Provider charge, contracted allowed amount, plan payment', 'Claims platform (835)', 'Claims Ops', 'paid ≤ allowed ≤ billed'],
    ['fact_claims', 'member_responsibility', 'decimal(12,2)', 'Deductible, copay and coinsurance', 'Claims platform (835)', 'Claims Ops', '≥ 0'],
    ['fact_claims', 'denial_code', 'varchar(8)', 'CARC denial reason for denied claims', 'Claims platform (835)', 'Claims Ops', 'Valid CARC'],
    ['fact_claims', 'primary_dx', 'varchar(8)', 'Principal ICD-10-CM diagnosis', 'Claims platform (837)', 'Medical Management', 'Valid code'],
    ['fact_claim_payment', 'payment_amount / payment_date', 'decimal(12,2) / date', 'EFT or check amount and issue date; recoupments are negative with a reversal flag', 'Payment register', 'Claims Ops', 'Ties to register'],
    ['fact_claim_snapshot', 'reserve', 'decimal(12,2)', 'Pended reserve at month-end', 'Derived', 'Claims Ops', '≥ 0'],
    ['mart_close_roster', 'report_version', 'int', 'Version of the close pack for the month', 'Derived', 'Finance Ops', 'Incremental'],
    ['mart_close_roster', 'row_hash', 'char(64)', 'SHA-256 of the report payload for tamper evidence', 'Derived', 'Data Eng', 'Stored in register'],
    ['mart_claims_register', 'incurred_movement', 'decimal(12,2)', 'Change in paid plus reserve for the claim in the month', 'Derived', 'Claims Ops', 'Ties to cube'],
    ['mart_claims_inventory', 'age_days', 'int', 'Days since receipt for pended claims at month-end', 'Derived', 'Claims Ops', '≥ 0'],
    ['mart_claims_lag_triangles', 'service_month / lag_month', 'date / int', 'Month of service and months since the end of that month', 'Derived', 'Actuarial', 'lag ≥ 0'],
    ['mart_claims_lag_triangles', 'cum_paid / completion_factor', 'decimal(16,2)', 'Cumulative paid at each lag and the factor to reach ultimate', 'Derived', 'Actuarial', 'Non-decreasing paid'],
    ['mart_mlr_rebate', 'completed_mlr / rebate_estimate', 'decimal(6,4) / decimal(14,2)', 'MLR on a completed basis and the estimated rebate if below minimum', 'Derived', 'Actuarial', 'Minimum by line'],
  ].map(([table, col, type, desc, source, owner, rule]) => ({ table, col, type, desc, source, owner, rule }));

  // ---------------- Lineage ----------------
  const L = (id, label, layer, col, extra) => Object.assign({ id, label, layer, col }, extra);
  const latest = O.latest();
  const stageEnd = (sid) => latest.stages.find((s) => s.id === sid)?.end || 0;
  O.lineage = {
    layers: [['source', 'Sources'], ['raw', 'Raw / landing'], ['dq', 'DQ gate'], ['stg', 'Staging'], ['int', 'Transform'], ['model', 'Health data model'], ['mart', 'Marts / outputs'], ['consumer', 'Consumers']],
    nodes: [
      L('src_enr', 'Enrollment & eligibility', 'source', 0, { kind: 'X12 834 / SFTP', owner: 'Enrollment & Eligibility Ops', rows: nMem, stage: 'ing_enr', desc: 'Daily maintenance file: adds, terms, changes, retro-eligibility.' }),
      L('src_bill', 'Premium billing system', 'source', 0, { kind: 'JDBC', owner: 'Finance Ops', rows: nPrem, stage: 'ing_prem', desc: 'Premium and capitation by member and month, with retro adjustments.' }),
      L('src_clm', 'Claims platform (837 / 835)', 'source', 0, { kind: 'X12 via clearinghouse', owner: 'Claims Ops', rows: nClm + nPay, stage: 'ing_clm', desc: 'Medical claims, adjudication results and remittance (payments, denials).' }),
      L('src_rx', 'PBM pharmacy feed', 'source', 0, { kind: 'NCPDP daily file', owner: 'Pharmacy', rows: Math.round(cnt.claims * 0.31), stage: 'ing_rx', desc: 'Adjudicated pharmacy claims from the benefit manager.' }),
      L('src_ref', 'Provider directory & reference', 'source', 0, { kind: 'API / seed tables', owner: 'Provider Network', rows: cnt.providers + 4210, stage: 'ing_ref', desc: 'NPPES-aligned directory, fee schedules, ICD-10 / CPT code sets, filed rates.' }),

      L('raw_mem', 'raw.enrollment_834', 'raw', 1, { kind: 'Table', rows: nMem, stage: 'raw', owner: 'Data Eng', sql: "CREATE TABLE raw.enrollment_834 (\n  _batch_id    varchar(24),\n  _loaded_at   timestamp,\n  _src_file    varchar(80),\n  member_id    varchar(14),\n  group_id     varchar(10),\n  lob_code     varchar(6),\n  zip          varchar(10),\n  dob          varchar(20),   -- kept as text in raw\n  cov_start    varchar(20),\n  cov_end      varchar(20),\n  maint_type   varchar(3)     -- 021 add, 024 term, 001 change\n);" }),
      L('raw_prem', 'raw.premium_txn', 'raw', 1, { kind: 'Table', rows: nPrem, stage: 'raw', owner: 'Data Eng' }),
      L('raw_clm', 'raw.claims_837', 'raw', 1, { kind: 'Table', rows: nClm, stage: 'raw', owner: 'Data Eng' }),
      L('raw_rem', 'raw.remits_835', 'raw', 1, { kind: 'Table', rows: nPay, stage: 'raw', owner: 'Data Eng' }),
      L('raw_rx', 'raw.pharmacy_claims', 'raw', 1, { kind: 'Table', rows: Math.round(cnt.claims * 0.31), stage: 'raw', owner: 'Data Eng', status: 'warn', statusMsg: 'Schema drift on 23 Sep (specialty_tier) — contract v1.4 applied' }),
      L('raw_ref', 'raw.provider + reference', 'raw', 1, { kind: 'Table', rows: cnt.providers + 4210, stage: 'raw', owner: 'Data Eng' }),

      L('dq_gate', 'DQ gate · 24 rules', 'dq', 2, { kind: 'Validation', rows: nMem + nPrem + nClm + nPay, stage: 'dq', owner: 'Data Eng', desc: 'Applies 24 rules; rejects, quarantines or warns. Writes dq.rule_results and dq.rejected_records.', status: 'warn', statusMsg: '3 rules in warning (DQ-003, DQ-014, DQ-021)' }),

      L('stg_mem', 'stg_members', 'stg', 3, { kind: 'View → table', rows: cnt.members, stage: 'stg', owner: 'Data Eng', sql: "CREATE OR REPLACE VIEW stg.members AS\nSELECT member_id,\n       CAST(dob AS date)                AS dob,\n       CAST(cov_start AS date)          AS coverage_start,\n       NULLIF(CAST(cov_end AS date), DATE '9999-12-31') AS coverage_end,\n       UPPER(TRIM(lob_code))             AS lob_code,\n       group_id, zip\nFROM (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY member_id, cov_start\n                                ORDER BY _loaded_at DESC) AS rn\n  FROM raw.enrollment_834\n  WHERE _batch_id NOT IN (SELECT batch_id FROM dq.rejected_batches)\n) x WHERE rn = 1;" }),
      L('stg_prem', 'stg_premium_txn', 'stg', 3, { kind: 'View → table', rows: cnt.memberMonths, stage: 'stg', owner: 'Data Eng' }),
      L('stg_clm', 'stg_claims', 'stg', 3, { kind: 'View → table', rows: cnt.claims, stage: 'stg', owner: 'Data Eng' }),
      L('stg_pay', 'stg_claim_payments', 'stg', 3, { kind: 'View → table', rows: cnt.payments, stage: 'stg', owner: 'Data Eng' }),
      L('stg_prov', 'stg_providers', 'stg', 3, { kind: 'View → table', rows: cnt.providers, stage: 'stg', owner: 'Data Eng' }),

      L('int_mm', 'int_member_month', 'int', 4, { kind: 'Table', rows: cnt.memberMonths, stage: 'xfm', owner: 'Actuarial', desc: 'One row per member per covered month; drives member months and premium.', sql: "-- Member months: a member counts in every month touched by coverage\nSELECT m.member_id, c.month_start, m.lob_code, m.region_code, m.age_band\nFROM stg.members m\nJOIN dim.calendar_month c\n  ON c.month_start <= COALESCE(m.coverage_end, CURRENT_DATE)\n AND c.month_end   >= m.coverage_start;" }),
      L('int_prem', 'int_member_premium', 'int', 4, { kind: 'Table', rows: cnt.memberMonths, stage: 'xfm', owner: 'Finance Ops', desc: 'Premium per member-month tied to the filed rate and tax rate by line.' }),
      L('int_clm', 'int_claim_movement', 'int', 4, { kind: 'Table', rows: 412880, stage: 'xfm', owner: 'Claims Ops', desc: 'Claim × month paid, pended reserve and incurred movement.', sql: "-- Incurred movement = change in (paid + pended reserve)\nWITH snap AS (\n  SELECT claim_id, month_end,\n         SUM(pay) OVER (PARTITION BY claim_id ORDER BY month_end) AS paid_td,\n         reserve\n  FROM int.claim_month_grid\n)\nSELECT claim_id, month_end, paid_td, reserve,\n       paid_td + reserve AS incurred_td,\n       (paid_td + reserve) - LAG(paid_td + reserve, 1, 0)\n         OVER (PARTITION BY claim_id ORDER BY month_end) AS incurred_delta\nFROM snap;" }),
      L('int_lag', 'int_claim_lag', 'int', 4, { kind: 'Table', rows: 6 * 45 * 15, stage: 'xfm', owner: 'Actuarial', desc: 'Payments by service month and months since service, by line of business.' }),

      L('dim_mem', 'dim_member', 'model', 5, { kind: 'Dimension', rows: cnt.members, stage: 'mdl', owner: 'Data Eng' }),
      L('dim_prov', 'dim_provider', 'model', 5, { kind: 'Dimension', rows: cnt.providers, stage: 'mdl', owner: 'Data Eng' }),
      L('dim_plan', 'dim_lob · region · account', 'model', 5, { kind: 'Dimension', rows: 6 + 10 + cnt.accounts, stage: 'mdl', owner: 'Data Eng' }),
      L('dim_cal', 'dim_calendar', 'model', 5, { kind: 'Dimension', rows: 1826, stage: 'mdl', owner: 'Data Eng' }),
      L('fct_mm', 'fact_member_month', 'model', 5, { kind: 'Fact', rows: cnt.memberMonths, stage: 'mdl', owner: 'Finance Ops', desc: 'Grain: member × month. Premium, taxes, member months.' }),
      L('fct_clm', 'fact_claims', 'model', 5, { kind: 'Fact', rows: cnt.claims, stage: 'mdl', owner: 'Claims Ops', desc: 'Grain: claim. Dates, category, status, billed / allowed / paid, denial reason.' }),
      L('fct_snap', 'fact_claim_snapshot', 'model', 5, { kind: 'Fact', rows: 412880, stage: 'mdl', owner: 'Claims Ops', desc: 'Grain: claim × month-end. Paid, pended reserve, incurred.' }),

      L('mart_roster', 'mart_close_roster', 'mart', 6, { kind: 'Mart', rows: 6812, stage: 'rpt', owner: 'Finance Ops', desc: 'Monthly enrollment and premium roster by account, versioned.', sql: "INSERT INTO mart.close_roster\nSELECT :report_month, :version,\n       a.group_id, a.account_name, l.lob_name, g.region_name,\n       COUNT(*)                       AS members,\n       SUM(f.premium)                 AS premium,\n       SUM(f.tax)                     AS taxes_fees,\n       SUM(f.premium - f.tax)         AS adjusted_premium\nFROM fact.member_month f\nJOIN dim.member m USING (member_key)\nJOIN dim.account a USING (account_key)\nJOIN dim.lob l USING (lob_key)\nJOIN dim.region g USING (region_key)\nWHERE f.month_start = :report_month\nGROUP BY 3,4,5,6;" }),
      L('mart_reg', 'mart_claims_register', 'mart', 6, { kind: 'Mart', rows: cnt.claims, stage: 'rpt', owner: 'Claims Ops', desc: 'Claims with activity in the month: paid, reserve and incurred movement.' }),
      L('mart_kpi', 'mart_kpi_mlr', 'mart', 6, { kind: 'Mart', rows: 33 * 6, stage: 'rpt', owner: 'Actuarial', desc: 'Monthly premium, paid, incurred, MLR and PMPM by line of business.' }),
      L('mart_cube', 'mart_portfolio_cube', 'mart', 6, { kind: 'Mart', rows: C.cube.length, stage: 'rpt', owner: 'Actuarial', desc: 'Month × line × region × age band × service category cube for BI.' }),
      L('mart_inv', 'mart_claims_inventory', 'mart', 6, { kind: 'Mart', rows: 4800, stage: 'rpt', owner: 'Claims Ops', desc: 'Pended claims at month-end with age buckets and prompt-pay due dates.', sql: "-- Pended claims at :valuation_date\nSELECT c.claim_icn, c.member_id, c.received_date,\n       :valuation_date - c.received_date AS age_days,\n       c.received_date + 30              AS prompt_pay_due,\n       s.reserve\nFROM fact.claims c\nJOIN fact.claim_snapshot s ON s.claim_key = c.claim_key\n                         AND s.month_end = :valuation_date\nWHERE c.received_date <= :valuation_date\n  AND (c.adjudicated_date IS NULL OR c.adjudicated_date > :valuation_date);" }),
      L('mart_tri', 'mart_claims_lag_triangles', 'mart', 6, { kind: 'Mart', rows: 6 * 18 * 15, stage: 'rpt', owner: 'Actuarial', desc: 'Completion triangles: cumulative paid and claim counts by service month and lag, with completion factors and IBNR.', sql: "-- Cumulative paid by service month and months since service\nSELECT DATE_TRUNC('month', c.service_date)           AS service_month,\n       d.lag_month,\n       SUM(p.amount) FILTER (\n         WHERE p.pay_month <= DATE_TRUNC('month', c.service_date)\n                              + d.lag_month * INTERVAL '1 month') AS cum_paid\nFROM fact.claims c\nJOIN fact.claim_payment p USING (claim_key)\nCROSS JOIN dim.lag_month d\nGROUP BY 1, 2;" }),
      L('mart_reb', 'mart_mlr_rebate', 'mart', 6, { kind: 'Mart', rows: 7 * 33, stage: 'rpt', owner: 'Actuarial', desc: 'Completed-basis MLR by line against federal minimums, with the rebate estimate.' }),
      L('con_pack', 'Monthly close pack (CSV / PDF)', 'consumer', 7, { kind: 'Report', owner: 'Finance Ops', stage: 'rpt', desc: 'Delivered to Finance and Actuarial by working day 8.' }),
      L('con_reg', 'Regulatory extracts (NAIC · state · CMS)', 'consumer', 7, { kind: 'Report', owner: 'Compliance', stage: 'rpt', desc: 'Quarterly statements, state MLR filings and CMS contract reports built from the same marts.' }),
      L('con_pbi_ds', 'Power BI · semantic model', 'consumer', 7, { kind: 'Dataset', owner: 'BI', stage: 'pbi', rows: 11, desc: '11 tables, DirectQuery on marts, import on dims.' }),
      L('con_pbi_rep', 'Power BI · MLR & utilization report', 'consumer', 7, { kind: 'Report', owner: 'BI', stage: 'pbi', desc: '7 pages: Premium, Claims, MLR, Utilization, Region, Providers, Claims operations.' }),
      L('con_ops', 'Claims360 Health Console', 'consumer', 7, { kind: 'Console', owner: 'Data Eng', stage: 'pbi', desc: 'This application.' }),
    ],
    edges: [
      ['src_enr', 'raw_mem'], ['src_bill', 'raw_prem'], ['src_clm', 'raw_clm'], ['src_clm', 'raw_rem'], ['src_rx', 'raw_rx'], ['src_ref', 'raw_ref'],
      ['raw_mem', 'dq_gate'], ['raw_prem', 'dq_gate'], ['raw_clm', 'dq_gate'], ['raw_rem', 'dq_gate'], ['raw_rx', 'dq_gate'], ['raw_ref', 'dq_gate'],
      ['dq_gate', 'stg_mem'], ['dq_gate', 'stg_prem'], ['dq_gate', 'stg_clm'], ['dq_gate', 'stg_pay'], ['dq_gate', 'stg_prov'],
      ['stg_mem', 'int_mm'], ['stg_prem', 'int_prem'], ['int_mm', 'int_prem'], ['stg_clm', 'int_clm'], ['stg_pay', 'int_clm'], ['stg_clm', 'int_lag'], ['stg_pay', 'int_lag'],
      ['stg_mem', 'dim_mem'], ['stg_prov', 'dim_prov'], ['stg_mem', 'dim_plan'], ['stg_mem', 'dim_cal'],
      ['int_mm', 'fct_mm'], ['int_prem', 'fct_mm'], ['stg_clm', 'fct_clm'], ['int_clm', 'fct_snap'], ['int_clm', 'fct_clm'],
      ['dim_mem', 'mart_roster'], ['dim_plan', 'mart_roster'], ['dim_cal', 'mart_roster'], ['fct_mm', 'mart_roster'],
      ['fct_clm', 'mart_reg'], ['fct_snap', 'mart_reg'], ['dim_mem', 'mart_reg'], ['dim_prov', 'mart_reg'], ['dim_plan', 'mart_reg'],
      ['fct_mm', 'mart_kpi'], ['fct_snap', 'mart_kpi'], ['fct_mm', 'mart_cube'], ['fct_snap', 'mart_cube'], ['fct_clm', 'mart_cube'], ['dim_plan', 'mart_cube'], ['dim_prov', 'mart_cube'],
      ['fct_clm', 'mart_inv'], ['fct_snap', 'mart_inv'], ['dim_mem', 'mart_inv'], ['dim_prov', 'mart_inv'],
      ['int_lag', 'mart_tri'], ['dim_cal', 'mart_tri'], ['dim_plan', 'mart_tri'], ['mart_tri', 'mart_reb'], ['fct_mm', 'mart_reb'],
      ['mart_roster', 'con_pack'], ['mart_reg', 'con_pack'], ['mart_inv', 'con_pack'], ['mart_reb', 'con_reg'], ['mart_kpi', 'con_reg'], ['mart_tri', 'con_pack'], ['mart_tri', 'con_ops'], ['mart_reb', 'con_ops'],
      ['mart_kpi', 'con_pbi_ds'], ['mart_cube', 'con_pbi_ds'], ['mart_reg', 'con_pbi_ds'], ['mart_inv', 'con_pbi_ds'], ['mart_tri', 'con_pbi_ds'], ['con_pbi_ds', 'con_pbi_rep'],
      ['mart_kpi', 'con_ops'], ['mart_roster', 'con_ops'], ['mart_reg', 'con_ops'], ['mart_inv', 'con_ops'], ['dq_gate', 'con_ops'],
    ],
  };
  O.lineage.nodes.forEach((n) => { n.refreshed = stageEnd(n.stage); n.status = n.status || 'ok'; });
  O.metricLineage = [
    { id: 'prem', name: 'Premium revenue', formula: 'SUM(member-month premium)', steps: [['Billing system', 'premium by member and month'], ['raw.premium_txn', 'amount (text)'], ['stg_premium_txn', 'CAST(amount AS numeric); DQ-009, DQ-011'], ['int_member_premium', 'premium tied to filed rate'], ['fact_member_month', 'premium, tax'], ['mart_kpi_mlr', 'premium_revenue'], ['Power BI · semantic model', '[Premium Revenue] = SUM(fact[premium])']], nodes: ['src_bill', 'raw_prem', 'stg_prem', 'int_prem', 'fct_mm', 'mart_kpi', 'con_pbi_ds'] },
    { id: 'mm', name: 'Member months', formula: 'COUNT(member) per covered month', steps: [['Enrollment system', 'coverage_start, coverage_end (834)'], ['raw.enrollment_834', 'dates as text'], ['stg_members', 'typed dates; duplicates removed (DQ-002)'], ['int_member_month', 'one row per member per covered month'], ['fact_member_month', 'mm = 1'], ['mart_kpi_mlr', 'member_months'], ['Power BI · semantic model', '[Member Months]']], nodes: ['src_enr', 'raw_mem', 'stg_mem', 'int_mm', 'fct_mm', 'mart_kpi', 'con_pbi_ds'] },
    { id: 'paid', name: 'Paid claims', formula: 'SUM(payment) by payment month', steps: [['Claims platform / PBM', '835 remits and pharmacy payments'], ['raw.remits_835', 'payment_amount'], ['stg_claim_payments', 'amount ≥ 0 unless reversal (DQ-018)'], ['int_claim_movement', 'paid_in_month'], ['fact_claim_snapshot', 'paid'], ['mart_kpi_mlr', 'paid_claims']], nodes: ['src_clm', 'raw_rem', 'stg_pay', 'int_clm', 'fct_snap', 'mart_kpi', 'con_pbi_ds'] },
    { id: 'incd', name: 'Incurred claims (reported)', formula: 'Δ(paid_td + pended reserve)', steps: [['Claims platform', 'receipt, adjudication, payment'], ['raw.claims_837 / remits_835', 'status, amounts'], ['stg_claims / stg_claim_payments', 'typed'], ['int_claim_movement', 'incurred_td, incurred_delta'], ['fact_claim_snapshot', 'incurred_delta'], ['mart_kpi_mlr', 'incurred_claims']], nodes: ['src_clm', 'raw_clm', 'raw_rem', 'stg_clm', 'stg_pay', 'int_clm', 'fct_snap', 'mart_kpi', 'con_pbi_ds'] },
    { id: 'mlr', name: 'Medical loss ratio', formula: 'incurred ÷ (premium − taxes & fees)', steps: [['Incurred claims', 'see lineage above'], ['Premium revenue', 'see lineage above'], ['fact_member_month', 'tax = premium × tax rate by line'], ['mart_kpi_mlr', 'mlr = incurred / NULLIF(premium − tax, 0)'], ['Power BI · semantic model', '[MLR] = DIVIDE([Incurred],[Adjusted Premium])'], ['Power BI · report', 'MLR page, conditional colour at 88% / 92%']], nodes: ['fct_mm', 'fct_snap', 'mart_kpi', 'con_pbi_ds', 'con_pbi_rep'] },
    { id: 'cf', name: 'Completion factor & IBNR', formula: 'product of age-to-age payment factors', steps: [['Claims platform', 'payments by date'], ['raw.remits_835', 'payment_amount, payment_date'], ['stg_claim_payments', 'typed'], ['int_claim_lag', 'paid by service month and lag'], ['mart_claims_lag_triangles', 'cum_paid, age-to-age factor, completion factor'], ['mart_mlr_rebate', 'ultimate = paid × completion factor'], ['Power BI · semantic model', '[IBNR] = [Ultimate] − [Paid to date]']], nodes: ['src_clm', 'raw_rem', 'stg_pay', 'int_lag', 'mart_tri', 'mart_reb', 'con_pbi_ds'] },
  ];
})();
