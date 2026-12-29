# Practice questions

Ten questions you could hear in your first month. Answer out loud first, without the AI assistant. Then check the evidence.

Figures cover October 2025 to September 2026 unless a line says otherwise. Page names are in the console.

| # | Who asks | Question | A good answer includes | Evidence |
|---|---|---|---|---|
| 1 | Head of customer service | "It resolves only 3 in 10. Is it failing?" | 29.4% were resolved without a person. Most of the rest are over the $100 limit, which is the agreed rule (439 of 594). Show the wrong approval and wrong rejection rates beside it. | Live operations; [07, section 6](07-verification-checklist.md) |
| 2 | Service agent | "Why did it reject this customer?" | Open that request. Walk through what it read, what it looked up and which policy applied on the purchase date. Say that a person can change the decision. | Agent workbench |
| 3 | Finance | "Can it pay the same refund twice?" | Each refund has its own key. 7 repeated calls were blocked and 165 refunds were paid once. Separate code pays, not the AI. | [06, checks](06-reference-build.md) |
| 4 | Finance | "Why not raise the limit to $250?" | The version that tried it wrongly approved 19.1% of the test cases it should not have. The pass mark is 3%. It also acted on less clear messages, so test the limit alone before blaming it. | Quality lab; Releases |
| 5 | Security | "What can it see?" | Orders, refund history, the policy and cleaned messages. No customer details. It cannot change anything. A test proves each refusal. | Access; [roles.md](build/security/roles.md) |
| 6 | Data & Analytics | "What happened when our files were late in August?" | 7 files came together on 13 August. 24 live requests went to a person as "order not found", and none were rejected for it. Loading by file, not by date, saved 627 rows. | Data feeds; [06, modules](06-reference-build.md) |
| 7 | Head of customer service | "Why were fair requests refused in June?" | Version v1.2 used today's policy instead of the one on the purchase date. 8 customers were affected, and staff put the decisions right. v1.3 fixed it. The old test cases missed it, so older purchases were added. | Agent workbench, incidents; [06, modules](06-reference-build.md) |
| 8 | Sponsor | "Is it worth the money?" | An estimated $2,315 for August and September 2026, before set-up cost and the subscription. It is time saved, not cash. Say what subscription would cancel it out. | Business value |
| 9 | Sponsor | "Can we automate everything before Black Friday?" | Say what you heard, name the risk, then offer another way. The peak has the most customers and the least room for a mistake. Suggest silent testing for new case types through the peak. | [02, pushing back](02-role-playbook.md); Discovery room |
| 10 | Your product team | "What should become a standard feature?" | Pick one and defend it: policy by purchase date, a key for every refund, or passing a request to a person when a system fails. Say which customer problem it prevents. | Field notes |

**Harder follow-ups**

- "How do you know a real AI model would do as well?" You do not. The AI here is simulated. Say what you would test first.
- "Which part of this did not need AI?" Most of the decision is rules. Only reading the message needs AI.
