# Practice questions

Questions an engineering manager, a finance lead or a store manager would ask a new platform engineer. Answer out loud first,
then check against the evidence named.

| # | Who asks | Question | A good answer includes | Evidence |
|---|---|---|---|---|
| 1 | Engineering manager | "Walk me through what happens when a returns file lands." | Contract check, bronze with load log, volume and freshness check, silver dedupe, gold, tests, answer key | 06 Architecture; Data feeds page |
| 2 | Finance lead | "June refunds changed after we closed. Why?" | Short file on 30 June, re-send on 3 July; 25 duplicates removed; June refunds now $55,161.02 | File panels for June; `alerts.md` |
| 3 | Engineering manager | "Why not just load returns where the sale month is newer than what we have?" | Late returns; 775 rows and $112,443.33 would be lost; the load log is the watermark | M4 proof |
| 4 | Warehouse system team | "We renamed a column in the new release. Did it break anything?" | The contract stopped the file; nothing wrong was loaded; the rename was approved and added to the contract | M8 proof; contract file |
| 5 | Mountain store manager | "Why is my number lower than Mountain net sales on the trading dashboard?" | Your view shows store sales only; the dashboard's region includes online customers who live in the Mountain region | Access control page |
| 6 | Head of retail | "Last year's Mountain figure changed between two decks." | Boise moved to Mountain in January 2026; as-was $1.37M vs as-is $1.63M; say which one each deck uses | Trading page note; M5 |
| 7 | Analytics engineer | "My PR passed every test. Why was it blocked?" | It booked refunds by sale month; net revenue $6.39M became $6.42M; the answer-key check guards the finance basis | Releases page, PR-47 |
| 8 | Engineering manager | "The month-end query is slow and costs credits. What did you change?" | Filter on the partition column as stored; read one month: 102,204 → 4,000 rows; trend from the monthly table: → 1,728 | Query tuning page; `profile.json` |
| 9 | Security reviewer | "How do you know an analyst cannot read silver?" | The analyst database holds gold only and opens read-only; a test tries silver and expects a refusal | M1 proof |
| 10 | Engineering manager | "How would you move this to Snowflake?" | Same layers as schemas; load log as a table; row access policy instead of a secure view; three databases for the environments; CI unchanged except credentials in secrets | Snowflake rows in the build-requirement tables of `modules/M1` to `M8` (untested) |
