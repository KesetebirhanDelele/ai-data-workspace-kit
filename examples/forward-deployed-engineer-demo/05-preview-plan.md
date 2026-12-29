# Interactive preview: page plan

A separate console with its own look. The retail, data engineer and other consoles are unchanged.

## Pages every kit has

Today (overview) · Metric dictionary · Data explorer · Verification · How the two companies work · Your role · When numbers disagree · Glossary (36 terms) · Quiz (10 questions) · Data model · Guided tour (17 steps)

## Pages for this role

The menu follows a deployment: Discover, Connect, Build, Test and launch, Run, Hand over.

Five page types are new. They exist only in this example, in `preview/js/engine/fde-pages.js`:

| Page | Type | What the student does |
|---|---|---|
| Discovery room | `discovery` | Interviews five people with eight questions, sorts what needs AI, practises pushing back, agrees the scope |
| Agent workbench | `workbench` | Replays 11 requests step by step and through every version, investigates three incidents, tries to break the assistant |
| Quality lab | `qualitylab` | Compares versions, reads wrong answers, moves two limits, acts as reviewer |
| Go or no-go | `gonogo` | Decides on the pilot, full use and version v1.5 |
| Business value | `value` | Changes the staff cost and subscription to see if the result holds |

This copy of the shared `pages.js` has three small changes: months such as 2026-08 can be used in text, a test score shows no change against last year, and the map can use narrower columns.

## Duty map

| Duty | Page id | Page type | Wave | Notes |
|---|---|---|---|---|
| D1 Scope the problem | `discovery` | `discovery` | 1 | Includes "Does this need AI?" |
| D2 Find blockers, push back | `discovery` | `discovery` | 1 | Interviews and four pushback situations |
| D3 Connect systems | `integrations`, `feeds`, `pipeline` | `lineage`, `feeds`, `pipeline` | 1 | Late, repeated and changed files |
| D4 Build the assistant | `workbench` | `workbench` | 1 | The assistant is simulated |
| D5 Safety | `workbench` | `workbench` | 1 | "Try to break it" |
| D6 Test quality | `quality` | `qualitylab` | 1 | |
| D7 Access and privacy | `access` | `access` | 2 | |
| D8 Roll out in steps | `golive`, `releases` | `gonogo`, `release` | 2 | |
| D9 Monitor and investigate | `live`, `dataquality`, `workbench` | `dashboard`, `quality`, `workbench` | 2 | Three incidents: a policy lookup, late data, a slow system |
| D10 Report the result | `value` | `value` | 2 | Planned as a dashboard. Changed so assumptions can be tested. |
| D11 Take lessons home | `field` | `learn` | 2 | |

## Wave log

| Wave | Pages added | check-preview result | Date |
|---|---|---|---|
| 1 and 2 | 23 | 23 of 23 pass | 2026-12-29 |

An automatic click-through also ran in Chrome: every choice, filter, case, version and side panel on the new pages, and every tour stop. No errors. A person has not clicked through it yet.

## Publishing

- Standalone file: `preview-standalone.html` (opens in any browser, works offline)
- Claude artifact: not published
