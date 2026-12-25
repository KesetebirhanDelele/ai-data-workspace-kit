# Preview template (part 5 engine)

The interactive preview is a folder of plain HTML, CSS and JavaScript. It needs no build step, no server and no internet: open `index.html`, or the one-file version `preview-standalone.html`, in any browser. It can also be published as a Claude artifact.

The folder ships with a **working demo** (Brightline Outfitters, a fictional outdoor clothing retailer, for the sample analytics engineer job description). Open `preview-standalone.html` to see it.

## How it is organised

```
index.html              loads the files below, in this order
css/preview.css         look and feel (from the Claims360 Health console). Do not edit per kit.
js/engine/core.js       seeded random numbers, months, formatting, filters, metrics, checks. Do not edit per kit.
js/kit/kit.js           THE KIT: organisation, stack, dimensions, metrics, rules, checks, answer key, tables, pages
js/kit/learn.js         THE KIT: reading pages, glossary, quiz
js/kit/generator.js     THE KIT: KIT.build() makes all the data
js/engine/ui.js         charts, tables, navigation, drawers, theme. Do not edit per kit.
js/engine/pages.js      the page types. Do not edit per kit.
js/engine/tour.js       the guided tour and first-visit welcome. Do not edit per kit.
```

For a new kit (stage 4 and 5 of `BUILD-KIT.md`), copy the whole folder to `my-kit/preview/` and rewrite only the three files in `js/kit/`.

## Contract for `js/kit/`

### `KIT.meta`

```js
meta: { product, company, brandLetter, industry, role, roleFamily, stack: { Layer: 'Tool', ... },
        asOf: 'YYYY-MM-DD', asOfMonth: 'YYYY-MM', seed: <integer>, version, jobDescription }
```

### `KIT.build()` (generator.js)

Returns `{ tables, ops, feeds? }`.

- `tables`: `{ table_name: [ {column: value, ...}, ... ] }`. Fact rows must have `month` (`'YYYY-MM'`): the period filter uses it. A column used as a filter (`channel`, `region`, ...) must have the same name in every table that has it.
- Randomness only from `ENGINE.rng(KIT.meta.seed)` (`r()`, `r.int(a, b)`, `r.pick(list)`, `r.chance(p)`, `r.weighted([[value, weight], ...])`, `r.normal()`). Never `Math.random()` or the current date. Same seed, same data.
- Keep the largest table under about 250,000 rows so the browser stays fast.
- `ops` (all optional; include what the pages need):
  - `stages: [{ id, name, tool, desc, quality? }]` and `runs: [{ id, start: 'YYYY-MM-DDTHH:MM:SS', trigger, status: 'success'|'warning'|'failed', durationSec, rows, stages: [{ id, status, sec, rows, msg }], log: [[time, 'INFO'|'WARN'|'ERROR', message]] }]` (newest first), `schedule`: for the `pipeline` page.
  - `lineage: { nodes: [{ id, name, layer, kind, desc, table?, sql?, owner? }], edges: [[fromId, toId], ...] }`: for the `lineage` page.
  - `models: { id: { name, target, desc, threshold, features: [{ name, importance, note? }], scores: [{ p, y }], notes? } }`: for the `model` page. `scores` is a held-out test set: `p` the predicted probability, `y` 1 or 0.
  - `feeds: { id: { name, table, key, watermark, desc, layers: [{ layer, table, rows, note }], batches: [{ id, file, arrived, period, rows, expected: [lo, hi], duplicates, drift: 'from → to' | null, status: 'success'|'warning'|'failed', note }] } }`: for the `feeds` page and its file panel (capability modules M3, M4, M7, M8).
  - `releases: { environments: [{ id, name, version, updated, note }], changes: [{ id, title, author, opened, status: 'merged'|'blocked'|'open', checks: [{ name, status: 'pass'|'fail', detail }], promoted: { test, prod } }] }`: for the `release` page and its change panel (M2). `detail` may hold live placeholders.
- `feeds` (optional, top level of the return value): `[{ dir: 'incoming', files: [{ name, rows, columns? }] }]`. `tools/export-kit.js` writes each file to `data/<dir>/<name>.csv`, in `columns` order if given. Use it for raw source files the build must load one by one (M4, M8).

### `KIT.dims`

`{ column: { label, values: [...] } }`. Filters and breakdowns use these.

### `KIT.metrics`

```js
metric_id: { label, fmt: 'money'|'usd'|'usd2'|'pct'|'num'|'dec', good: 'up'|'down',
             definition, formula, basis, trap, owner,
             calc: (V, f) => number }
```

`V` holds every table already filtered to the period and dimension filters (`V.fact_x`), plus `V.__all` (unfiltered tables) and `V.__f` (the filter). A metric on a different date basis (for example refunds by return month) filters `V.__all` itself, using `f.months` and `ENGINE.matchDims(row, f)`. Helpers: `ENGINE.sum(rows, 'col')`, `ENGINE.count(rows, pred)`, `ENGINE.distinct(rows, 'col')`, `ENGINE.div(a, b)`.

### `KIT.rules` (data quality, shown on the `quality` page and exported)

`{ id, name, table, kind, severity: 'error'|'warn'|'info', owner, why, sql?, setup?: (D, E) => ctx, test: (row, ctx) => true if the row is fine }`

### `KIT.checks` (integrity, shown on the `checks` page; `tools/export-kit.js` fails if any fails)

`{ id, name, run: (D, E) => ({ pass: boolean, detail: string }) }`. Include identities, referential integrity, date logic and realism ranges.

### `KIT.answerKey`

`[{ metric, period: 'L12'|'M'|'P12'|'MLY'|'ALL'|'YYYY-MM', filter?: { column: value }, label? }]`: the figures the reference build must reproduce. Written to `expected-totals.json` by the export.

### `KIT.tables`

`{ table: { desc, grain, columns: { column: meaning } } }`: the data explorer's dictionary.

### `KIT.pages`

`[{ id, group, icon, title, type, intro, ...options }]`, shown in this order in the side menu.

| type | Options | Shows |
|---|---|---|
| `overview` | `kpis: [metric ids]`, `charts: [...]` | Platform status, KPI cards with change vs prior period, first chart, "needs attention" list |
| `dashboard` | `look: 'Tableau'` etc., `filters: [dims]`, `period: 'L12'\|'M'`, `kpis`, `charts` | A report page with period and dimension filters; bars filter on click |
| `pipeline` | none | Latest run, stage bar, run history, durations; "Run pipeline" animates a run |
| `quality` | none | Rules with rows checked and failing; click a rule for the failing rows |
| `lineage` | `layers: [layer names in order]` | Clickable graph; upstream and downstream highlighting; node detail with code |
| `model` | `model: '<id in ops.models>'` | AUC, precision, recall, confusion matrix with threshold control, feature importance, lift by decile |
| `explorer` | `tables?: [names]` | Tabs per table, column dictionary, searchable rows, CSV export |
| `metrics` | `metrics?: [ids]` | Metric dictionary; click for definition, basis, trap and monthly history |
| `checks` | none | Integrity checks and the answer key |
| `semantic` | none (reads `KIT.semantic`) | The model behind the warehouse or dashboard: star diagram, measures with formulas and descriptions, tables, relationships |
| `feeds` | `feed: '<id in ops.feeds>'`, `notes?`, `code?`, `codeTitle?` | Files received with arrival, rows, expected range, duplicates, schema changes and status; rows by layer; click a file for its story |
| `access` | none (reads `KIT.access`) | Roles, and access tests per test user: what they should see, what they actually see (a live metric), pass or fail |
| `release` | `workflow?` (the CI file text), `workflowTitle?`, `notes?` | Environments and their versions; every change with its checks; click a change for each check's result |
| `tuning` | none (reads `KIT.tuning`) | Before-and-after cases: rows read, the two queries, and the lesson |
| `learn` | `sections: [ids in learn.sections]` | Reading pages |
| `glossary` | none | Searchable glossary |
| `quiz` | none | Interactive quiz with explanations |

Chart specs (in `charts`): `{ kind: 'trend', metrics: [ids], title, sub?, months?: 24, wide? }`, `{ kind: 'bars', metric, by: dim, title?, wide? }`, `{ kind: 'table', by: dim, metrics: [ids], title?, wide? }`, `{ kind: 'note', title, html }`.

### `KIT.semantic` (for the `semantic` page)

```
semantic: {
  tool: 'Power BI semantic model', language: 'DAX', desc: '<one paragraph>',
  tables: [{ name, role: 'fact'|'dimension', grain, key, desc }],
  relationships: [{ from, fromCol, to, toCol, card: '*:1', active: true, note? }],
  measures: [{ metric: '<id in KIT.metrics>', name?, folder, expression }]
}
```

Each measure points at a metric, so its description, basis, trap and live value come from `KIT.metrics`; only the formula is written here, in the stack's language (DAX, SQL, dbt metric YAML, LookML, Tableau calculated field). Required whenever the kit has a warehouse, marts or a dashboard.

### `KIT.access` (for the `access` page, capability module M1)

```
access: { tool, desc, code?,
  roles: [{ role, who, scope }],
  tests: [{ user, role, expect, metric?, period?, filter?, status: 'pass'|'fail', note }] }
```

A test with `metric` shows the live value that user would see (`filter` applied). Keep one failing test for the rejected
policy, so the page shows why it was rejected.

### `KIT.tuning` (for the `tuning` page, capability module M6)

```
tuning: [{ id, title, problem, lesson, unit?: 'rows read',
  before: { label, sql, scanned: <number> | (D, E) => number, note? }, after: { ...same } }]
```

`scanned` is calculated from the practice data where possible, so the build can measure the same number with its profiler.

### `KIT.tour` (guided tour, optional)

```
tour: { title, intro, steps: [{ page, sub?, q?, sel?, text?, title, body }] }
```

`page` is a page id; `sub` opens a tab; `q` sets a filter query string; `sel` is a CSS selector to highlight, or `text` highlights the card whose heading contains that text. The "Guided tour" button in the header starts it; a welcome box offers it on the first visit. Left out, the engine builds a one-stop-per-page tour. End the tour at the reading pages, glossary and quiz.

### `KIT.learn` (learn.js)

`{ sections: { id: { title, html } }, glossary: [{ term, def, area }], quiz: [{ q, options: [...], answer: <index>, why }] }`

In any HTML (learn sections, notes, rule `why`, lineage `desc`, quiz `why`), write figures as **live placeholders** so they always match the generator:

```
{{metric:net_sales}}                    last 12 months
{{metric:net_sales:M}}                  latest month
{{metric:return_rate:P12}}              the 12 months before that
{{metric:net_sales:L12:channel=Web}}    with a filter
```

## Checking a preview

```
node tools/export-kit.js <folder>      data, checks, answer key, CSV files
node tools/check-preview.js <folder>   renders every page in headless Chrome or Edge
node tools/bundle-preview.js <folder>  one-file version for sharing or a Claude artifact
```

A person must still click through once: the pipeline run, the quiz, the filters and the drawers.

## Adding a page type

Only if no existing type fits. Add it to `js/engine/pages.js` (as `App.types.<name> = { render(page, ctx) { return html; } }`), document it in the table above, and test it with `check-preview.js`. Engine changes apply to every future kit, so keep them general.
