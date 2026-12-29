# OpenTelemetry (records of each step an agent takes)

**Status:** Untested. The local route, which uses the same field names in a plain file, is tested by `build/check_stack.py`.
**Used for:** monitoring and incident investigation. A "trace" is the full record of one run; a "span" is one step in it.
**Official documentation:** [Python getting started](https://opentelemetry.io/docs/languages/python/getting-started/), [conventions for generative AI](https://github.com/open-telemetry/semantic-conventions-genai). The AI conventions moved to that repository and are marked "Development", so names can still change.

## Account and cost

The library is free. A hosted service to store and search traces usually costs money.

## Install

```
pip install opentelemetry-distro
```

## Connect

No account is needed to print spans to the screen. Sending them to a service needs that service's address and sign-in.

## Read-only connection test

```
python -c "from opentelemetry.sdk.trace import TracerProvider as P; from opentelemetry.sdk.trace.export import ConsoleSpanExporter as C, SimpleSpanProcessor as S; p=P(); p.add_span_processor(S(C())); p.get_tracer('t').start_span('execute_tool get_order').end()"
```

Expected: one block of JSON (structured text) named `execute_tool get_order`.

## Load the practice data

Local route: the generator writes one row per step with the fields below, and DuckDB reads them.

## Build steps for the reference build

| Step | `gen_ai.operation.name` | Other fields used here |
|---|---|---|
| Whole run | `invoke_agent` | `gen_ai.agent.name`, `gen_ai.conversation.id` |
| Model call | `chat` | `gen_ai.provider.name`, `gen_ai.request.model`, `gen_ai.prompt.version`, `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens` |
| Tool call | `execute_tool` | `gen_ai.tool.name`, `gen_ai.tool.call.id`, `error.type` if it failed |

**Leave message text out.** The conventions make message content, tool inputs and tool results opt-in, and warn that they may hold sensitive information. Record IDs and outcomes instead.

## Known problems

| Problem | Fix |
|---|---|
| Field names change between versions | Keep the names in one file |
| Traces show a slow run but not a wrong one | Pair them with the labelled test cases |

## Clean up

Remove the exporter setting. Delete stored traces under the customer's retention rule.
