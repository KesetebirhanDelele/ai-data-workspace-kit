/* Preview engine guided tour: a Next / Back walkthrough of the whole preview, with a spotlight on each part.
 * Adapted from the Claims360 Health console tours. Do not edit per kit.
 * A kit defines its tour in KIT.tour = { title, intro, steps: [{ page, q?, sel?, text?, title, body }] }.
 *   page: page id to open; q: optional query (e.g. { d: 'rule:DQ-06' } opens a drawer); sel: CSS selector to highlight;
 *   text: only highlight an element whose heading contains this text; body may use {{metric:...}} placeholders.
 * Without KIT.tour, a default tour is built: one step per page, using the page's title and intro. */
(function () {
  const E = globalThis.ENGINE, U = globalThis.UI, App = U.App, esc = U.esc;
  const K = () => globalThis.KIT;
  const key = () => 'kit-tour-seen-' + (K().meta.company || 'kit').replace(/\W+/g, '-').toLowerCase();

  const TYPE_TEXT = {
    overview: 'The first screen of the day: platform status, the headline numbers with their change, and what needs attention.',
    dashboard: 'A report page. Change the period and filters at the top; click a bar to filter the whole page.',
    pipeline: 'The pipeline monitor: every scheduled run, each stage, and the log. Press "Run pipeline" to watch one run.',
    quality: 'Data quality rules checked against the data. Click a rule to see the rows that fail it.',
    lineage: 'Where every table and report gets its data. Click a box to trace it upstream and downstream.',
    semantic: 'The model behind the dashboards: tables, relationships and every measure with its formula.',
    model: 'A predictive model built on the same data, with how well it performs.',
    feeds: 'The files that arrive each day: how many rows, whether they look normal, and what each layer kept or removed.',
    access: 'Who can see what, written as code, and the tests that sign in as each user to prove it.',
    release: 'How a change reaches production: the checks every change must pass, and what is running in each environment.',
    tuning: 'Slow queries made fast: what each version reads, side by side.',
    explorer: 'The tables themselves, with a column dictionary. This is the data your real build loads.',
    metrics: 'Every number defined once: formula, basis and the trap to avoid.',
    checks: 'The checks that prove the data hangs together, and the answer key your real build must match.',
    learn: 'Reading material for your first weeks in the role.',
    glossary: 'The words you will hear in meetings, explained.',
    quiz: 'Check you can explain the numbers, not just find them.',
  };

  function steps() {
    const T = K().tour;
    if (T && T.steps && T.steps.length) return T.steps;
    const s = [];
    for (const p of K().pages) {
      if (p.hidden) continue;
      if (['learn', 'glossary', 'quiz'].includes(p.type) && s.some((x) => x._learn)) continue; // one stop for the reading pages
      s.push({ page: p.id, sel: '.ph', title: ['learn', 'glossary', 'quiz'].includes(p.type) ? 'Reading, glossary and quiz' : p.title, body: (p.intro ? p.intro.replace(/<[^>]+>/g, '') + ' ' : '') + (TYPE_TEXT[p.type] || ''), _learn: ['learn', 'glossary', 'quiz'].includes(p.type) });
    }
    return s;
  }
  const box = () => { let b = document.getElementById('tour'); if (!b) { b = document.createElement('div'); b.id = 'tour'; document.body.appendChild(b); } return b; };
  const markSeen = () => { try { localStorage.setItem(key(), '1'); } catch (_) {} };
  const seen = () => { try { return localStorage.getItem(key()) === '1'; } catch (_) { return false; } };

  function find(st) {
    if (!st.sel) return null;
    let els = [...document.querySelectorAll(st.sel)];
    if (st.text) els = els.filter((e) => { const h = e.querySelector('h1,h2,h3'); return !!h && h.textContent.includes(st.text); });
    return els[0] || null;
  }
  const route = (st) => App.hash(st.page, st.sub || '', st.q || {});

  App.tour = null;
  App.startTour = function () {
    closeWelcome();
    App.tour = { steps: steps(), i: 0 };
    go();
  };
  function endTour(done) {
    App.tour = null; box().innerHTML = ''; markSeen();
    if (done) finish();
  }
  function go() {
    const t = App.tour; if (!t) return; const st = t.steps[t.i];
    if (App.parse().hash !== route(st)) { App._tourNav = true; location.hash = route(st); return; }
    setTimeout(place, 30);
  }
  function place() {
    const t = App.tour; if (!t) return;
    const st = t.steps[t.i], el = find(st), b = box(), last = t.i === t.steps.length - 1;
    let spot, r = null;
    if (el) {
      el.style.scrollMarginTop = '84px';
      el.scrollIntoView({ block: el.getBoundingClientRect().height > innerHeight * 0.6 ? 'start' : 'center' });
      r = el.getBoundingClientRect();
      const x = Math.max(4, r.left - 6), y = Math.max(4, r.top - 6), w = Math.min(innerWidth - 8, r.right + 6) - x, h = Math.min(innerHeight - 8, r.bottom + 6) - y;
      spot = `<div class="t-spot" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>`;
    } else spot = '<div class="t-spot" style="left:50%;top:50%;width:0;height:0"></div>';
    const dots = `<div class="t-dots">${t.steps.map((_, i) => `<i class="${i <= t.i ? 'on' : ''}"></i>`).join('')}</div>`;
    b.innerHTML = `<div class="t-back"></div>${spot}<div class="t-pop" role="dialog" aria-label="Guided tour"><div class="t-meta"><span>${esc((K().tour || {}).title || 'Guided tour')}</span><span>Step ${t.i + 1} of ${t.steps.length}</span></div>${dots}<h4>${esc(st.title)}</h4><p>${App.live ? App.live(st.body) : esc(st.body)}</p><div class="t-act"><button class="btn sm" data-tour-end>Exit</button><span class="sp"></span>${t.i ? '<button class="btn sm" data-tour-prev>Back</button>' : ''}<button class="btn sm pri" data-tour-next>${last ? 'Finish' : 'Next ›'}</button></div></div>`;
    const pop = b.querySelector('.t-pop'), pr = pop.getBoundingClientRect(); let px, py;
    if (r) {
      px = Math.min(Math.max(12, r.left), innerWidth - pr.width - 12);
      if (r.bottom + pr.height + 16 < innerHeight) py = r.bottom + 14;
      else if (r.top - pr.height - 16 > 0) py = r.top - pr.height - 14;
      else { py = Math.max(12, innerHeight - pr.height - 16); const sp = b.querySelector('.t-spot'); sp.style.height = Math.max(40, py - 12 - parseFloat(sp.style.top)) + 'px'; }
    } else { px = (innerWidth - pr.width) / 2; py = (innerHeight - pr.height) / 2; }
    pop.style.left = px + 'px'; pop.style.top = py + 'px';
  }
  App.afterRender = function () {
    const t = App.tour; if (!t) return;
    if (App.parse().hash !== route(t.steps[t.i])) { if (!App._tourNav) endTour(false); return; }
    App._tourNav = false;
    setTimeout(place, 30);
  };

  // ---------- welcome (first visit) and finish ----------
  function modal(html) { let m = document.getElementById('tour-modal'); if (!m) { m = document.createElement('div'); m.id = 'tour-modal'; document.body.appendChild(m); } m.innerHTML = `<div class="modal-bg"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`; }
  function closeWelcome() { const m = document.getElementById('tour-modal'); if (m) m.innerHTML = ''; }
  App.maybeWelcome = function () {
    if (seen() || App.tour) return;
    const M = K().meta, n = steps().length, T = K().tour || {};
    modal(`<h2>Welcome to the ${esc(M.product)} preview</h2><p class="muted" style="margin:4px 0 12px">${esc(M.company)} · ${esc(M.role)}</p>
      <p>${T.intro ? (App.live ? App.live(T.intro) : esc(T.intro)) : `This preview shows what the finished work for this role looks like, before you build it on your own computer. Everything runs on synthetic data.`}</p>
      <p><b>Suggested order:</b> take the guided tour (${n} steps, about ${Math.max(3, Math.round(n * 0.4))} minutes), then read the Learn pages and the glossary, then try the quiz. After that, start the real build.</p>
      <div class="row" style="margin-top:14px"><button class="btn" data-tour-skip>Skip for now</button><span class="sp"></span><button class="btn pri" data-tour-go>▶ Start the guided tour</button></div>`);
  };
  function finish() {
    const learn = K().pages.filter((p) => ['learn', 'glossary', 'quiz'].includes(p.type));
    modal(`<h2>Tour complete</h2><p>You have seen every part of the preview. Next:</p><ol>${learn.map((p) => `<li><a href="#/${esc(p.id)}" data-tour-close>${esc(p.title)}</a></li>`).join('')}<li>Then go back to your AI assistant and say "continue" to start the real build.</li></ol><p class="muted" style="font-size:12.5px">You can replay the tour at any time with the ▶ Guided tour button.</p><div class="row"><span class="sp"></span><button class="btn pri" data-tour-close>Close</button></div>`);
  }

  // ---------- events (capture phase, before the app's own handlers) ----------
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('#b-tour') || t.closest('[data-tour-go]')) { e.stopPropagation(); App.startTour(); return; }
    if (t.closest('[data-tour-skip]')) { e.stopPropagation(); markSeen(); closeWelcome(); return; }
    if (t.closest('[data-tour-close]')) { closeWelcome(); return; }
    if (!App.tour) return;
    if (t.closest('[data-tour-next]')) { e.stopPropagation(); const T = App.tour; if (T.i >= T.steps.length - 1) { endTour(true); return; } T.i++; go(); return; }
    if (t.closest('[data-tour-prev]')) { e.stopPropagation(); App.tour.i--; go(); return; }
    if (t.closest('[data-tour-end]')) { e.stopPropagation(); endTour(false); return; }
    if (t.closest('.t-back')) { e.stopPropagation(); }
  }, true);
  document.addEventListener('keydown', (e) => {
    if (!App.tour) return;
    if (e.key === 'Escape') { e.stopPropagation(); endTour(false); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); const T = App.tour; if (T.i >= T.steps.length - 1) endTour(true); else { T.i++; go(); } }
    else if (e.key === 'ArrowLeft' && App.tour.i) { App.tour.i--; go(); }
  }, true);
  addEventListener('resize', () => App.tour && place());
})();
