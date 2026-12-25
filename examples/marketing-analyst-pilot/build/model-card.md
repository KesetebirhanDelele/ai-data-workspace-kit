# Model card: lead score

*Written by `lead_model.ipynb`. Practice data only.*

| Item | Detail |
|---|---|
| Purpose | Order new leads so that sales calls the most promising ones first |
| Not for | Rejecting leads automatically, judging sales staff, or any decision about a person's rights or access to services |
| Type | Logistic regression (a simple model that adds up weighted clues) |
| Inputs | form_type, company_size, returning_visitor, channel, pages_viewed |
| Left out on purpose | `sales_calls`: it is only known later, so it leaks the answer |
| Trained on | 32,069 finished leads created before 01 April 2026 |
| Tested on | 9,522 finished leads created from 01 April 2026 to 01 August 2026 |
| Score | AUC 0.744. The simple rule scores 0.658. Guessing scores 0.5 |
| Usefulness | The top 30% of leads holds 52% of the qualified ones |
| Honesty of the scores | In each tenth of the test leads, the average score is within 2.3 percentage points of the real rate |
| Per client | AUC 0.736 to 0.784 across 4 clients |

**Warning sign to remember:** with the leaked column the model scores 0.982. A result that good should make you look for a leak.

**Limits**

- It was built on invented data. The score says nothing about how it would do with real leads.
- "Qualified" means the sales team accepted the lead. If the team has habits or bias, the model copies them.
- Leads that wait at the bottom of the list may be called late, and then fail because of the wait.

**Before real use:** check the score again each quarter on new finished leads. Retrain if AUC falls below 0.70 or the scores drift from the real rates. That limit is a starting point; confirm it with your manager.
