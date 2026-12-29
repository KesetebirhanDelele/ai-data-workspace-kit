# Hosted large language model (Claude as the worked example)

**Status:** Untested. No account was used and no request was sent. Steps follow Anthropic's documentation as of December 2026.
**Used for:** the returns assistant's decisions. The job description names no vendor, so Claude is an example; the design rules apply to any vendor.
**Official documentation:** [models](https://platform.claude.com/docs/en/about-claude/models/overview), [pricing](https://platform.claude.com/docs/en/about-claude/pricing), [command-line tool](https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart). The vendor's pages win.

## Account and cost

Needs a Claude Console account, which is separate from a claude.ai subscription. Usage is billed per token (a token is a piece of a word). Listed prices for `claude-opus-5-6` in December 2026: $4 per million input tokens and $20 per million output tokens. Check the pricing page and set a spending limit first.

**This example does not need an account.** The local route uses fixed rules and simulated answers.

## Install

```
pip install anthropic
```

## Connect

Sign in yourself, in your own terminal. Never paste a key into a chat or a file Git tracks.

- First choice: install the `ant` command-line tool (link above) and run `ant auth login`, which signs in through the browser.
- Otherwise: set `ANTHROPIC_API_KEY` as an environment variable.

## Read-only connection test

Looks up a model. It generates no text.

```
python -c "import anthropic; print(anthropic.Anthropic().models.retrieve('claude-opus-5-6').id)"
```

Expected: `claude-opus-5-6`

## Load the practice data

Nothing is loaded into the model. It sees one return request at a time, through the tools you give it.

## Build steps for the reference build

1. Keep the decision step behind one function: request in, decision out. The local rules and the real model then swap in one place.
2. Give the assistant narrow tools: read an order, read the policy for a purchase date, propose a decision. Use `strict: true` so tool inputs match their definition.
3. **Do not give it a tool that pays refunds freely.** Your own code checks the limit and pays, or sends the case to a person.
4. Run tool calls only when the response's `stop_reason` is `tool_use`. Treat every other unexpected stop as "send to a person".
5. Check every decision against the policy in code. Matching the format does not make it correct.
6. Record the model name, prompt version and token counts for each run.
7. Rerun the labelled test cases before any change to the prompt, model or tools.

## Known problems

| Problem | Fix |
|---|---|
| Text in a customer's message tries to instruct the assistant | Treat it as data. Limits must be in code, not only in the prompt. |
| The model declines or stops early | Send the case to a person and record the reason. |
| The customer's security team asks how long data is kept | Check before choosing a model. `claude-opus-5-6` needs 30-day data retention. |

## Clean up

Delete unused keys in the Console and remove the environment variable.
