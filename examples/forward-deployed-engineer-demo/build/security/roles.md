# Who can see what

Access is code: [roles.json](roles.json) lists every table each role gets. The build makes one separate, read-only file per role. A role cannot see what is not in its file.

| Role | Who | Can read | Can change |
|---|---|---|---|
| `returns_assistant_read` | The assistant | Online orders, refund history, policy, cleaned messages. No store orders, no customer table. | Nothing |
| `refund_service_write` | The refund code, not the AI | The refund key and amount it is given | Pays a refund of up to $100, once per key |
| `fde_support` | You | Decisions, runs and steps. No messages. | Nothing |
| `finance_read` | Finance | Refunds and payment calls | Nothing |
| `service_agent` | Customer service staff | Works in the help desk. Not part of this build. | Any decision |
| Engineer | Whoever runs the build | Everything | Everything, in test. Production only through `release.py`. |

**On the job:** in Snowflake these are roles, views and grants. The console's Access page shows an example. That version is untested.

**To add access:** ask the owner of the data, change `roles.json`, have someone review it, and run the build. Review the list each quarter. Remove `fde_support` when the project ends.
