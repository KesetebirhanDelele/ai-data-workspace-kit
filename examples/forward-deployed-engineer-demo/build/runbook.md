# Runbook: what to do when an alert fires

The build writes alerts to `out/<environment>/alerts.md`. Names of people are for the customer to fill in.

| Alert | What it means | Check first | Fix | Tell |
|---|---|---|---|---|
| **Late file** | Yesterday's orders had not arrived by 06:00 | Did the shop's export run? | Load the file when it comes. Requests about missing orders wait with a person. Never reject them. | Data & Analytics, the e-commerce team, service agents |
| **Odd size** | Far fewer or more rows than usual | Is the file cut short, or was there a sale? | Ask for the file again. Loading it twice is safe. | E-commerce team |
| **Repeated file** | A file was sent twice | Did the totals stay the same? | Nothing. The rows update the same orders. | No one |
| **Changed column** | A column was renamed, added or removed. That file is stopped. | Ask the sender: was it planned? | Add the agreed rename to `contracts/orders.json` with a date. Run the build again. | E-commerce team, Data & Analytics |
| **System failing** | More than 30% of calls to one system failed in a day | Is that system down for everyone? | Its owner fixes it. The assistant passes requests to people meanwhile. | Owner of that system, service managers |

**To undo a release:** `python build/release.py rollback`. Then tell the service managers, and find the cause.

**To stop the assistant:** send every request to a person. In this practice build there is no live switch. Agree on one with the customer before going live.
