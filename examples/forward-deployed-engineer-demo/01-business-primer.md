# Organisation primer: Brightline Outfitters (customer) and Tallgrove AI (your employer)

You work for one company and sit inside another. This primer is mostly about Brightline, because that is the business you must understand to be useful. Both companies are fictional.

**Sector:** commercial

## What the organisation exists to do

**Brightline Outfitters** sells outdoor clothing and gear: jackets, footwear, packs, base layers, camping equipment and accessories. Customers buy on the website, in the app, or in six stores in the Mountain and West regions. Online orders ship across the US.

**Tallgrove AI** sells software agents to retailers. An agent is an AI program that can look things up and take actions, not only chat. Tallgrove places an engineer with each customer to make the product work there. That engineer is you.

**The project:** customer service staff check every return request by hand. Brightline wants faster decisions without more wrong refunds or unhappy customers.

## Where the money comes from

| Company | Who pays | For what |
|---|---|---|
| Brightline | Shoppers | Products, on the web, in the app and in stores |
| Tallgrove | Retailers such as Brightline | A subscription, plus help with the launch (assumed) |

Brightline counts a sale in the month of the order. It counts a refund in the month it is **processed**, which can be a later month.

Net sales, October 2025 to September 2026: $7.04M. Net revenue after refunds, same period: $6.39M. Both include stores.

## Where the money goes

Brightline's costs that matter to this project:

1. **Cost of goods:** what Brightline paid suppliers. Returned items go back into stock unless defective.
2. **Refunds:** money handed back. October 2025 to September 2026: $655K, including store returns.
3. **Staff time:** people reading requests, looking up orders and replying.
4. **Wrong refunds:** paying too much, paying twice, or paying when the policy says no.
5. **The assistant's running cost:** a small charge for each request it handles.

The project can reduce lines 3 and 4. It adds line 5. It does not reduce the number of items people send back.

## What it delivers and how success is measured

**How a return works**

1. The customer asks to return an item.
2. Someone finds the order and checks the returns policy **that applied on the purchase date**.
3. They approve it, reject it or ask a colleague.
4. The item arrives at the warehouse and is inspected.
5. The refund is paid.

The assistant works on steps 2 and 3. It pays only small, clear refunds. A person approves the rest.

**How success is judged**

- **Brightline:** faster decisions, less staff time per request, no rise in wrong refunds, and no rise in fair requests being refused.
- **Tallgrove:** the customer reaches the agreed result, keeps using the product, and the next launch needs less custom work.

The head of customer service and finance agree the pass mark before launch. The engineer does not set it alone.

## The calendar

- **November and December** are the sales peak. Black Friday falls in November.
- **Returns follow sales.** They can arrive up to 90 days later, so requests stay high into the new year.
- **July** has a summer sale.
- **Month end:** finance closes the month and must match refunds to its ledger, the official record of transactions.

Compare a month with the same month last year, not with the month before. Avoid a first launch during the peak: a mistake then reaches the most customers.

## Stakeholders

| Who | What they ask you | What they worry about |
|---|---|---|
| Head of customer service (project sponsor) | How much time will this save, and when? | Angry customers; staff who do not trust it |
| Service agents (daily users) | Why did it decide that? | Extra work fixing its mistakes; their jobs |
| Finance | Are the refunds right? | Overpaying, paying twice, refunds in the wrong month |
| Data & Analytics (four people) | What access do you need, and for how long? | Extra load on their systems; copies of data they do not control |
| Security | What can it see and do? | Customer details leaking; an agent with too much power |
| Legal | Can a customer ask for a person instead? | Automated decisions that are unfair or cannot be explained |
| Your deployment strategist (Tallgrove) | Are we on track? Is this in scope? | Promises that were never agreed |
| Your product team (Tallgrove) | What should become a standard feature? | One-off code that only Brightline can use |

## Rules and accountability

- **The returns policy.** It changes over time. The version on the purchase date decides, not today's version.
- **Personal data.** The assistant sees order and customer IDs, not names, addresses, email addresses or phone numbers.
- **Audit trail.** Every decision must be explainable later: what was asked, what was looked up, which rule applied, who approved it.
- **Refund controls.** Finance sets the limit above which a person must approve.
- **Platform rules.** Shopify, the online store system, limits which orders an app may read and has rules on customer data.
- **Consumer law.** Refund rights differ by state. Brightline's legal team decides what applies.

## The numbers leadership watches

Definitions are in the [metric dictionary](03-metric-dictionary.md).

| Measure | Why it matters |
|---|---|
| Return requests | The size of the workload |
| Share resolved without a person | The headline result, and the easiest to misread |
| Decision accuracy | Whether it is good enough to launch |
| Wrong approval rate | Money lost |
| Wrong rejection rate | Customers treated unfairly |
| Refunds overpaid | Finance's main concern |
| Staff minutes per request | Whether time was really saved |
| Net benefit | Whether it is worth running |

## Words that mean something specific here

| Word | What it means here |
|---|---|
| **Return request** | A customer asking to send an item back. It is not yet a return. |
| **Return** | An item the warehouse has received. |
| **Refund** | Money paid back. It can come after the return, in a later month. |
| **Agent** | Usually the AI assistant. In customer service it means a person, so say "service agent" or "assistant". |
| **Escalation** | A request passed to a person. This is often the right result, not a failure. |
| **Resolved** | Decided. It does not mean decided correctly. |
| **Run** | One attempt by the assistant at one request. A retry is a second run of the same request. |
| **Silent testing** | The assistant decides, but nobody acts on its answer. Also called shadow mode. |
| **Pilot** | Real decisions for a small group of requests. |
| **Test case** | A past request with a correct answer agreed by a person. |
| **Pass mark** | The scores agreed before launch. |
| **Rollback** | Returning to the last version that worked. |
| **Net sales / net revenue** | Net sales is before refunds; net revenue is after. |

## How this sector differs from others

- **A sale is not final.** Refunds arrive for up to 90 days, so recent months always look better than they are.
- **The same item can be bought under different rules.** Policy, price and promotion all depend on the date.
- **Being generous can be right.** Refusing a fair request may cost more in lost customers than the refund. Accuracy alone does not show this.

## Does this need AI?

Ask this for each part of the problem before building anything.

| Part of the problem | Likely best answer | Why |
|---|---|---|
| Is the item inside the return window? | A simple rule | It is a date comparison |
| Is the refund more than the customer paid? | A simple rule | It is arithmetic, and must never be wrong |
| Staff cannot find the order | Fix the data connection | AI cannot read data that is missing |
| Which products come back most? | A report | Nobody needs a decision |
| The customer's message is long or unclear | AI | Reading free text is hard to write as rules |
| The case is unusual or high in value | A person | A mistake is costly |

## Confirm with your manager

Everything here beyond the job description is general knowledge or an assumption. Ask:

- How does Tallgrove charge: subscription, usage, or by result?
- Who at Brightline can approve go-live, and who can stop it?
- What is the refund limit above which a person must approve?
- How many versions of the returns policy applied in the last two years?
- Do store returns follow the same policy as online returns?
- Must customers be told that AI was involved? Can they ask for a person?
- Which states' refund rules apply to online orders?
- Is there a period, such as November to January, when no changes are allowed?
- How long must decision records be kept?
