# Verification checklist

<!-- Part 7. The AI prepared the evidence below. It does not tick boxes. You tick each line after checking it yourself. -->

**Kit:** Brightline Outfitters, Forward Deployed Engineer · **Data as of:** 30 September 2026 · **Seed:** 20260930

**Period:** October 2025 to September 2026 unless a line says otherwise. The assistant made real decisions only from June 2026.

## 1. The practice data hangs together

- [ ] `node tools/export-kit.js examples/forward-deployed-engineer-demo/preview` ends with "All checks passed". Evidence: C01 to C19 pass.
- [ ] The planted issues show their expected counts: 6 worn items paid, 9 refunds with shipping, 4 messages with contact details removed.
- [ ] Key figures are inside the expected ranges: 29.4% resolved without a person (20% to 60%), and 12.0 staff minutes per request before launch (8 to 16).

## 2. The build reproduces the answer key

Evidence, from `compare-totals.js`: `17 of 17 figures match; 0 differ; 0 not reported.` The full table is in the [reference build](06-reference-build.md#answer-key-comparison).

- [ ] Every figure matches.
- [ ] I can trace one figure from a CSV file to the final output. Suggested: "Refunds overpaid" ($803.15):
  `fact_return.csv` → `raw.fact_return` → `clean.returned_line` → `mart.refund`, which works out the correct refund → add up refund paid less correct refund, never below zero, by month refunded.

## 3. Tie-outs

| Must agree | Value A | Value B | Agrees |
|---|---|---|---|
| Live requests: assistant plus person, against the total | 247 + 594 = 841 | 841 | [ ] |
| Share resolved plus share passed on | 29.4% + 70.6% | 100% | [ ] |
| Return requests: web plus app, against the total | 3,389 + 1,062 | 4,451 | [ ] |
| Refunds: online plus stores, against the total | $521,989.08 + $132,944.20 | $654,933.28 | [ ] |
| Net sales: web, app and stores, against the total | $3,340,521.04 + $1,211,682.19 + $2,489,683.19 | $7,041,886.42 | [ ] |
| Refunds the assistant decided, against the payment record (June to September 2026) | 165 refunds, $10,601.49 | 165 payments, $10,601.49 | [ ] |
| Failed lookups: policy, refund history and orders, against the total | 16 + 96 + 20 | 132 of 4,588 calls = 2.88% | [ ] |

## 4. The planted issues

| Issue | How the build caught it | What should happen next | Owner |
|---|---|---|---|
| 6 worn items paid without a person ($331.24) | Data test | Read the six cases. Add similar ones to the test cases. | Tallgrove engineer, customer service |
| 9 refunds that include shipping ($7.95 each) | Data test | Record shipping refunds separately | Customer service, finance |
| 4 messages with contact details | Removed before the build receives them. The build checks that none are left. | Keep the check | Tallgrove engineer |
| v1.5 looks accurate (89.2%) but wrongly approves 19.1% | Pass marks; the release was refused | Keep the $100 limit and v1.4 | Finance, customer service |
| 7 late order files, 24 live requests affected | Late file alert, 5 to 11 August | Agree a delivery time with the sender | Data & Analytics, e-commerce team |
| 1 file sent twice, 91 rows | Repeated file alert; no rows added | Nothing | No one |
| 8 fair requests refused in June under the wrong policy | Replay against the policy on the purchase date | Check that each customer was put right. v1.3 fixed the cause. | Customer service |
| Refund history stopped replying, 14 to 16 September | System failing alert; 8 requests passed to a person | Find the cause with the system's owner | Data & Analytics |
| `order_date` renamed on 8 September | The contract stopped the file | Nothing more: the rename is agreed and dated | E-commerce team |

## 4b. Capability modules

- [ ] **M1 Access:** the assistant cannot read customers, change an order or pay a refund. It sees none of the 35,925 store order lines. By hand: open `build/security/roles.json` and find what each role can read.
- [ ] **M2 Release:** v1.3 and v1.4 were released, v1.5 was refused, and undo worked. By hand: run the release practice in the reference build, then read `build/out/releases.json`.
- [ ] **M4 Late files:** a loader that goes by date loses 627 rows. This one loses none, and a second run adds none. By hand: run the build twice and compare the figures.
- [ ] **M5 Policy history:** 339 requests were past the window under the policy at purchase. Under today's policy it would be 671. By hand: pick one request and look up its policy dates.
- [ ] **M7 Monitoring:** 12 alerts: 7 late, 1 repeated, 1 changed column, 3 failing system. By hand: read `build/out/dev/alerts.md` and find each one in the [runbook](build/runbook.md).
- [ ] **M8 Changed column:** 1 file was stopped, naming the column. All 93 loaded after the agreed rename. By hand: remove the rename from `build/contracts/orders.json`, run the build, watch it stop, then put it back.

## 5. Before anyone else sees this

- [ ] I clicked through all 23 console pages myself.
- [ ] Every number says its period. Test scores are never mixed with live results.
- [ ] "Resolved without a person" always appears beside the wrong approval and wrong rejection rates.
- [ ] Net benefit is called an estimate. It shows what it leaves out: set-up cost, the subscription and overpaid refunds.
- [ ] The latest months are described as incomplete. Items can still come back for up to 90 days.
- [ ] It is clear that the AI is simulated and all data is made up.
- [ ] No real names, customer data, passwords or keys are in any file.
- [ ] Settings changed in the console during practice are back to normal: $100 limit, version v1.4.
- [ ] Someone else can run the build using only the [reference build](06-reference-build.md).
- [ ] If I share the online copy, it is the latest one. Its Export CSV buttons do not work there.

## 6. Questions I can now answer

1. **Head of customer service: how much time does it save?** Staff time fell from 11.8 to 5.0 minutes per request, September 2025 to September 2026. Evidence: Business value page.
2. **Finance: is the assistant overpaying?** Of $803.15 overpaid, $347.14 was on refunds it decided. Staff decisions account for $456.01. Evidence: [reference build](06-reference-build.md) and `mart.refund`.
3. **Finance: why not raise the limit to $250?** The version that tried it wrongly approved 21 of 110 test cases. The live version wrongly approved 1. Evidence: Quality lab page. v1.5 also acts on less clear messages, so the limit is not the only cause.
4. **Sponsor: why does a person still see 7 in 10 requests?** Most are over the $100 limit: 439 of 594. That is the agreed rule, not a failure. Evidence: Live operations page.
5. **Sponsor: is it worth it?** The estimate is $2,315 for August and September 2026, before set-up cost and the subscription. On this volume, a subscription above about $1,150 a month would cancel it out. Evidence: Business value page.

## Sign-off

I have checked each ticked line myself and can explain it.

Name: ______________________ Date: ______________
