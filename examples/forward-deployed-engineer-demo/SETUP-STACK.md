# Set up the stack

Everything in this example runs on the **local route**: free, on your own computer, with no accounts. The real tools are described so you know what changes on the job.

## Route for each layer

| Layer | On the job | In this example | Status |
|---|---|---|---|
| Customer systems | Shopify, point of sale, warehouse system, help desk | Files from the data generator | Local tested; real untested ([guide](stacks/customer-systems.md)) |
| Warehouse | Snowflake | DuckDB, a database in one file | Local tested; Snowflake untested ([guide](../../stacks/snowflake.md)) |
| Transformation | SQL | SQL files run in order | Local tested |
| Orchestration (running steps in order) | Python | A Python script | Local tested ([build](06-reference-build.md)) |
| AI model | A hosted large language model | Fixed rules and simulated answers | Local tested; real untested ([guide](stacks/hosted-llm.md)) |
| Step records | OpenTelemetry | The same field names in a plain file | Local tested; real untested ([guide](stacks/opentelemetry.md)) |
| Automatic checks | GitHub Actions | The same checks run by hand | Not run on GitHub ([guide](../../stacks/github-actions.md)) |
| Dashboards | None named | The interactive preview | Browser tested |

## Install, in order

1. **Git and Node.js:** see [setup/SETUP.md](../../setup/SETUP.md). Check with `node tools/check-workspace.js`.
2. **Python and DuckDB:** follow [local-duckdb.md](../../stacks/local-duckdb.md).
3. **Chrome or Edge:** used to check that every page works.

## Test it

From the repository folder, with the virtual environment active:

```
python examples/forward-deployed-engineer-demo/build/check_stack.py
```

Expected: `9 of 9 passed.` It uses a temporary folder, no network and no accounts.

| Test | Why it matters for this role |
|---|---|
| Warehouse answers | The database works |
| CSV files load with the right types | Order IDs keep their leading zeros |
| Policy found by purchase date | A return is judged by the rules that applied when the item was bought |
| A retried refund is recorded once | A retry must never pay twice |
| Agent step records can be queried | You can find which step failed |
| Read-only access cannot write | A reader cannot change customer data |
| Data generator is repeatable | Everyone gets the same numbers |
| Browser can render pages | The preview can be checked |
| Original examples unchanged | This example is a separate copy |

These prove the tools work. For proof of the assistant itself, see [06-reference-build.md](06-reference-build.md).
