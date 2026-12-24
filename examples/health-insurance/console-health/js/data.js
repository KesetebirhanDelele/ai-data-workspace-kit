/* Claims360 Health - Harborview Health Plan portfolio model.
 * Deterministic (seeded) so the platform always shows the same figures.
 * Everything downstream (cube, close pack, KPIs, drill-downs) is computed from
 * member-level and claim-level records, so every view reconciles to every other.
 * All names / IDs are fictional. Harborview Health Plan is a made-up regional plan.
 */
(function () {
  const C = (globalThis.C360 = {});

  // ---------- PRNG helpers ----------
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rnd = mulberry32(20260930);
  const rr = (a, b) => a + (b - a) * rnd();
  const ri = (a, b) => Math.floor(rr(a, b + 1));
  function norm() { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); }
  function pois(l) { if (l <= 0) return 0; const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; }
  function wpick(ws) { let t = 0; for (const w of ws) t += w; let r = rnd() * t; for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r <= 0) return i; } return ws.length - 1; }
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const expo = (mean) => -Math.log(1 - rnd()) * mean;
  C.rnd = rnd; C.rr = rr; C.ri = ri; C.pick = pick; C.wpick = wpick; C.mulberry32 = mulberry32;

  // ---------- Calendar ----------
  const DAY0 = Date.UTC(2023, 0, 1);
  const MONTHS = []; // index 0 = Jan 2023
  for (let i = 0; i < 48; i++) { const y = 2023 + Math.floor(i / 12), m = i % 12; MONTHS.push({ i, y, m, start: Math.round((Date.UTC(y, m, 1) - DAY0) / 864e5) }); }
  const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  C.MONTHS = MONTHS;
  C.ASOF_M = 44;                                  // Sep 2026
  C.WINDOW_START = 12;                            // Jan 2024 (first reporting month)
  const ASOF_DAY = MONTHS[45].start - 1;          // 30 Sep 2026
  C.ASOF_DAY = ASOF_DAY;
  const mEnd = (k) => MONTHS[k + 1].start - 1;
  C.mEnd = mEnd;
  C.monthOfDay = (d) => { let k = Math.floor(d / 30.4); if (k < 0) k = 0; while (k > 0 && MONTHS[k].start > d) k--; while (k < 46 && MONTHS[k + 1].start <= d) k++; return k; };
  C.dayToDate = (d) => new Date(DAY0 + d * 864e5);
  C.fmtDay = (d) => { if (d == null) return '-'; const t = C.dayToDate(d); return `${String(t.getUTCDate()).padStart(2, '0')} ${MN[t.getUTCMonth()]} ${t.getUTCFullYear()}`; };
  C.isoDay = (d) => C.dayToDate(d).toISOString().slice(0, 10);
  C.mLabel = (k) => `${MN[MONTHS[k].m]} ${MONTHS[k].y}`;
  C.mShort = (k) => `${MN[MONTHS[k].m]} ’${String(MONTHS[k].y).slice(2)}`;
  C.mKey = (k) => `${MONTHS[k].y}-${String(MONTHS[k].m + 1).padStart(2, '0')}`;
  C.mFromKey = (s) => { const [y, m] = s.split('-').map(Number); return (y - 2023) * 12 + (m - 1); };
  const dayOf = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - DAY0) / 864e5);
  C.dayOf = dayOf;

  // ---------- Reference data ----------
  C.CATS = [
    { id: 'IP', name: 'Inpatient facility', f: 'fIP', bill: 3.1, sig: 0.9, pd: 0.055, pa: 0.40, lag: [8, 20], tat: 18, min: 1800, cs: 0.5, short: 'Inpatient' },
    { id: 'OP', name: 'Outpatient facility', f: 'fOP', bill: 2.6, sig: 1.05, pd: 0.09, pa: 0.72, lag: [5, 10], tat: 12, min: 120, cs: 1, short: 'Outpatient' },
    { id: 'PRO', name: 'Professional (physician)', f: 'fPRO', bill: 1.9, sig: 0.9, pd: 0.085, pa: 0.80, lag: [3, 10], tat: 10, min: 18, cs: 1, short: 'Professional' },
    { id: 'ER', name: 'Emergency department', f: 'fER', bill: 3.4, sig: 0.8, pd: 0.03, pa: 0.74, lag: [6, 14], tat: 10, min: 140, cs: 0.9, short: 'Emergency' },
    { id: 'RX', name: 'Pharmacy (PBM)', f: 'fRX', bill: 1.15, sig: 1.55, pd: 0.04, pa: 0.99, lag: [0, 1.2], tat: 2, min: 4, cs: 0.8, short: 'Pharmacy' },
    { id: 'BH', name: 'Behavioral health', f: 'fBH', bill: 1.7, sig: 0.8, pd: 0.10, pa: 0.66, lag: [4, 12], tat: 12, min: 30, cs: 0.9, short: 'Behavioral' },
    { id: 'OTH', name: 'DME, home health & other', f: 'fOTH', bill: 2.0, sig: 1.1, pd: 0.14, pa: 0.52, lag: [8, 18], tat: 14, min: 25, cs: 1, short: 'DME / other' },
  ];
  const NC = C.CATS.length; // category index 7 = "premium / membership" rows in the cube
  C.catById = Object.fromEntries(C.CATS.map((p, i) => [p.id, i]));

  // Lines of business. cost0 = plan-paid claims PMPM (Jan 2023, average member); mlr0 = target MLR in 2023 (net premium basis).
  // steps = filed rate changes [monthIndex, increase]; nsteps = enrollment steps [monthIndex, multiplier]; shock = [start, end, multiplier] on claims cost.
  C.LOBS = [
    { id: 'LG', name: 'Large Group', n0: 2700, w: 1, drift: 0.0012, nsteps: [[12, 1.035], [24, 1.03], [36, 1.02]], churn: 0.006, cost0: 440, mlr0: 0.838, tax: 0.021, trend: 0.071, steps: [[12, 0.068], [24, 0.074], [36, 0.078]], shock: [], cs: 0.12, min: 0.85, rsd: 0.85,
      age: [22, 26, 24, 25, 3], share: [0.20, 0.21, 0.22, 0.04, 0.21, 0.04, 0.08], fr: [0.05, 0.55, 1.5, 0.12, 1.6, 0.22, 0.30], plans: ['PPO', 'HMO', 'HDHP', 'EPO'] },
    { id: 'SG', name: 'Small Group', n0: 1800, w: 1, drift: 0.0008, nsteps: [[12, 1.025], [24, 1.02], [36, 0.99]], churn: 0.011, cost0: 480, mlr0: 0.812, tax: 0.021, trend: 0.076, steps: [[12, 0.075], [24, 0.082], [36, 0.086]], shock: [], cs: 0.16, min: 0.80, rsd: 0.9,
      age: [20, 26, 25, 26, 3], share: [0.20, 0.21, 0.22, 0.04, 0.21, 0.04, 0.08], fr: [0.05, 0.55, 1.5, 0.12, 1.6, 0.22, 0.30], plans: ['PPO', 'HMO', 'HDHP', 'POS'] },
    { id: 'IND', name: 'Individual (ACA Marketplace)', n0: 1500, w: 1, drift: 0.0005, nsteps: [[12, 1.08], [24, 1.10], [36, 0.84]], churn: 0.023, cost0: 585, mlr0: 0.818, tax: 0.042, trend: 0.082, steps: [[12, 0.07], [24, 0.09], [36, 0.14]], shock: [[36, 40, 1.13]], cs: 0.22, min: 0.80, rsd: 0.95,
      age: [6, 22, 28, 43, 1], share: [0.22, 0.20, 0.20, 0.05, 0.22, 0.04, 0.07], fr: [0.075, 0.6, 1.5, 0.15, 1.7, 0.2, 0.3], plans: ['EPO', 'HMO', 'PPO'] },
    { id: 'MA', name: 'Medicare Advantage', n0: 2100, w: 1, drift: 0.0022, nsteps: [[12, 1.09], [24, 1.07], [36, 1.05]], churn: 0.009, cost0: 1010, mlr0: 0.855, tax: 0.005, trend: 0.058, steps: [[12, 0.045], [24, 0.038], [36, 0.042]], shock: [], cs: 0.10, min: 0.85, rsd: 0.7,
      age: [0, 0, 3, 6, 91], share: [0.30, 0.17, 0.17, 0.04, 0.21, 0.02, 0.09], fr: [0.22, 0.8, 2.2, 0.22, 2.2, 0.12, 0.55], plans: ['HMO', 'PPO', 'D-SNP'] },
    { id: 'MCD', name: 'Medicaid Managed Care', n0: 2500, w: 1, drift: 0.0018, nsteps: [[12, 1.01], [24, 1.01], [36, 1.01]], churn: 0.018, cost0: 430, mlr0: 0.885, tax: 0.026, trend: 0.048, steps: [[6, 0.045], [18, 0.05], [30, 0.045], [42, 0.04]], shock: [[3, 11, 1.03]], cs: 0, min: 0.85, rsd: 0.95,
      age: [52, 22, 12, 12, 2], share: [0.19, 0.17, 0.20, 0.08, 0.20, 0.10, 0.06], fr: [0.06, 0.5, 1.2, 0.35, 1.7, 0.45, 0.25], plans: ['MCO'] },
    { id: 'FEP', name: 'Federal Employee Program', n0: 700, w: 1, drift: 0.0008, nsteps: [[12, 1.02], [24, 1.02], [36, 1.01]], churn: 0.005, cost0: 595, mlr0: 0.865, tax: 0.012, trend: 0.073, steps: [[12, 0.06], [24, 0.07], [36, 0.08]], shock: [], cs: 0.11, min: 0.85, rsd: 0.85,
      age: [22, 16, 22, 30, 10], share: [0.21, 0.20, 0.22, 0.04, 0.22, 0.03, 0.08], fr: [0.05, 0.55, 1.5, 0.12, 1.6, 0.22, 0.30], plans: ['Standard', 'Basic'] },
  ];
  C.LOBS.forEach((L) => { L.rate0 = L.cost0 / (L.mlr0 * (1 - L.tax)); });
  C.AGES = [{ id: 'A1', name: '0–17' }, { id: 'A2', name: '18–34' }, { id: 'A3', name: '35–49' }, { id: 'A4', name: '50–64' }, { id: 'A5', name: '65+' }];
  const AGE_COST = [0.55, 0.62, 0.95, 1.9, 2.4];
  C.REGIONS = [
    { id: 'BAL', name: 'Baltimore Metro', st: 'MD', w: 20, rate: 1.02, cost: 1.06 }, { id: 'SMD', name: 'Suburban Maryland', st: 'MD', w: 15, rate: 1.06, cost: 1.03 },
    { id: 'SOM', name: 'Southern Maryland', st: 'MD', w: 5, rate: 0.98, cost: 0.97 }, { id: 'EAS', name: 'Eastern Shore', st: 'MD', w: 5, rate: 1.04, cost: 1.08 },
    { id: 'WMD', name: 'Western Maryland', st: 'MD', w: 5, rate: 1.03, cost: 1.09 }, { id: 'DC', name: 'District of Columbia', st: 'DC', w: 11, rate: 1.10, cost: 1.12 },
    { id: 'NOVA', name: 'Northern Virginia', st: 'VA', w: 15, rate: 1.05, cost: 1.00 }, { id: 'RIC', name: 'Richmond & Central VA', st: 'VA', w: 9, rate: 0.96, cost: 0.94 },
    { id: 'HR', name: 'Hampton Roads', st: 'VA', w: 8, rate: 0.97, cost: 0.98 }, { id: 'SHEN', name: 'Shenandoah Valley', st: 'VA', w: 7, rate: 0.93, cost: 0.95 },
  ];
  const NL = C.LOBS.length, NR = C.REGIONS.length, NA = 5;
  C.lobById = Object.fromEntries(C.LOBS.map((p, i) => [p.id, i]));
  C.regById = Object.fromEntries(C.REGIONS.map((p, i) => [p.id, i]));
  C.ageById = Object.fromEntries(C.AGES.map((p, i) => [p.id, i]));

  // seasonality of utilisation by category (index = calendar month) and respiratory-season events
  const SEAS = {
    IP: [1.1, 1.05, 1.0, 0.97, 0.95, 0.95, 0.93, 0.95, 0.97, 1, 1, 1.05], OP: [0.94, 0.98, 1.06, 1.03, 1.04, 1.02, 0.96, 1.0, 1.03, 1.05, 1.0, 0.96],
    PRO: [1.06, 1.02, 1.06, 1.0, 1.02, 0.98, 0.93, 0.97, 1.03, 1.06, 1.02, 0.96], ER: [1.14, 1.08, 1.0, 0.97, 0.98, 1.0, 1.02, 1.0, 0.97, 0.98, 1.0, 1.06],
    RX: [0.95, 0.93, 1.0, 0.99, 1.0, 1.0, 1.0, 1.01, 1.0, 1.03, 1.0, 1.04], BH: [1, 1, 1.04, 1, 1, 0.92, 0.9, 0.98, 1.06, 1.06, 1.03, 0.95], OTH: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  };
  const EVENTS = [ // [first month, last month, multiplier, categories]
    { m0: 12, m1: 13, mul: 1.08, cats: ['IP', 'ER', 'PRO'], name: 'Respiratory season Jan–Feb 2024' },
    { m0: 24, m1: 26, mul: 1.18, cats: ['IP', 'ER', 'PRO'], name: 'Severe influenza season Jan–Mar 2025' },
    { m0: 36, m1: 37, mul: 1.10, cats: ['IP', 'ER', 'PRO'], name: 'Respiratory season Jan–Feb 2026' },
  ];
  C.EVENTS = EVENTS;
  const CAT_TREND = { IP: 0.03, OP: 0.06, PRO: 0.04, ER: 0.06, RX: 0.115, BH: 0.09, OTH: 0.05 };
  const UC = 0.04; // unit-cost trend per year (rest of trend arrives as utilisation)

  const rateIdx = (L, m) => { let x = 1; for (const [mo, up] of L.steps) if (m >= mo) x *= 1 + up; return x; };
  const costIdx = (L, m) => { let x = Math.pow(1 + L.trend, (m + 0.5) / 12); for (const [a, b, mul] of L.shock) { if (m >= b) x *= mul; else if (m >= a) x *= 1 + (mul - 1) * ((m - a + 1) / (b - a + 1)); } return x; };
  C.rateIdx = rateIdx; C.costIdx = costIdx;
  const target = (L, m) => { let x = L.n0; for (const [mo, mu] of L.nsteps) if (m >= mo) x *= mu; x *= Math.pow(1 + L.drift, m); if (L.id === 'MCD') x *= m < 3 ? 1 : m <= 11 ? 1 - 0.17 * ((m - 2) / 9) : 0.83; return Math.round(x); };

  // ---------- Names ----------
  const FIRST = ['James', 'Mary', 'Robert', 'Patricia', 'Michael', 'Jennifer', 'William', 'Linda', 'David', 'Elizabeth', 'Richard', 'Barbara', 'Joseph', 'Susan', 'Thomas', 'Jessica', 'Charles', 'Sarah', 'Daniel', 'Karen', 'Marcus', 'Aaliyah', 'Andre', 'Imani', 'Carlos', 'Sofia', 'Wei', 'Mei', 'Priya', 'Arjun', 'Tyrone', 'Keisha', 'Omar', 'Fatima', 'Luis', 'Elena', 'Kevin', 'Nicole', 'Brian', 'Amanda', 'Jamal', 'Diane', 'George', 'Helen', 'Frank', 'Ruth', 'Samuel', 'Grace', 'Henry', 'Alice'];
  const LAST = ['Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Thompson', 'White', 'Harris', 'Clark', 'Lewis', 'Robinson', 'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Green', 'Baker', 'Adams', 'Nelson', 'Carter', 'Mitchell', 'Perez', 'Roberts', 'Turner', 'Phillips', 'Campbell', 'Parker', 'Evans', 'Edwards', 'Collins', 'Stewart', 'Morris', 'Murphy', 'Cook', 'Okafor', 'Nguyen', 'Patel', 'Kim', 'Chen', 'Reyes', 'Bennett', 'Hayes', 'Coleman', 'Brooks'];
  const ADJ = ['Patapsco', 'Chesapeake', 'Severn', 'Monocacy', 'Tidewater', 'Rappahannock', 'Piedmont', 'Calvert', 'Anchor', 'Ironbridge', 'Blue Heron', 'Cedar Ridge', 'Harbor Point', 'Greenbrier', 'Northfield', 'Riverbend', 'Stonegate', 'Keystone', 'Fairview', 'Evergreen', 'Summit', 'Willow Creek', 'Pioneer', 'Clearwater', 'Eastgate', 'Maple', 'Granite', 'Lakeview', 'Bayshore', 'Prairie'];
  const NOUN = ['Logistics', 'Manufacturing', 'Foods', 'Construction', 'Software', 'Transit', 'Properties', 'Staffing', 'Industries', 'Builders', 'Hospitality', 'Supply Co', 'Engineering', 'Distribution', 'Electric', 'Marine Services', 'Landscaping', 'Auto Group', 'Law Partners', 'Insurance Agency', 'Credit Union', 'Architects', 'Learning Center', 'Dental Group', 'Printing'];
  const SUF = ['LLC', 'Inc.', 'Co.', 'Partners', 'Group', 'PC'];
  const LARGE_EMP = ['Chesapeake County Public Schools', 'Mid-Atlantic Federal Credit Union', 'Tidewater Shipbuilding Corp.', 'Patapsco Steel Works', 'Capital Region Transit Authority', 'Monocacy Valley University', 'Severn Bancorp', 'Calvert Ridge Medical Group (employees)', 'Harbor Point Hospitality Group', 'Piedmont Utilities Co.', 'Greenbrier Technology Inc.', 'Anchor Logistics Holdings', 'Blue Heron Foods', 'State Employees Benefit Pool (MD)', 'City of Richmond Employees', 'Rappahannock Health Services', 'Northfield Aerospace', 'Eastgate Retail Partners', 'Keystone Engineering Group', 'Riverbend Manufacturing', 'District Government Contractors Assn.', 'Shenandoah Dairy Cooperative'];
  const usedNames = new Set();
  const grpName = () => { for (let i = 0; i < 40; i++) { const n = `${pick(ADJ)} ${pick(NOUN)} ${pick(SUF)}`; if (!usedNames.has(n)) { usedNames.add(n); return n; } } return `${pick(ADJ)} ${pick(NOUN)} ${pick(SUF)} ${ri(2, 9)}`; };

  // ---------- Accounts (employer groups and program accounts) ----------
  const accounts = (C.ACCOUNTS = []);
  const acctsByLob = C.LOBS.map(() => []);
  const addAcct = (l, name, r, w, size) => { const a = { idx: accounts.length, id: `G${String(100200 + accounts.length * 7)}`, name, l, r, w, size }; accounts.push(a); acctsByLob[l].push(a); return a; };
  LARGE_EMP.forEach((n) => addAcct(0, n, wpick(C.REGIONS.map((x) => x.w)), 0.6 + rnd() * 3.2, 'Large'));
  for (let i = 0; i < 58; i++) addAcct(1, grpName(), wpick(C.REGIONS.map((x) => x.w)), 0.3 + rnd() * 1.4, 'Small');
  const progAcct = (l, label) => C.REGIONS.map((rg, r) => addAcct(l, `${label} — ${rg.name}`, r, rg.w, 'Program'));
  const progByLob = {};
  progByLob[2] = progAcct(2, 'Individual Marketplace'); progByLob[3] = progAcct(3, 'Medicare Advantage'); progByLob[4] = progAcct(4, 'Medicaid MCO');
  progByLob[5] = ['MD', 'DC', 'VA'].map((st) => { const regs = C.REGIONS.map((x, i) => (x.st === st ? i : -1)).filter((i) => i >= 0); return addAcct(5, `FEHB Service Benefit — ${st}`, regs[0], 1, 'Program'); });

  // ---------- Members ----------
  const members = (C.members = []);
  let mseq = 0;
  const AGE_RANGE = [[0, 17], [18, 34], [35, 49], [50, 64], [65, 92]];
  function newMember(l, sm) {
    const L = C.LOBS[l], a = wpick(L.age), ageY = ri(AGE_RANGE[a][0], AGE_RANGE[a][1]);
    let acct, r;
    if (l <= 1) { acct = acctsByLob[l][wpick(acctsByLob[l].map((x) => x.w))]; r = rnd() < 0.9 ? acct.r : wpick(C.REGIONS.map((x) => x.w)); }
    else if (l === 5) { acct = pick(progByLob[5]); const st = acct.name.slice(-2); const regs = C.REGIONS.map((x, i) => (x.st === st ? i : -1)).filter((i) => i >= 0); r = regs[wpick(regs.map((i) => C.REGIONS[i].w))]; }
    else { r = wpick(C.REGIONS.map((x) => x.w)); acct = progByLob[l][r]; }
    const risk = Math.min(6, Math.max(0.15, Math.exp(L.rsd * norm() - (L.rsd * L.rsd) / 2)));
    mseq += ri(1, 61);
    const start = MONTHS[sm].start;
    const mem = {
      idx: members.length, id: `HVH${String(412000000 + mseq * 7 + members.length).padStart(9, '0')}`, first: pick(FIRST), last: pick(LAST), sex: rnd() < (l === 3 ? 0.56 : 0.51) ? 'F' : 'M',
      l, r, a, ageY, dob: start - ageY * 365 - ri(0, 364), acct: acct.idx, plan: pick(L.plans), risk, sm, em: null, since: sm === 0 ? start - ri(0, 1500) : start,
      u: AGE_COST[a] * risk * C.REGIONS[r].cost, claims: [],
    };
    members.push(mem);
    return mem;
  }
  const active = C.LOBS.map(() => []);
  for (let m = 0; m <= C.ASOF_M; m++) {
    for (let l = 0; l < NL; l++) {
      const L = C.LOBS[l];
      if (m > 0) {
        let h = L.churn;
        if (L.id === 'MCD' && m >= 3 && m <= 11) h += 0.013;
        if (L.id === 'IND' && m === 36) h += 0.18;
        if (L.id === 'IND' && m % 12 === 0 && m < 36) h += 0.03;
        const keep = [];
        for (const mem of active[l]) { if (rnd() < h) mem.em = m - 1; else keep.push(mem); }
        active[l] = keep;
      }
      const need = Math.max(0, target(L, m) - active[l].length);
      for (let i = 0; i < need; i++) active[l].push(newMember(l, m));
    }
  }

  // normalisation so each LOB's average cost / premium matches its price list
  const sumU = new Float64Array(NL), sumP = new Float64Array(NL), sumM = new Float64Array(NL);
  const pFactor = (mem) => AGE_COST[mem.a] ** 0.85 * C.REGIONS[mem.r].rate * (mem.l === 3 ? 0.55 + 0.45 * mem.risk : 1);
  for (const mem of members) { const n = (mem.em ?? C.ASOF_M) - mem.sm + 1; sumU[mem.l] += mem.u * n; sumP[mem.l] += pFactor(mem) * n; sumM[mem.l] += n; }
  C.LOBS.forEach((L, l) => { L.nC = sumM[l] / sumU[l]; L.nP = sumM[l] / sumP[l]; });
  /** premium revenue for a member in month m (rate x age/region/risk factors x filed-rate index) */
  C.memPrem = (mem, m) => { const L = C.LOBS[mem.l]; return L.rate0 * pFactor(mem) * L.nP * rateIdx(L, m); };
  C.memActive = (mem, m) => m >= mem.sm && m <= (mem.em ?? C.ASOF_M);

  // ---------- Providers ----------
  const providers = (C.providers = []);
  const HOSP = ['Calvert Ridge Medical Center', 'Severn Valley Health System', 'Potomac Heights Hospital', 'Rappahannock Regional Health', 'Tidewater General Hospital', 'Monocacy Valley Medical Center', 'Patapsco Regional Hospital', 'Shenandoah Community Hospital', 'Chesapeake Bay Memorial', 'Capital District Medical Center', 'Piedmont University Hospital', 'Eastern Shore Regional Health', 'Allegheny Ridge Hospital', 'Harbor Point Children’s Hospital'];
  const PHYS = ['Family Physicians of', 'Orthopedic & Spine Specialists —', 'Cardiology Associates of', 'Pediatric Group of', 'Women’s Health Partners —', 'Internal Medicine Associates —', 'Oncology Partners of', 'Radiology Associates of', 'Primary Care Collaborative —', 'Gastroenterology Group of'];
  const BHP = ['Mindful Path Behavioral Health', 'Cedar Ridge Counseling', 'Harbor Recovery Center', 'Riverbend Psychiatric Associates', 'Open Door Therapy Group'];
  const OTHP = ['Chesapeake Home Health', 'Keystone DME Supply', 'Summit Imaging Center', 'Evergreen Physical Therapy', 'Bayshore Lab Services', 'Clearwater Dialysis Centers', 'Pioneer Infusion Services'];
  const RXP = ['ValuRx Pharmacy', 'CareMail Rx (mail order)', 'MedCorner Pharmacy', 'Specialty Rx Solutions', 'Neighborhood Drug Co-op', 'Capital Compounding Pharmacy'];
  let npiSeq = 1003400000;
  const luhnNPI = () => { npiSeq += ri(7, 91); return String(npiSeq); };
  const provBy = { hosp: C.REGIONS.map(() => []), phys: C.REGIONS.map(() => []), bh: C.REGIONS.map(() => []), oth: C.REGIONS.map(() => []), rx: [] };
  const addProv = (name, type, r, bucket, tin) => { const p = { idx: providers.length, id: `P${String(5000 + providers.length)}`, name, type, r, npi: luhnNPI(), tin: tin || `${ri(10, 99)}-${ri(1000000, 9999999)}`, net: rnd() < 0.94 ? 'In-network' : 'Out-of-network' }; providers.push(p); (r >= 0 ? provBy[bucket][r] : provBy[bucket]).push(p); return p; };
  HOSP.forEach((n, i) => addProv(n, 'Hospital', i % NR, 'hosp'));
  C.REGIONS.forEach((rg, r) => { addProv(`${HOSP[(r * 3 + 5) % HOSP.length]} Outpatient Campus`, 'Hospital', r, 'hosp'); });
  C.REGIONS.forEach((rg, r) => { for (let i = 0; i < 4; i++) addProv(`${PHYS[(r + i * 3) % PHYS.length]} ${rg.name.split(' ')[0]}`, 'Physician group', r, 'phys'); });
  C.REGIONS.forEach((rg, r) => { addProv(BHP[r % BHP.length] + (r > 4 ? ` — ${rg.st}` : ''), 'Behavioral health', r, 'bh'); });
  C.REGIONS.forEach((rg, r) => { addProv(`${OTHP[r % OTHP.length]}`, 'Ancillary', r, 'oth'); addProv(`${OTHP[(r + 3) % OTHP.length]} — ${rg.st}`, 'Ancillary', r, 'oth'); });
  RXP.forEach((n) => addProv(n, 'Pharmacy', -1, 'rx'));
  const provFor = (cat, r) => { const cid = C.CATS[cat].id; const pool = cid === 'RX' ? provBy.rx : cid === 'BH' ? provBy.bh[r] : cid === 'OTH' ? provBy.oth[r] : cid === 'PRO' ? provBy.phys[r] : provBy.hosp[r]; return (pool.length ? pool : providers)[Math.floor(rnd() * (pool.length || providers.length))].idx; };
  const dxList = {
    IP: [['I50.9', 'Heart failure, unspecified'], ['J18.9', 'Pneumonia, unspecified organism'], ['A41.9', 'Sepsis, unspecified'], ['O80', 'Encounter for full-term delivery'], ['M17.11', 'Primary osteoarthritis, right knee'], ['K35.80', 'Acute appendicitis'], ['I63.9', 'Cerebral infarction, unspecified'], ['N17.9', 'Acute kidney failure'], ['J44.1', 'COPD with acute exacerbation'], ['S72.001A', 'Fracture of neck of femur']],
    OP: [['K63.5', 'Colon polyp'], ['M54.5', 'Low back pain'], ['Z12.31', 'Screening mammogram'], ['H25.9', 'Age-related cataract'], ['G47.33', 'Obstructive sleep apnea'], ['N20.0', 'Kidney stone'], ['C50.911', 'Breast malignancy'], ['M75.100', 'Rotator cuff tear']],
    PRO: [['Z00.00', 'General adult medical exam'], ['E11.9', 'Type 2 diabetes mellitus'], ['I10', 'Essential hypertension'], ['J06.9', 'Acute upper respiratory infection'], ['M25.511', 'Pain in right shoulder'], ['Z23', 'Immunization encounter'], ['E78.5', 'Hyperlipidemia'], ['F41.1', 'Generalized anxiety disorder']],
    ER: [['R07.9', 'Chest pain, unspecified'], ['S61.411A', 'Laceration of right hand'], ['J20.9', 'Acute bronchitis'], ['R10.9', 'Abdominal pain'], ['S93.401A', 'Sprain of ankle'], ['N39.0', 'Urinary tract infection'], ['G43.909', 'Migraine'], ['T78.40XA', 'Allergic reaction']],
    RX: [['E11.9', 'Metformin / GLP-1 therapy'], ['I10', 'Antihypertensive therapy'], ['E78.5', 'Statin therapy'], ['F32.A', 'Antidepressant therapy'], ['J45.909', 'Inhaler therapy'], ['C61', 'Oral oncolytic therapy'], ['M06.9', 'Biologic (rheumatoid arthritis)'], ['K50.90', 'Biologic (Crohn’s disease)']],
    BH: [['F32.A', 'Depression, unspecified'], ['F41.1', 'Generalized anxiety disorder'], ['F10.20', 'Alcohol dependence'], ['F90.9', 'ADHD, unspecified'], ['F43.10', 'Post-traumatic stress disorder'], ['F31.9', 'Bipolar disorder']],
    OTH: [['G47.33', 'CPAP supplies'], ['E11.9', 'Diabetic testing supplies'], ['M17.11', 'Knee brace / mobility'], ['Z74.1', 'Home health aide visit'], ['N18.6', 'Dialysis (ESRD)'], ['Z51.11', 'Infusion therapy'], ['R26.89', 'Physical therapy']],
  };
  C.dxFor = (c) => { const list = dxList[C.CATS[c.cat].id]; return list[(c.idx * 7 + c.mem) % list.length]; };
  C.DENIALS = [['CO-197', 'Prior authorization absent', 22], ['CO-18', 'Duplicate claim / service', 14], ['CO-27', 'Coverage terminated before date of service', 13], ['CO-50', 'Not medically necessary', 12], ['CO-16', 'Claim lacks required information', 12], ['CO-242', 'Service by out-of-network provider', 8], ['CO-29', 'Timely filing limit exceeded', 7], ['CO-22', 'Coordination of benefits: other payer primary', 6], ['CO-96', 'Non-covered service', 6]];

  // ---------- Claims ----------
  const claims = (C.claims = []);
  // category weights per LOB and month: spend share x category trend x seasonality x events, normalised by the un-seasonal total.
  // Months -4..-1 pre-date the data window; they are generated for the opening membership so claims already in the pipeline on 1 Jan 2023 exist.
  const PRE = 4, calM = (m) => ((m % 12) + 12) % 12;
  const preStart = (m) => Math.round((Date.UTC(2023, m, 1) - DAY0) / 864e5);
  const mStart = (m) => (m < 0 ? preStart(m) : MONTHS[m].start);
  const span = (m) => mStart(m + 1) - mStart(m);
  const idxM = Array.from({ length: C.ASOF_M + 1 + PRE }, (_, i) => i - PRE);
  const W = C.LOBS.map((L) => idxM.map((m) => {
    const y = (m + 0.5) / 12, raw = C.CATS.map((c, i) => L.share[i] * Math.pow(1 + CAT_TREND[c.id], y)), Z = raw.reduce((a, b) => a + b, 0);
    return C.CATS.map((c, i) => { let v = raw[i] / Z * SEAS[c.id][calM(m)]; for (const e of EVENTS) if (m >= e.m0 && m <= e.m1 && e.cats.includes(c.id)) v *= e.mul; return v; });
  }));
  const SEV = C.LOBS.map((L) => C.CATS.map((c, i) => (L.share[i] * L.cost0 * 12) / L.fr[i])); // base plan-paid severity per claim
  const UNIT = C.LOBS.map((L, l) => idxM.map((m, j) => C.CATS.map((c, i) => W[l][j][i] / (SEV[l][i] * Math.pow(1 + UC, (m + 0.5) / 12) * (1 - c.pd)))));
  const UCUM = UNIT.map((rows) => rows.map((u) => { let t = 0; return { tot: u.reduce((a, b) => a + b, 0), cum: u.map((x) => (t += x)) }; }));
  const CIDX = C.LOBS.map((L) => idxM.map((m) => costIdx(L, m)));
  const DENW = C.DENIALS.map((d) => d[2]);
  for (const mem of members) {
    const L = C.LOBS[mem.l], last = mem.em ?? C.ASOF_M;
    for (let m = mem.sm === 0 ? -PRE : mem.sm; m <= last; m++) {
      const j = m + PRE, Em = L.cost0 * L.nC * mem.u * CIDX[mem.l][j], uc = UCUM[mem.l][j];
      const n = pois(Em * uc.tot);
      for (let q = 0; q < n; q++) {
        let x = rnd() * uc.tot, cat = 0; while (cat < NC - 1 && uc.cum[cat] < x) cat++;
        const CT = C.CATS[cat], svc = mStart(m) + ri(0, span(m) - 1);
        let lag = Math.ceil(CT.lag[0] + expo(CT.lag[1])); if (rnd() < 0.035) lag += ri(45, 260);
        const rec = svc + lag; if (rec > ASOF_DAY || rec < 0) continue;
        const mean = SEV[mem.l][cat] * Math.pow(1 + UC, (m + 0.5) / 12), sg = CT.sig;
        let V = Math.exp(Math.log(mean) - (sg * sg) / 2 + sg * norm()); V = Math.min(Math.max(V, CT.min), mean * (CT.id === 'RX' ? 16 : 11));
        const den = rnd() < CT.pd ? wpick(DENW) : -1;
        const auto = rnd() < CT.pa, tat = auto ? (CT.id === 'RX' ? 0 : ri(0, 1)) : Math.min(75, 2 + Math.ceil(expo(CT.tat)));
        let adj = rec + tat; const pend = adj > ASOF_DAY; if (pend) adj = null;
        const cs = Math.min(0.9, L.cs * CT.cs), P = Math.round(V), allowed = Math.round(P / (1 - cs));
        const c = { idx: 0, id: '', mem: mem.idx, l: mem.l, r: mem.r, a: mem.a, cat, prov: provFor(cat, mem.r), svc, rec, adj, auto, den, billed: Math.round(allowed * CT.bill * rr(0.85, 1.15)), allowed, cs: allowed - P, base: null, payD: null, adjs: null, R0: Math.round(P * rr(0.82, 1.06)) };
        if (!pend) {
          if (den >= 0) { c.base = 0; c.allowed = 0; c.cs = 0; }
          else {
            c.base = P; c.payD = adj + ri(1, 4);
            if (rnd() < 0.024) { const d = c.payD + ri(25, 150); if (d <= ASOF_DAY) c.adjs = [{ d, a: rnd() < 0.7 ? -Math.round(P * rr(0.08, 1)) : Math.round(P * rr(0.05, 0.35)) }]; }
          }
        }
        claims.push(c);
      }
    }
  }
  claims.sort((a, b) => a.rec - b.rec || a.svc - b.svc);
  let cseq = 0;
  claims.forEach((c, i) => { c.idx = i; c.id = `HV${String(C.dayToDate(c.rec).getUTCFullYear()).slice(2)}${String(2000000 + ++cseq * 3).padStart(8, '0')}`; members[c.mem].claims.push(i); });

  // ---------- claim helpers ----------
  const adjTo = (c, day) => { let s = 0; if (c.adjs) for (const a of c.adjs) if (a.d <= day) s += a.a; return s; };
  C.paidTo = (c, day) => (c.payD != null && c.payD <= day ? c.base : 0) + adjTo(c, day);
  C.incTo = (c, day) => (c.rec > day ? 0 : c.adj != null && c.adj <= day ? c.base + adjTo(c, day) : c.R0);
  C.osTo = (c, day) => (c.rec > day ? 0 : Math.max(0, C.incTo(c, day) - C.paidTo(c, day)));
  C.pendedAt = (c, day) => c.rec <= day && (c.adj == null || c.adj > day);
  C.claimPaidInMonth = (c, k) => { const a = MONTHS[k].start, z = mEnd(k); let s = 0; if (c.payD != null && c.payD >= a && c.payD <= z) s += c.base; if (c.adjs) for (const x of c.adjs) if (x.d >= a && x.d <= z) s += x.a; return s; };
  C.claimIncMovement = (c, k) => C.incTo(c, mEnd(k)) - (k > 0 ? C.incTo(c, mEnd(k - 1)) : 0);
  C.statusAt = (c, day) => {
    if (c.rec > day) return 'Not received';
    if (c.adj == null || c.adj > day) return 'Pended';
    if (c.den >= 0) return 'Denied';
    if (c.payD > day) return 'Approved - payment pending';
    return c.adjs && c.adjs[0].d <= day ? 'Paid - adjusted' : 'Paid';
  };
  const lastEvent = (c) => { let d = c.adj ?? ASOF_DAY; if (c.payD != null && c.payD > d) d = c.payD; if (c.adjs) for (const a of c.adjs) if (a.d > d) d = a.d; return d; };

  // received-month index and lag-completion arrays
  const NLAG = 15;
  C.NLAG = NLAG;
  const byRec = (C.byRecMonth = Array.from({ length: 48 }, () => []));
  const lagPaid = new Float64Array(NL * 48 * NLAG), lagCnt = new Float64Array(NL * 48 * NLAG);
  const lagIdx = (l, m, L) => (l * 48 + m) * NLAG + Math.min(NLAG - 1, L);

  // ---------- Cube ----------
  // one row per (month, LOB, region, age band, category); category 7 holds membership and premium
  const cells = new Array(48 * NL * NR * NA * 8);
  const ZERO = () => ({ mm: 0, prem: 0, tax: 0, paid: 0, incd: 0, paidCal: 0, incCal: 0, os: 0, nc: 0, ncInc: 0, ncl: 0, nden: 0, nauto: 0, tat: 0, n30: 0, billed: 0, allowed: 0, npend: 0 });
  function cell(m, l, r, a, c) {
    const key = ((((m * NL + l) * NR + r) * NA + a) * 8) + c;
    let x = cells[key];
    if (!x) { x = Object.assign(ZERO(), { m, l, r, a, c }); cells[key] = x; }
    return x;
  }
  for (const mem of members) {
    const L = C.LOBS[mem.l], last = mem.em ?? C.ASOF_M;
    for (let k = mem.sm; k <= last; k++) { const p = C.memPrem(mem, k), c0 = cell(k, mem.l, mem.r, mem.a, 7); c0.mm++; c0.prem += p; c0.tax += p * L.tax; }
  }
  for (const c of claims) {
    const rm = C.monthOfDay(c.rec);
    byRec[rm].push(c.idx);
    const sm = C.monthOfDay(c.svc), inWin = c.svc >= 0;
    if (inWin) lagCnt[lagIdx(c.l, sm, rm - sm)]++;
    const c0 = cell(rm, c.l, c.r, c.a, c.cat); c0.nc++; c0.ncInc += C.incTo(c, ASOF_DAY); c0.paid += C.paidTo(c, ASOF_DAY); c0.incd += C.incTo(c, ASOF_DAY);
    if (inWin && c.payD != null && c.payD <= ASOF_DAY) lagPaid[lagIdx(c.l, sm, C.monthOfDay(c.payD) - sm)] += c.base;
    if (inWin && c.adjs) for (const x of c.adjs) lagPaid[lagIdx(c.l, sm, C.monthOfDay(x.d) - sm)] += x.a;
    if (c.adj != null) {
      const fm = C.monthOfDay(c.adj), cf = cell(fm, c.l, c.r, c.a, c.cat);
      cf.ncl++; cf.tat += c.adj - c.rec; if (c.adj - c.rec <= 30) cf.n30++; if (c.auto) cf.nauto++;
      if (c.den >= 0) cf.nden++; else { cf.billed += c.billed; cf.allowed += c.allowed; }
    }
    const lastM = C.monthOfDay(lastEvent(c)), settled = c.adj != null;
    let prevInc = 0;
    for (let k = rm; k <= C.ASOF_M; k++) {
      const e = mEnd(k), inc = C.incTo(c, e), paidK = C.claimPaidInMonth(c, k), os = Math.max(0, inc - C.paidTo(c, e));
      const cc = cell(k, c.l, c.r, c.a, c.cat); cc.paidCal += paidK; cc.incCal += inc - prevInc; cc.os += os; prevInc = inc;
      if (c.adj == null || c.adj > e) cc.npend++;
      if (settled && k >= lastM) break;
    }
  }
  C.cube = cells.filter(Boolean);

  const KEYS = Object.keys(ZERO());
  /** paid / incd are on one basis: claims received in the window, valued at the as-of date, so incd = paid + pend and paid <= incd.
   *  paidCal / incCal are the calendar-month cash paid and incurred movement that the close pack reconciles to the payment register. */
  /** Aggregate the cube. f = {m0,m1,l,r,a,c} (indexes or null); by = 'm'|'l'|'r'|'a'|'c'|null.
   *  Pended reserve (os) and pended count are stocks: only the last month in the window (m1) contributes.
   *  A category filter narrows claims only; premium stays whole, so MLR reads as that category's contribution. */
  C.agg = function (f, by) {
    const out = new Map(), side = ZERO();
    for (const c of C.cube) {
      if (c.m < f.m0 || c.m > f.m1) continue;
      if (f.l != null && c.l !== f.l) continue;
      if (f.r != null && c.r !== f.r) continue;
      if (f.a != null && c.a !== f.a) continue;
      if (f.c != null && c.c !== 7 && c.c !== f.c) continue;
      let key;
      if (by === 'c') { if (c.c === 7) { side.mm += c.mm; side.prem += c.prem; side.tax += c.tax; continue; } key = c.c; } else key = by ? c[by] : 0;
      let o = out.get(key); if (!o) { o = ZERO(); out.set(key, o); }
      for (const k of KEYS) { if (k === 'os' || k === 'npend') { if (c.m === f.m1) o[k] += c[k]; } else o[k] += c[k]; }
    }
    if (by === 'c') for (let i = 0; i < NC; i++) { const o = out.get(i) || ZERO(); out.set(i, o); o.mm = side.mm; o.prem = side.prem; o.tax = side.tax; }
    for (const o of out.values()) derive(o);
    return by ? out : out.get(0) || derive(ZERO());
  };
  function derive(o) {
    o.pend = o.incd - o.paid;                                   // outstanding on the same claims: incurred = paid + outstanding
    o.nprem = o.prem - o.tax;                                   // premium net of taxes & fees (MLR denominator)
    o.mlr = o.nprem > 0 ? o.incd / o.nprem : null;              // reported-basis medical loss ratio
    o.pmlr = o.nprem > 0 ? o.paid / o.nprem : null;
    o.premPmpm = o.mm > 0 ? o.prem / o.mm : null;
    o.pmpm = o.mm > 0 ? o.incd / o.mm : null;                   // incurred PMPM
    o.paidPmpm = o.mm > 0 ? o.paid / o.mm : null;
    o.util = o.mm > 0 ? (o.nc / o.mm) * 12000 : null;           // claims per 1,000 members per year
    o.sev = o.nc > 0 ? o.ncInc / o.nc : null;                   // average incurred per received claim
    o.denRate = o.ncl > 0 ? o.nden / o.ncl : null;
    o.autoRate = o.ncl > 0 ? o.nauto / o.ncl : null;
    o.tatAvg = o.ncl > 0 ? o.tat / o.ncl : null;
    o.promptRate = o.ncl > 0 ? o.n30 / o.ncl : null;
    o.disc = o.billed > 0 ? 1 - o.allowed / o.billed : null;
    return o;
  }
  C.derive = derive;
  C.zero = ZERO;
  /** monthly series for a filter over [m0..m1] */
  C.series = function (f) {
    const m = C.agg(f, 'm'), out = [];
    for (let k = f.m0; k <= f.m1; k++) out.push(Object.assign({ m: k }, m.get(k) || derive(ZERO())));
    return out;
  };
  C.osAt = (f, k) => C.agg({ ...f, m0: k, m1: k }).os;
  C.nonNeg = (x) => Math.max(0, x);

  // ---------- derived row lists for the close pack / drill ----------
  /** Enrollment & premium roster: one line per account for the month, built from member-month records. */
  C.rosterLines = function (k, f = {}) {
    const by = new Map();
    for (const mem of members) {
      if (!C.memActive(mem, k)) continue;
      if (f.l != null && mem.l !== f.l) continue; if (f.r != null && mem.r !== f.r) continue;
      let o = by.get(mem.acct); if (!o) { const a = accounts[mem.acct]; o = { acct: a.idx, account: a.id, name: a.name, lob: C.LOBS[a.l].name, lobId: C.LOBS[a.l].id, region: C.REGIONS[a.r].name, st: C.REGIONS[a.r].st, adds: 0, terms: 0, members: 0, prem: 0, tax: 0, net: 0 }; by.set(mem.acct, o); }
      const p = C.memPrem(mem, k), L = C.LOBS[mem.l];
      o.members++; o.prem += p; o.tax += p * L.tax; o.net += p * (1 - L.tax);
      if (mem.sm === k) o.adds++; if (mem.em === k) o.terms++;
    }
    return [...by.values()].map((o) => ({ ...o, pmpm: o.members ? o.prem / o.members : 0 }));
  };
  /** Reserve at the end of month k split into pended claims and approved claims whose payment has not yet been issued. */
  C.osBreakdown = function (k) {
    const e = mEnd(k); let pended = 0, transit = 0;
    for (let m = Math.max(0, k - 6); m <= k; m++) for (const i of byRec[m]) { const c = claims[i]; if (c.rec > e) continue; if (c.adj == null || c.adj > e) pended += c.R0; else if (c.payD != null && c.payD > e) transit += c.base; }
    return { pended, transit };
  };
  /** Claims register: claims with any activity (received, adjudicated, paid or adjusted) in month k. */
  C.claimLines = function (k, f = {}) {
    const rows = [], e = mEnd(k);
    for (let m = Math.max(0, k - 10); m <= k; m++) for (const i of byRec[m]) {
      const c = claims[i];
      if (f.l != null && c.l !== f.l) continue; if (f.r != null && c.r !== f.r) continue;
      const paidM = C.claimPaidInMonth(c, k), incM = C.claimIncMovement(c, k);
      if (!paidM && !incM) continue;
      rows.push(claimRow(c, e, { paidM, incM }));
    }
    return rows;
  };
  function claimRow(c, day, extra) {
    const mem = members[c.mem], pv = providers[c.prov];
    return Object.assign({ idx: c.idx, claim: c.id, member: mem.id, mem: mem.idx, memberName: `${mem.first} ${mem.last}`, lob: C.LOBS[c.l].name, lobId: C.LOBS[c.l].id, region: C.REGIONS[c.r].name, cat: C.CATS[c.cat].short, catId: C.CATS[c.cat].id, provider: pv.name, svc: c.svc, rec: c.rec, status: C.statusAt(c, day), billed: c.billed, allowed: c.allowed, paidTD: C.paidTo(c, day), os: C.osTo(c, day), incTD: C.incTo(c, day) }, extra);
  }
  C.claimRow = claimRow;
  /** Claims inventory: pended (unadjudicated) claims at the end of month k. */
  C.inventory = function (k, f = {}) {
    const rows = [], e = mEnd(k);
    for (let m = Math.max(0, k - 6); m <= k; m++) for (const i of byRec[m]) {
      const c = claims[i];
      if (!C.pendedAt(c, e)) continue;
      if (f.l != null && c.l !== f.l) continue; if (f.r != null && c.r !== f.r) continue;
      const age = e - c.rec;
      rows.push(claimRow(c, e, { age, bucket: age <= 15 ? '0–15 days' : age <= 30 ? '16–30 days' : age <= 45 ? '31–45 days' : '46+ days', reserve: c.R0, dueBy: c.rec + 30 }));
    }
    return rows;
  };

  // ---------- completion (claims lag) triangles ----------
  const ROWS_T = 18;
  /** Paid-claims completion triangle by month of service, valued at month-end k. metric: 'paid' | 'cnt'. f.l optional LOB filter. */
  C.triangle = function (k, metric, f = {}) {
    const src = metric === 'cnt' ? lagCnt : lagPaid, m0 = Math.max(0, k - ROWS_T + 1), rows = [];
    const ls = f.l != null ? [f.l] : C.LOBS.map((_, i) => i);
    for (let m = m0; m <= k; m++) {
      const cells2 = []; let cum = 0;
      for (let d = 0; d <= Math.min(NLAG - 1, k - m); d++) { for (const l of ls) cum += src[lagIdx(l, m, d)]; cells2.push(cum); }
      rows.push({ m, label: C.mLabel(m), short: C.mShort(m), cells: cells2, age: k - m });
    }
    const ldf = [];
    for (let d = 0; d < NLAG - 1; d++) { let a = 0, b = 0; for (const r of rows) if (r.cells[d + 1] != null) { a += r.cells[d + 1]; b += r.cells[d]; } ldf.push(b > 0 ? a / b : null); }
    const cf = new Array(NLAG).fill(1);
    for (let d = NLAG - 2; d >= 0; d--) cf[d] = cf[d + 1] * (ldf[d] || 1);
    for (const r of rows) { const cur = r.cells[r.cells.length - 1], a = Math.min(NLAG - 1, r.age); r.cur = cur; r.cf = cf[a]; r.ult = cur * cf[a]; r.ibnr = r.ult - cur; r.pctComplete = 1 / cf[a]; }
    return { rows, ldf, cf, valDay: mEnd(k), maxLag: NLAG - 1 };
  };
  /** Completed-basis (IBNR-adjusted) claims and MLR by LOB over the 12 service months ending at k-3 (three-month run-out). */
  C.completedMLR = function (k) {
    const end = k - 3, start = end - 11, out = [];
    const tri = {}; C.LOBS.forEach((_, l) => (tri[l] = C.triangle(k, 'paid', { l })));
    const all = C.triangle(k, 'paid', {});
    for (let l = 0; l <= NL; l++) {
      let paid = 0, ult = 0; const T = l === NL ? all : tri[l];
      for (const r of T.rows) if (r.m >= start && r.m <= end) { paid += r.cur; ult += r.ult; }
      const a = C.agg({ m0: start, m1: end, l: l === NL ? null : l });
      const L = l === NL ? null : C.LOBS[l], min = L ? L.min : null, mlr = a.nprem > 0 ? ult / a.nprem : null;
      const rebate = L && mlr != null ? Math.max(0, (min - mlr) * a.nprem) : 0;
      out.push({ l, id: L ? L.id : 'ALL', name: L ? L.name : 'All lines', min, nprem: a.nprem, paid, ult, ibnr: ult - paid, mlr, rep: a.mlr, rebate, members: a.mm / 12 });
    }
    return { start, end, rows: out };
  };

  // portfolio totals for counts used by the pipeline module
  let payCount = 0; for (const c of claims) { if (c.payD != null && c.payD <= ASOF_DAY) payCount++; if (c.adjs) payCount += c.adjs.length; }
  C.counts = { members: members.length, claims: claims.length, payments: payCount, memberMonths: C.cube.reduce((a, c) => a + c.mm, 0), providers: providers.length, accounts: accounts.length };
})();
