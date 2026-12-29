# Worked example: Forward Deployed Engineer

A Forward Deployed Engineer works for a software company but sits inside a customer's business, and makes the product work there. In this example you put a returns assistant to work at an outdoor clothing shop.

**Both companies and every figure are made up. The AI is simulated: no AI model is called.**

- **You work for:** Tallgrove AI, which sells software agents to retailers.
- **Your customer:** Brightline Outfitters, the same shop as in the kit's retail example.
- **The job:** help customer service decide return requests faster, without more wrong refunds or unhappy customers.
- **Data:** October 2024 to September 2026. Seed 20260930.
- **Job description:** [forward-deployed-engineer-retail.md](../../job-description/examples/forward-deployed-engineer-retail.md), also fictional.

## Start here

1. Open `preview-standalone.html` in any browser. No internet is needed.
2. Choose **Guided tour** (17 steps).
3. Work down the menu: Discover, Connect, Build, Test and launch, Run, Hand over.
4. Run the build yourself (below).
5. Practise with [08-practice-questions.md](08-practice-questions.md).
6. Tick and sign [07-verification-checklist.md](07-verification-checklist.md).

## Run it

First set up Node.js, Python and DuckDB: see [SETUP-STACK.md](SETUP-STACK.md). Then, from the repository folder:

```
node tools/export-kit.js examples/forward-deployed-engineer-demo/preview
python examples/forward-deployed-engineer-demo/build/build.py
node tools/compare-totals.js examples/forward-deployed-engineer-demo/expected-totals.json examples/forward-deployed-engineer-demo/build/out/dev/actuals.json
```

Expected: `All checks passed`, then `46 of 46 checks passed`, then `17 of 17 figures match`.

To practise releasing a version, having one refused and undoing a release, follow [06-reference-build.md](06-reference-build.md#how-to-run-it-from-scratch).

## What is in this folder

| Part | File | Use it to |
|---|---|---|
| Job profile | [00-job-profile.md](00-job-profile.md) | See what the role is, and is not |
| 1 Business primer | [01-business-primer.md](01-business-primer.md) | Understand both companies |
| 2 Role playbook | [02-role-playbook.md](02-role-playbook.md) | See a normal day, how to push back, and what to do when things go wrong |
| 3 Metric dictionary | [03-metric-dictionary.md](03-metric-dictionary.md) | Learn 13 measures and how each can mislead |
| 4 Practice data | [04-practice-data.md](04-practice-data.md) | See the settings and the planted problems |
| 5 Console | [05-preview-plan.md](05-preview-plan.md) | See how the 23 pages match the job |
| 6 Reference build | [06-reference-build.md](06-reference-build.md) | Run the real pipeline and assistant |
| 7 Checklist | [07-verification-checklist.md](07-verification-checklist.md) | Check the work yourself, then sign |
| 8 Practice questions | [08-practice-questions.md](08-practice-questions.md) | Rehearse a customer meeting |
| Runbook | [build/runbook.md](build/runbook.md) | Know what to do when an alert fires |
| Progress | [PROGRESS.md](PROGRESS.md) | See the decisions and open items |

`data/` and `build/out/` are made when you run the commands. They are not saved to Git.

## Open items

- No real AI model, Snowflake, Shopify or help desk is connected. The guides in `stacks/` are untested.
- The automatic checks have not run on GitHub, and nothing runs on a timer.
- The $100 limit, the pass marks and the staff cost of $0.55 a minute are assumptions.
- The checklist is not signed yet.
