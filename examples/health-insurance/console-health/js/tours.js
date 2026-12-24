/* Claims360 Health console - Guided tours: per-page walkthroughs and role-based paths. */
(function () {
  const C = globalThis.C360, O = C.ops, U = globalThis.UI, App = U.App, esc = U.esc;
  const failedRun = `RUN-${C.isoDay(O.TODAY - 13).replace(/-/g, '')}-0200`;
  const latestKey = C.mKey(C.ASOF_M);
  const S = (sel, title, body, text, route) => ({ sel, title, body, text, route });

  // ---------- per-page tours ----------
  const PAGE = {
    overview: ['Platform overview', [
      S('.big-status', 'One verdict for the whole platform', 'Status of the latest run, when data last refreshed, the reporting month, records processed and rejected, and the data-quality score.'),
      S('.grid.g5', 'Headline KPIs', 'Premium revenue, member months, paid and incurred claims and medical loss ratio for the latest month, with change versus last month and last year. Click a tile to open that month’s close pack.'),
      S('.grid.g5 + .grid.g5', 'Claims operations', 'Claims received, auto-adjudication, denial rate, turnaround and the pended inventory. These move before MLR does.'),
      S('.card', 'Latest pipeline run', 'Every stage of the last run. Click a stage to see rows in and out, rejects and logs.', 'Latest pipeline run'),
      S('.card', 'Attention', 'Open warnings from the pipeline, data-quality rules, MLR triggers and the claims inventory. Each one links to the detail behind it.', 'Attention'),
      S('.card', 'Run history', 'Thirty days of runs. Bar height is duration, colour and symbol show the outcome. Click a bar to open that run.', 'Run history'),
      S('.card', 'MLR trend', 'Monthly reported MLR against the 82–88% band. Click a point to open that month’s close pack.', 'Medical loss ratio — 24 months'),
    ]],
    pipeline: ['Pipeline monitor', [
      S('.grid.g5', 'Operational KPIs', 'Run counts, success rate, median duration, volume and time to recover over the last 30 days.'),
      S('.stagebar', 'Stage strip', 'Each box is one stage of the selected run. Green is success, amber warning, red failed, grey skipped. Click one for detail.'),
      S('.card', 'Stage timeline', 'A Gantt view showing which stages ran in parallel and where the time went.', 'Stage timeline'),
      S('.grid.g21 > .card:nth-child(2)', 'Stage detail', 'Rows in, rows out, rejected records and any error message for the selected stage, with a link to its place in the lineage.'),
      S('.card', 'Row flow', 'Where records were kept or dropped from landing to model.', 'Row flow through the run'),
      S('.card', 'Run log', 'Time-stamped log lines for the run, with warnings and errors highlighted.', 'Run log'),
      S('#b-run', 'Run the pipeline', 'Starts a run and shows each stage executing in turn.'),
    ]],
    quality: ['Data quality', [
      S('.tabs', 'Four views', 'Scorecard, the rule catalogue, rejected records, and reconciliation to finance and the payment register.'),
      S('.grid.g4', 'Score and counts', 'Severity-weighted quality score, rules passing, records rejected or quarantined, and the premium variance against the ledger.'),
      S('.card', 'Failure rate by dimension', 'Completeness, uniqueness, validity, consistency, timeliness, reasonableness, reconciliation and schema. Click a bar to see its rules.', 'Failure rate by dimension'),
      S('.card', 'Score trend', 'Quality score for each of the last 30 runs. Click a point to open that run.', 'Quality score — last 30 runs'),
      S('.card', 'Rules needing attention', 'Warnings first, then the largest failure counts. Click one to see its SQL and failing records.', 'Rules needing attention'),
    ]],
    'quality/rules': ['Rule catalogue', [
      S('.search', 'Find a rule', 'Filter by rule ID, entity, dimension or description.'),
      S('th[data-sort]', 'Sort any column', 'Click a heading to sort, for example by number of failed records.'),
      S('tbody tr', 'Open a rule', 'Click a row to see the rule’s SQL, failures per run and the records that failed.'),
    ]],
    'quality/rejected': ['Rejected records', [
      S('.search', 'Search records', 'Search by record ID, key, reason, owner or status.'),
      S('tbody tr', 'Open a record', 'See the rule broken, source file and row, owner, age and downstream impact. PHI fields are masked.'),
      S('[data-csv]', 'Export', 'Download the current list as CSV for the data owners.'),
    ]],
    'quality/recon': ['Reconciliation', [
      S('.grid.g4', 'Latest variances', 'Premium and paid-claims variances for the latest month against their tolerances.'),
      S('.card', 'Premium reconciliation', 'Finance ledger against warehouse by month. Breaches show an explanation. Click a month to open its close pack.', 'Premium reconciliation'),
    ]],
    'lineage/graph': ['Data lineage', [
      S('.tabs', 'Three lenses', 'The asset graph, metric lineage that follows each KPI field by field, and an asset catalogue.'),
      S('.lineage-wrap', 'Source to report', 'Every asset from source systems to Power BI. Click one to highlight upstream sources in orange and downstream impact in blue.'),
      S('.row', 'Quick starts', 'Jump straight to common questions, such as tracing the Power BI report back to its sources.'),
    ]],
    'lineage/metric': ['Metric lineage', [
      S('.tabs', 'Pick a metric', 'Premium revenue, member months, paid, incurred, MLR, and completion factor.'),
      S('.steps', 'Field-level path', 'Each step names the table and field the number passes through, from source system to the Power BI measure.'),
      S('.card', 'Where to look next', 'Highlight the path on the graph, open the close pack, read the definition or check reconciliation.', 'Where to look next'),
    ]],
    'lineage/catalog': ['Asset catalogue', [
      S('.card', 'Every asset', 'Owner, row count, number of upstream and downstream dependencies and health. Click one to trace it.', 'Asset catalogue'),
    ]],
    reporting: ['Monthly close pack', [
      S('select.search', 'Choose a month', 'Open any reporting month back to January 2024.'),
      S('.tabs', 'Report sections', 'Summary, the enrollment & premium roster, the claims register, the claims inventory, lag triangles with IBNR, MLR and rebate tests, and versions and controls.'),
      S('.grid.g5', 'KPIs', 'Premium revenue, member months, paid, incurred and MLR for the month, against last month and last year.'),
      S('.card', 'Report lifecycle', 'Where this pack is: generated, quality gate, reconciled, approved, released.', 'Report lifecycle'),
      S('.card', 'Premium vs claims', 'Premium revenue against incurred claims for 13 months. Click a point to move to that month.', 'Premium revenue vs incurred claims'),
      S('.card', 'Close pack by segment', 'Switch between line of business, region, age band and service category. Click a row to explore that segment in portfolio analytics.', 'Close pack by'),
      S('[data-csv="prem"]', 'Export', 'Download the roster or claims register as CSV.'),
    ]],
    'reporting/roster': ['Enrollment & premium roster', [
      S('.search', 'Find an account', 'Search group or program, line of business, region or state.'),
      S('tfoot', 'Totals tie out', 'Totals match premium revenue on the summary tab.'),
      S('tbody tr', 'Explore a line', 'Open portfolio analytics filtered to that account’s line of business and region.'),
    ]],
    'reporting/claims': ['Claims register', [
      S('.search', 'Find a claim', 'Search claim, member, category, provider or status.'),
      S('tfoot', 'Totals tie out', 'Paid and incurred movement match the summary tab.'),
      S('tbody tr', 'Open a claim', 'See the claim’s timeline, prompt-pay clock and development.'),
    ]],
    'reporting/inventory': ['Claims inventory', [
      S('.grid.g5', 'Inventory totals', 'Pended claims, reserve, average age, claims past 30 days and the estimated prompt-pay interest.'),
      S('.card', 'Inventory by age', 'Claims pended at month-end by age. Beyond 30 days breaches the clean-claim standard.', 'Inventory by age'),
      S('.card', 'Denials', 'The top denial reasons for the month, with claim counts.', 'Denials in'),
      S('.chips', 'Filter by line', 'Narrow the inventory to one line of business.'),
      S('tbody tr', 'Open a claim', 'See why it is pended and how long it has to run.'),
    ]],
    'reporting/triangles': ['Claims lag & IBNR', [
      S('.row', 'Choose the measure', 'Cumulative paid or claims received. Export the triangle as CSV.'),
      S('.card', 'Lag triangle', 'Rows are months of service, columns are months after service. Shaded cells are the latest diagonal.', 'Claims lag triangle'),
      S('.card', 'Completion factors', 'How much each month’s cumulative grows on the previous one, and the factor that converts paid-to-date to ultimate.', 'Age-to-age factors'),
      S('.card', 'IBNR estimate', 'Paid, percent complete, estimated ultimate and IBNR for each service month.', 'IBNR estimate'),
    ]],
    'reporting/mlr': ['MLR & rebates', [
      S('.grid.g4', 'Headline', 'Completed MLR for all lines, reported MLR for the same period, IBNR and the estimated rebate liability.'),
      S('.card', 'MLR vs the floor', 'Bars show completed MLR by line against its federal minimum. Red means a rebate is due.', 'Completed MLR by line'),
      S('.card', 'How the test works', 'The five steps from paid claims to rebate.', 'How the test works'),
      S('.card', 'Line-by-line table', 'Members, adjusted premium, paid, IBNR, ultimate, MLRs, cushion and rebate for each line.', 'MLR and rebate by line'),
    ]],
    'reporting/versions': ['Versions & controls', [
      S('.card', 'Versions', 'Every generated version with its hash and the reason for regeneration.', 'Report versions'),
      S('.card', 'Sign-off', 'Preparer, reviewer and approver for the four-eyes control.', 'Sign-off'),
      S('.card', 'Pack contents', 'The roster, claims register, inventory, triangles and MLR tests are issued together under one version and hash.', 'Pack contents'),
      S('.card', 'Pre-submission checks', 'Checks computed live from the pack lines, such as ties to the warehouse, the reserve tie-out and prompt-pay.', 'Pre-submission checks'),
    ]],
    analytics: ['Portfolio analytics', [
      S('.chips', 'Period and filters', 'Pick a period. Filters you add by clicking appear here as chips; remove one to widen the view.'),
      S('.ph select', 'Metric', 'Change what the breakdown charts rank by: MLR, premium, incurred, PMPM, utilization or cost per claim.'),
      S('.page > div[style*="repeat(7"]', 'KPIs for the selection', 'Premium, claims, MLR, PMPM, utilization and cost per claim for the current filters, compared with the previous period.'),
      S('.card', 'Premium and MLR trend', 'Monthly trend for the selection. Click a month to open its close pack.', 'Premium revenue vs incurred claims'),
      S('.card', 'Breakdown by region', 'Click a bar to filter the whole page to that region. Repeat for line, age band or category.', 'by region'),
      S('.card', 'Heatmap', 'MLR by line of business against region. Click a cell to filter on both.', 'MLR heatmap'),
      S('.card', 'Drill-through', 'The claims and members behind the numbers. Click a row to open it.', 'Drill-through detail'),
    ]],
    learn: ['Learn the console', [
      S('.tabs', 'Four sections', 'A visual guide for every page, worked concepts, a glossary, and the console manager’s checklists and runbooks.'),
      S('.chips', 'Pick a page', 'Choose the console page whose visuals you want explained.'),
      S('.card.vis', 'One visual explained', 'Each card says what the visual shows, how it is calculated, how to read it and what you do about it.'),
    ]],
    'learn/concepts': ['Concepts', [
      S('.card', 'The big picture', 'How data flows from source systems to reports, with a pointer to where each step is in the console.', 'The big picture'),
      S('.card', 'Worked examples', 'Each concept uses live figures from the platform, so you can match them to what you see on screen.', 'Member months and premium'),
    ]],
    'learn/glossary': ['Glossary', [
      S('.search', 'Search the glossary', 'Find a term, area or part of a definition.'),
      S('tbody tr', 'See it in the console', 'The last column links to where the term appears.'),
    ]],
    'learn/role': ['Running the console', [
      S('.card', 'Daily checklist', 'Tick items off as you go. Progress is saved in this browser.', 'Daily'),
      S('.card', 'Runbooks', 'What to do when a run fails, a file is late, a rule warns, a reconciliation breaks or claims age past 30 days.', 'Runbooks'),
      S('.card', 'Thresholds', 'The numbers behind every colour and alert.', 'Thresholds and service levels'),
    ]],
    governance: ['Audit & governance', [
      S('.tabs', 'Governance areas', 'Controls, the report register, the run audit log, business definitions and the data dictionary.'),
      S('.card', 'Evidence on screen', 'Each table carries owner, date and result, and can be exported.'),
    ]],
  };

  // ---------- role paths ----------
  const R = (route) => (title, body, sel, text) => S(sel, title, body, text, route);
  const ROLES = {
    actuarial: { icon: '◔', name: 'Actuarial / finance analyst', blurb: 'Find what is driving MLR and trace it to a claim.', steps: [
      R('#/overview')('Start with the headline numbers', 'Premium, claims and MLR for the latest month, with movement against last month and last year.', '.grid.g5'),
      R('#/analytics')('Slice the portfolio', 'Choose a period and filters here. Everything on the page responds.', '.chips'),
      R('#/analytics?lob=MA')('Filter to a line of business', 'Medicare Advantage is filtered. Compare it with the other lines in the first chart.', '.card', 'MLR by line of business'),
      R('#/analytics?lob=MA')('Find the drivers', 'Regions ranked by MLR within this line. Click one to narrow further.', '.card', 'by region'),
      R('#/analytics?lob=MA')('Spot hot spots', 'Line against region. Dark red cells are where MLR is furthest above 85%.', '.card', 'MLR heatmap'),
      R('#/analytics?lob=MA')('Go down to the claim', 'Claims and members behind the numbers. Click a row to open the claim timeline.', '.card', 'Drill-through detail'),
      R(`#/reporting/${latestKey}?tab=triangles`)('See how claims complete', 'The lag triangle shows how a service month’s cost arrives. The latest two months are immature, so their IBNR is a rough guide.', '.card', 'Claims lag triangle'),
      R(`#/reporting/${latestKey}?tab=mlr`)('Test against the floor', 'Completed MLR by line against the federal minimum, with the rebate estimate.', '.card', 'Completed MLR by line'),
      R('#/governance/definitions')('Know the definitions', 'Each measure is defined once, with its formula and a link to its lineage.', '.grid.g2'),
    ] },
    operations: { icon: '⇉', name: 'Data & operations', blurb: 'Monitor runs, investigate a failure and see what it affects.', steps: [
      R('#/overview')('Start with what needs attention', 'Pipeline warnings, quality rules, MLR triggers and aging claims in one list.', '.card', 'Attention'),
      R(`#/pipeline/run/${failedRun}`)('Open a failed run', 'A schema change in the PBM pharmacy file was caught at the quality gate. Later stages were skipped, not run on bad data.', '.stagebar'),
      R(`#/pipeline/run/${failedRun}?stage=dq`)('See why it stopped', 'Status, message and row counts for the failing stage, with a link into the lineage.', '.card', 'Data-quality gate'),
      R('#/quality/rules?d=rule:DQ-014')('Drill into a rule', 'The rule’s SQL, failures per run and the claims held because the member was not eligible on the date of service.', '.drawer'),
      R('#/lineage/graph?n=fct_snap&mode=down')('Check the blast radius', 'If this table fails, everything in blue is affected, including the close pack and Power BI.', '.lineage-wrap'),
      R('#/pipeline')('Run it yourself', 'Start a run and watch each stage execute.', '#b-run'),
    ] },
    manager: { icon: '☰', name: 'Console manager', blurb: 'The daily, weekly and month-end routine for running the platform.', steps: [
      R('#/overview')('Start every day here', 'The health banner tells you whether the last run succeeded and whether anything needs you.', '.big-status'),
      R('#/pipeline')('Check the latest run', 'Open any stage that is not green and read its message.', '.stagebar'),
      R('#/quality')('Work the warnings', 'Rules in warning need an owner and a date.', '.card', 'Rules needing attention'),
      R('#/quality/rejected')('Clear the quarantine queue', 'Chase owners of records that have been waiting more than 14 days.', '.search'),
      R(`#/reporting/${latestKey}?tab=inventory`)('Watch the clock', 'Pended claims past 30 days breach prompt-pay rules and accrue interest.', '.card', 'Inventory by age'),
      R('#/quality/recon')('Reconcile before you report', 'No pack is approved while a month is in unexplained breach.', '.card', 'Premium reconciliation'),
      R(`#/reporting/${latestKey}?tab=versions`)('Month-end: check the pack', 'All checks must pass, and the approver must not be the preparer.', '.card', 'Pre-submission checks'),
      R('#/learn/role')('Use the checklists and runbooks', 'Your routine, the failure playbooks and the thresholds are all here.', '.card', 'Daily'),
    ] },
    compliance: { icon: '⚖', name: 'Compliance & audit', blurb: 'Show control evidence, version history, PHI safeguards and traceability.', steps: [
      R('#/governance/controls')('Controls and evidence', 'Each control has an owner, frequency, last execution and result, including PHI access review and de-identification.', '.card', 'Control register'),
      R('#/governance/register')('Report register', 'Every version of each monthly pack, with row count and SHA-256 hash for tamper evidence.', '.card', 'Report pack register'),
      R(`#/reporting/${latestKey}?tab=versions`)('Pre-submission checks', 'Tie-outs and reasonableness checks computed from the lines themselves.', '.card', 'Pre-submission checks'),
      R(`#/reporting/${latestKey}?tab=mlr`)('Rebate testing', 'Completed MLR against the federal minimums by line.', '.card', 'MLR and rebate by line'),
      R(`#/reporting/${latestKey}?tab=inventory`)('Prompt-pay', 'Pended claims and their 30-day due dates.', '.card', 'Inventory by age'),
      R('#/quality/recon')('Reconciliation', 'Finance ledger and payment register against the warehouse by month, with explanations for every variance.', '.card', 'Premium reconciliation'),
      R('#/governance/runlog')('Run audit log', 'Every pipeline execution: who or what ran it, when, and the result.', '.card', 'Run audit log'),
      R('#/lineage/metric/mlr')('Trace a number to source', 'MLR followed field by field from source system to Power BI measure.', '.steps'),
      R('#/governance/dictionary')('Data dictionary', 'Every field with type, source, owner and validation rule.', '.card', 'Data dictionary'),
    ] },
  };

  // ---------- helpers ----------
  const pageKey = (ctx) => {
    const sub = ctx.sub.split('/')[0];
    const k = ctx.view === 'reporting' ? 'reporting' + (ctx.q.tab && ctx.q.tab !== 'summary' ? '/' + ctx.q.tab : '') : ctx.view + (sub ? '/' + sub : '');
    return PAGE[k] ? k : PAGE[ctx.view + '/graph'] && ctx.view === 'lineage' ? 'lineage/graph' : ctx.view;
  };
  const doneSet = () => { try { return new Set(JSON.parse(localStorage.getItem('c360h-tours') || '[]')); } catch (_) { return new Set(); } };
  const markDone = (id) => { try { const s = doneSet(); s.add(id); localStorage.setItem('c360h-tours', JSON.stringify([...s])); } catch (_) {} };

  function find(st) {
    let els = [...document.querySelectorAll(st.sel)];
    if (st.text) els = els.filter((e) => ((e.querySelector('h3,.l') || e).textContent || '').includes(st.text));
    return els[0] || null;
  }
  const box = () => { let b = document.getElementById('tour'); if (!b) { b = document.createElement('div'); b.id = 'tour'; document.body.appendChild(b); } return b; };

  // ---------- engine ----------
  App.tour = null; App._tours = { PAGE, ROLES, find, pageKey };
  App.startTour = function (kind, id) {
    const def = kind === 'page' ? { title: PAGE[id][0], steps: PAGE[id][1] } : { title: ROLES[id].name, steps: ROLES[id].steps };
    App.tour = { kind, id, title: def.title, steps: def.steps, i: 0 };
    App.guide = false; App.guideRender();
    go();
  };
  function endTour(done) { if (done && App.tour && App.tour.kind === 'role') markDone(App.tour.id); if (done && App.tour && App.tour.kind === 'page') markDone('page:' + App.tour.id); App.tour = null; box().innerHTML = ''; }
  function go() {
    const t = App.tour; if (!t) return; const st = t.steps[t.i];
    if (st.route && App.parse().hash !== st.route) { location.hash = st.route; return; }
    place();
  }
  function place() {
    const t = App.tour; if (!t) return; const st = t.steps[t.i], el = find(st), b = box();
    const last = t.i === t.steps.length - 1;
    let spot = '', r = null;
    if (el) {
      el.style.scrollMarginTop = '84px'; el.style.scrollMarginBottom = '24px';
      const h = el.getBoundingClientRect().height;
      el.scrollIntoView({ block: h > innerHeight * 0.65 ? 'start' : 'center', inline: 'nearest' });
      r = el.getBoundingClientRect();
      const x = Math.max(4, r.left - 6), y = Math.max(4, r.top - 6), w = Math.min(innerWidth - 8, r.right + 6) - x, hh = Math.min(innerHeight - 8, r.bottom + 6) - y;
      spot = `<div class="t-spot" style="left:${x}px;top:${y}px;width:${w}px;height:${hh}px"></div>`;
    } else spot = '<div class="t-spot" style="left:50%;top:50%;width:0;height:0"></div>';
    const dots = `<div class="t-dots">${t.steps.map((_, i) => `<i class="${i <= t.i ? 'on' : ''}"></i>`).join('')}</div>`;
    b.innerHTML = `<div class="t-back" data-tour-end="0"></div>${spot}<div class="t-pop" role="dialog" aria-label="${esc(t.title)} tour"><div class="t-meta"><span>${esc(t.title)}</span><span>Step ${t.i + 1} of ${t.steps.length}</span></div>${dots}<h4>${esc(st.title)}</h4><p>${esc(st.body)}</p><div class="t-act"><button class="btn sm" data-tour-end="0">Exit</button><span class="sp"></span>${t.i ? '<button class="btn sm" data-tour-prev>Back</button>' : ''}<button class="btn sm pri" data-tour-next>${last ? 'Finish' : 'Next'}</button></div></div>`;
    const pop = b.querySelector('.t-pop'), pr = pop.getBoundingClientRect(); let px, py;
    if (r) {
      px = Math.min(Math.max(12, r.left), innerWidth - pr.width - 12);
      if (r.bottom + pr.height + 16 < innerHeight) py = r.bottom + 14;
      else if (r.top - pr.height - 16 > 0) py = r.top - pr.height - 14;
      else { // tall target: dock the popover at the bottom and shrink the spotlight above it
        py = Math.max(12, innerHeight - pr.height - 16); px = Math.min(Math.max(12, r.left), innerWidth - pr.width - 12);
        const sp = b.querySelector('.t-spot'), top = parseFloat(sp.style.top); sp.style.height = Math.max(40, py - 12 - top) + 'px';
      }
    } else { px = (innerWidth - pr.width) / 2; py = (innerHeight - pr.height) / 2; }
    pop.style.left = px + 'px'; pop.style.top = py + 'px';
  }
  App.afterRender = function () {
    const t = App.tour; if (!t) return;
    if (t.kind === 'page' && pageKey(App.ctx) !== t.id) { endTour(false); return; }
    const st = t.steps[t.i];
    if (st.route && App.parse().hash !== st.route) { endTour(false); return; } // user navigated away mid-tour
    requestAnimationFrame(place);
  };
  addEventListener('resize', () => App.tour && place());
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-tour-next]')) { e.stopPropagation(); const T = App.tour; if (T.i >= T.steps.length - 1) { endTour(true); return; } T.i++; go(); return; }
    if (t.closest('[data-tour-prev]')) { e.stopPropagation(); App.tour.i--; go(); return; }
    if (t.closest('[data-tour-end]')) { e.stopPropagation(); endTour(false); return; }
    const sp = t.closest('[data-tour-start]'); if (sp) { const [k, id] = sp.dataset.tourStart.split(':'); App.startTour(k, id); return; }
    if (t.closest('[data-about]')) { aboutOpen(); return; }
    if (t.closest('[data-about-close]') && (!t.closest('.modal') || t.closest('button[data-about-close]'))) { aboutClose(); }
  }, true);
  document.addEventListener('keydown', (e) => {
    if (!App.tour) return;
    if (e.key === 'Escape') { e.stopPropagation(); endTour(false); }
    else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); const T = App.tour; if (T.i >= T.steps.length - 1) endTour(true); else { T.i++; go(); } }
    else if (e.key === 'ArrowLeft' && App.tour.i) { App.tour.i--; go(); }
  }, true);

  // ---------- guided-tour panel ----------
  App.guideRender = function () {
    const el = document.getElementById('guide'); if (!el) return;
    if (!App.guide) { el.innerHTML = ''; return; }
    const done = doneSet(), key = pageKey(App.ctx || App.parse()), pg = PAGE[key];
    el.innerHTML = `<div class="guide"><div class="card"><h3>Guided tour <span class="sp"></span><button class="btn sm" data-gx aria-label="Close">✕</button></h3><div class="sub">Learn what each part of Claims360 Health does.</div>
      <h5>This page</h5>
      ${pg ? `<button class="opt" data-tour-start="page:${key}"><div class="ic">◎</div><div><b>Tour ${esc(pg[0])}</b><span>${pg[1].length} steps · highlights the key parts of this screen</span></div>${done.has('page:' + key) ? '<div class="done">✓ Seen</div>' : ''}</button>` : '<div class="muted" style="font-size:12.5px">No tour for this page.</div>'}
      <h5>Choose your path</h5>
      ${Object.entries(ROLES).map(([id, r]) => `<button class="opt" data-tour-start="role:${id}"><div class="ic">${r.icon}</div><div><b>${esc(r.name)}</b><span>${esc(r.blurb)} · ${r.steps.length} steps</span></div>${done.has(id) ? '<div class="done">✓ Completed</div>' : ''}</button>`).join('')}
      </div></div>`;
  };

  // ---------- about ----------
  function aboutOpen() {
    let m = document.getElementById('about'); if (!m) { m = document.createElement('div'); m.id = 'about'; document.body.appendChild(m); }
    m.innerHTML = `<div class="modal-bg" data-about-close><div class="modal" role="dialog" aria-label="About Claims360 Health" onclick="event.stopPropagation()"><h2>Claims360 Health</h2><div class="muted">Version 3.1.0 · released 5 Oct 2026</div>
      <p style="margin:14px 0">Health-plan claims and premium data platform for Harborview Health Plan: ingestion (834 enrollment, billing, 837/835 claims, PBM), data quality, a standardised model, the monthly close pack (enrollment & premium roster, claims register, claims inventory, lag triangles with IBNR, MLR and rebate tests), analytics and operational monitoring in one place.</p>
      <dl class="kv"><dt>Warehouse</dt><dd>PostgreSQL 16</dd><dt>Reporting</dt><dd>Power BI</dd><dt>Reporting basis</dt><dd>Reported, excluding IBNR (completed basis on the MLR tab)</dd><dt>Data cut-off</dt><dd>30 Sep 2026</dd></dl>
      <p class="muted" style="font-size:12.5px">Harborview Health Plan is a fictional regional plan serving Maryland, DC and Virginia. All members, providers and figures are synthetic and illustrative.</p>
      <div style="text-align:right"><button class="btn pri" data-about-close>Close</button></div></div></div>`;
  }
  function aboutClose() { const m = document.getElementById('about'); if (m) m.remove(); }
})();
