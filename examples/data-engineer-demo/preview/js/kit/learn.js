/* DEMO KIT learning content: Brightline Outfitters, Analytics Engineer.
 * HTML is trusted kit content. Write figures as {{metric:<id>:<period>:<col>=<value>}} so they always match the generator,
 * for example {{metric:net_sales:L12}} or {{metric:return_rate:P12:channel=Web}}. Never type a figure by hand. */
(function () {
  globalThis.KIT.learn = {
    sections: {
      business: { title: 'How the money moves', html: `
        <p>Brightline sells outdoor clothing and gear online (website and app), shipping nationwide, and in 6 stores in the Mountain and West regions. Over the last 12 months customers paid {{metric:net_sales:L12}} at checkout (net sales). After {{metric:refunds_processed:L12}} of refunds, net revenue was {{metric:net_revenue:L12}}, and gross margin was {{metric:gm_pct:L12}} of that.</p>
        <h4>Where money comes in</h4>
        <ul><li><b>Web</b> is the largest channel ({{metric:net_sales:L12:channel=Web}} over 12 months) and has the most returns.</li><li><b>Stores</b> ({{metric:net_sales:L12:channel=Store}}) return far less, but about 30% of store customers are not identified.</li><li><b>App</b> ({{metric:net_sales:L12:channel=App}}) is small and growing; it behaves like web.</li></ul>
        <h4>Where money leaks out</h4>
        <ul><li><b>Discounts</b>: Black Friday in November, holiday in December, a summer sale in July, plus markdowns. Discount rate over 12 months: {{metric:discount_rate:L12}}.</li><li><b>Returns</b>: mostly size and fit on footwear and jackets. Return rate on mature months: {{metric:return_rate:P12}}.</li><li><b>Cost of goods</b>: what Brightline paid suppliers. Returned items go back into stock unless defective.</li></ul>
        <h4>The calendar that drives everything</h4>
        <p>November and December are the peak: jackets and base layers sell most, and the business plans all year around them. Camping and packs peak in early summer. A "good" month always means good against the same month last year, never against the month before.</p>` },
      stakeholders: { title: 'Who uses your data, and what they worry about', html: `
        <table><thead><tr><th>Who</th><th>What they ask</th><th>What they worry about</th></tr></thead><tbody>
        <tr><td>Finance director</td><td>Does the sales pack tie to the ledger?</td><td>Any difference at month end, refunds counted in the wrong month</td></tr>
        <tr><td>Head of merchandising</td><td>Which products sell and which come back?</td><td>Return rates on new lines, too much stock before the season ends</td></tr>
        <tr><td>Marketing lead</td><td>Did the promotion pay off?</td><td>Discounts that bring sales but no margin; loyalty sign-ups</td></tr>
        <tr><td>Retail operations</td><td>How are stores doing against last year?</td><td>Store comparisons that ignore new or closed stores</td></tr>
        <tr><td>BI team</td><td>Can I trust the mart for this dashboard?</td><td>Changes to models without warning; late loads before the Monday meeting</td></tr>
        </tbody></table>` },
      platform: { title: 'How the platform is organised', html: `
        <h4>Three layers, three promises</h4><ul><li><b>Bronze</b> keeps every row exactly as it arrived, with the file name and load time. Nothing is ever changed there, so any problem can be traced back to the file that caused it.</li><li><b>Silver</b> fixes types, removes duplicates on the business key and moves rows that break hard rules to a quarantine table with the reason. In the practice data silver removes 25 re-sent returns.</li><li><b>Gold</b> is the star schema and the monthly sales table. Dashboards, finance and store managers read gold only.</li></ul>
        <h4>Files are loaded once, in order</h4><p>The warehouse system sends a returns file at 23:00 on the last day of each month. The load log records every file loaded. A file already in the log is skipped, so rerunning a night is safe. The watermark is the file, not a date in the data, because returns arrive up to 90 days after the sale: a load that filtered on sale month would have missed {{metric:refunds_missed_naive}}.</p>
        <h4>Every file is checked before it is loaded</h4><ul><li><b>Contract:</b> the columns must match the data contract. In August the refund column was renamed; the load stopped and named the column, and the rename was approved in a reviewed change.</li><li><b>Volume:</b> the month's rows must be within 60% to 140% of the average of the three months before. June arrived short and raised an alert; the rest arrived three days later.</li></ul>
        <h4>Changes go through test before production</h4><p>Every change is a pull request. CI builds it into the test environment and runs the data tests, the access tests and the answer-key comparison. Only a change that passes is promoted to production.</p>` },
      history: { title: 'History: as it was, and as it is', html: `
        <p>Reference data changes. On 1 January 2026 the Boise store moved from the West region to Mountain. If the store table is simply overwritten, last year's Mountain store sales grow by Boise's sales and no longer match what leadership saw at the time.</p>
        <p>The store history table keeps every version with <b>valid_from</b>, <b>valid_to</b> and <b>is_current</b>. Joining each sale to the version valid on its date gives the figure <b>as it was</b>: {{metric:store_sales_mountain_as_was:P12}} for Oct 24 to Sep 25. Using today's region gives <b>as it is</b>: {{metric:store_sales_mountain_as_is:P12}}. Both are correct answers to different questions. Store managers' access uses today's region.</p>` },
      oncall: { title: 'On call: the runbook', html: `
        <table><thead><tr><th>Alert</th><th>First check</th><th>Fix</th><th>Tell</th></tr></thead><tbody>
        <tr><td>Volume below range</td><td>Is the file complete? Compare its last date with the month end.</td><td>Ask the source team to re-send the rest. Silver removes any rows sent twice.</td><td>#data-alerts; finance if month end is within 3 days.</td></tr>
        <tr><td>Contract stopped a file</td><td>Read the message: which column is missing or new?</td><td>If the source renamed it on purpose, add the rename to the contract in a pull request. Never edit bronze by hand.</td><td>The source owner, and anyone whose report uses the column.</td></tr>
        <tr><td>Run failed at extract</td><td>Is the source up?</td><td>Rerun once it is. Loads are safe to rerun.</td><td>The trading meeting owner before 08:30.</td></tr>
        <tr><td>Access test failed in CI</td><td>Which user saw what?</td><td>Do not merge. Fix the policy, not the test.</td><td>The change author.</td></tr>
        </tbody></table>` },
      day: { title: 'A normal day and week', html: `
        <h4>Every morning</h4><ul><li>Check the Airflow run finished and dbt tests passed (Pipeline monitor and Data quality pages). If the 06:00 run failed, the Monday trading meeting has stale numbers: fix or warn before 08:30.</li><li>Look at new warnings and decide: fix, ask the owner, or accept with a note.</li></ul>
        <h4>Every week</h4><ul><li>Monday: be available during the trading meeting for "why is this number different?" questions.</li><li>Review pull requests on the dbt project; every model change needs a test and a description.</li><li>Ship one improvement: a new mart column, a test, a faster model.</li></ul>` },
      month: { title: 'Month end', html: `
        <ol><li>Day 1: confirm the last day of the month loaded completely (store POS arrives overnight).</li><li>Day 2: run the month-end sales pack. Net revenue for the month ({{metric:net_revenue:M}} for September) must match finance's ledger to the dollar.</li><li>If it does not tie: check refunds first (return month vs sale month), then late store files, then shipping refunds coded as product refunds (rule DQ-06).</li><li>Day 3: finance signs off. Only then do dashboards show the month as closed.</li></ol>` },
      first90: { title: 'Your first 30, 60 and 90 days', html: `
        <h4>First 30 days: learn</h4><ul><li>Ask for: the dbt project, the Airflow DAG list, the last three month-end packs, the metric definitions finance uses.</li><li>Ask your manager: "Which three numbers does leadership look at every Monday?" "What broke last quarter?"</li><li>Shadow the month-end close once.</li></ul>
        <h4>By 60 days: own something</h4><ul><li>Own the data quality warnings for one area (for example returns).</li><li>Write down one metric that two teams define differently, and get both to agree.</li></ul>
        <h4>By 90 days: improve something</h4><ul><li>Ship a change that saves someone time every week, with tests.</li><li>Be the person who can explain why two reports disagree.</li></ul>` },
      confused: { title: 'When two numbers disagree', html: `
        <p>Most "the dashboard is wrong" questions come from one of these. Each uses the live figures in this preview.</p>
        <h4>1. "Sales" means three different things</h4><p>Gross sales {{metric:gross_sales:L12}}, net sales {{metric:net_sales:L12}}, net revenue {{metric:net_revenue:L12}}. All are correct for the last 12 months. Ask which one the person means.</p>
        <h4>2. Refunds by sale month or by return month</h4><p>Refunds on items sold in September: {{metric:refunds_by_sale_month:M}}. Refunds processed in September: {{metric:refunds_processed:M}}. The first will grow over the next 90 days as returns arrive. Finance uses the second.</p>
        <h4>3. The latest return rate looks great</h4><p>September's return rate is {{metric:return_rate:M}}, against {{metric:return_rate:P12}} for the mature prior year. September is not better: its returns have not arrived yet. Compare months at least three months old.</p>
        <h4>4. Orders vs order lines</h4><p>{{metric:orders:L12}} orders over 12 months, but many more rows in fact_order_line. Average order value is {{metric:aov:L12}} per order; dividing by lines would understate it.</p>
        <h4>5. Customer counts that do not add up</h4><p>Active customers ({{metric:customers:L12}}) leave out store walk-ins. A customer count by channel will not add to the total, because one customer can buy in several channels.</p>` },
    },

    glossary: [
      { term: 'Bronze, silver, gold', def: 'The three layers of a medallion architecture: data as received, cleaned and checked, ready to use.', area: 'Platform' },
      { term: 'Watermark', def: 'The point up to which data has been loaded. Here: the last file in the load log.', area: 'Platform' },
      { term: 'Incremental load', def: 'Loading only new or changed data instead of everything every night.', area: 'Platform' },
      { term: 'Merge (upsert)', def: 'Insert new rows and update existing ones on a key, so re-sent rows do not duplicate.', area: 'Platform' },
      { term: 'Idempotent', def: 'Running the same load twice gives the same result. Makes reruns safe.', area: 'Platform' },
      { term: 'Late-arriving data', def: 'Rows that belong to an earlier period but arrive now, like a return for a sale made two months ago.', area: 'Platform' },
      { term: 'Backfill', def: 'Reloading a past period on purpose, for example after a fix.', area: 'Platform' },
      { term: 'Data contract', def: 'A written agreement on what a feed must look like: columns, types, keys. Files that break it are stopped.', area: 'Platform' },
      { term: 'Schema drift', def: 'A source changing its columns without warning.', area: 'Platform' },
      { term: 'Slowly changing dimension (type 2)', def: 'A table that keeps every version of a record with valid_from and valid_to, so history does not move.', area: 'Platform' },
      { term: 'As was / as is', def: 'Reporting with the structure at the time of the event, or with today\'s structure.', area: 'Platform' },
      { term: 'Row-level security', def: 'Rules that limit which rows of a table a user can see.', area: 'Security' },
      { term: 'Least privilege', def: 'Give each role only the access it needs.', area: 'Security' },
      { term: 'CI/CD', def: 'Continuous integration (checks on every change) and continuous delivery (releasing through test to production).', area: 'Platform' },
      { term: 'Environment', def: 'A separate copy of the platform: development, test or production.', area: 'Platform' },
      { term: 'Partition pruning', def: 'The warehouse skipping data it knows cannot match the filter, such as other months.', area: 'Performance' },
      { term: 'Volume monitor', def: 'A check that a feed delivered a normal number of rows.', area: 'Platform' },
      { term: 'Gross sales', def: 'List price times quantity, before discounts and returns.', area: 'Finance' },
      { term: 'Net sales', def: 'Gross sales less discounts: what customers paid at checkout.', area: 'Finance' },
      { term: 'Net revenue', def: 'Net sales less refunds processed in the period. Ties to the general ledger.', area: 'Finance' },
      { term: 'Gross margin', def: 'Net revenue less cost of goods sold.', area: 'Finance' },
      { term: 'COGS', def: 'Cost of goods sold: what Brightline paid for the items it sold.', area: 'Finance' },
      { term: 'General ledger', def: "Finance's official record of every transaction. The month-end pack must match it.", area: 'Finance' },
      { term: 'Month-end close', def: 'The first days of each month, when finance finalises the previous month.', area: 'Finance' },
      { term: 'Average order value (AOV)', def: 'Net sales divided by the number of orders.', area: 'Retail' },
      { term: 'Markdown', def: 'A permanent price cut on a product, often to clear stock.', area: 'Retail' },
      { term: 'Promotion', def: 'A temporary, usually site-wide discount, such as Black Friday.', area: 'Retail' },
      { term: 'Sell-through', def: 'Share of stock received that has sold.', area: 'Retail' },
      { term: 'Return rate', def: 'Refunds on items sold in a period as a share of their net sales.', area: 'Retail' },
      { term: 'Bracketing', def: 'Buying the same item in two sizes and returning one. Drives returns on footwear and jackets.', area: 'Retail' },
      { term: 'Cohort basis', def: 'Grouping by when something started (here, the sale month), not when it happened (the return month).', area: 'Analytics' },
      { term: 'Mature month', def: 'A month old enough that nearly all its returns have arrived (90 days here).', area: 'Analytics' },
      { term: 'Comparable (like-for-like) stores', def: 'Stores open in both periods being compared, so new or closed stores do not distort growth.', area: 'Retail' },
      { term: 'Walk-in', def: 'A store customer with no loyalty card, so not identified in the data.', area: 'Retail' },
      { term: 'Fivetran', def: 'A tool that copies data from source systems into the warehouse on a schedule.', area: 'Tools' },
      { term: 'Snowflake', def: 'The cloud data warehouse where all data lands and is modelled.', area: 'Tools' },
      { term: 'dbt', def: 'A tool for writing SQL models with tests and documentation, run in order.', area: 'Tools' },
      { term: 'Airflow', def: 'Schedules and runs the nightly pipeline in the right order.', area: 'Tools' },
      { term: 'Tableau', def: 'The dashboard tool the business uses.', area: 'Tools' },
      { term: 'RAW layer', def: 'Unchanged copies of source data. Never reported on directly.', area: 'Warehouse' },
      { term: 'Staging model', def: 'A light clean-up of one source: names, types, duplicates.', area: 'Warehouse' },
      { term: 'Mart', def: 'A finished table built for reporting, such as fact_order_line.', area: 'Warehouse' },
      { term: 'Fact table', def: 'A table of events or transactions with numbers to add up.', area: 'Warehouse' },
      { term: 'Dimension table', def: 'A table describing things (products, stores, customers) used to group facts.', area: 'Warehouse' },
      { term: 'Grain', def: 'What one row of a table represents. Know it before you sum anything.', area: 'Warehouse' },
      { term: 'Snapshot (SCD type 2)', def: 'A table that keeps the history of changes, such as old product costs.', area: 'Warehouse' },
      { term: 'dbt test', def: 'A rule checked on every run, such as "line_id is unique".', area: 'Warehouse' },
      { term: 'Lineage', def: 'The map of which tables and dashboards feed which.', area: 'Warehouse' },
      { term: 'Freshness', def: 'How recent the latest loaded data is.', area: 'Warehouse' },
      { term: 'Idempotent', def: 'A job that gives the same result if run twice. Reruns must not double-count.', area: 'Warehouse' },
      { term: 'Pull request', def: 'A proposed change to code, reviewed before it is merged.', area: 'Tools' },
    ],

    quiz: [
      { q: 'Returns arrive up to 90 days after the sale. Which watermark should the incremental returns load use?', options: ['The latest sale month loaded', 'The files already loaded (load log)', 'Today\'s date', 'No watermark: reload everything'], answer: 1, why: 'Filtering on sale month drops late returns of older sales: {{metric:refunds_missed_naive}} over six files. The load log loads each file once, in order.' },
      { q: 'August\'s file calls the refund column refund_amt. What should the load do?', options: ['Load it; the refund column will just be empty', 'Stop the file and name the column, then add a reviewed rename to the contract', 'Rename the column in bronze by hand', 'Skip August'], answer: 1, why: 'Stopping loudly protects the numbers. The fix is a reviewed change to the contract, not a hand edit.' },
      { q: 'A policy gives the Mountain store manager rows where region = Mountain. What is wrong?', options: ['Nothing', 'Online sales carry the customer home region, so it leaks online sales', 'It is too slow', 'Store managers should see everything'], answer: 1, why: 'A region-only policy shows {{metric:net_sales:L12:region=Mountain}} instead of {{metric:store_sales_mountain_as_is}}. Write the policy on the store.' },
      { q: 'Why was PR-47 blocked when every technical check passed?', options: ['A reviewer did not like it', 'The answer-key check showed net revenue would change', 'It was too large', 'Tests were flaky'], answer: 1, why: 'It subtracted refunds by sale month: {{metric:net_revenue_sale_basis}} instead of {{metric:net_revenue}}. The answer key catches business mistakes that tests miss.' },
      { q: 'Finance says net revenue for September does not match your dashboard. What do you check first?', options: ['Whether the dashboard subtracts refunds by sale month instead of return month', 'Whether Tableau is up to date', 'Whether orders are counted correctly', 'Whether the product catalog changed'], answer: 0, why: 'Finance books refunds when they are processed (return month). Refunds processed in September were {{metric:refunds_processed:M}}; refunds on September sales so far are {{metric:refunds_by_sale_month:M}}.' },
      { q: "Merchandising celebrates September's low return rate. What do you say?", options: ['Great news', 'It is not comparable yet: returns for September are still arriving', 'Return rate cannot be measured monthly', 'Store returns are missing'], answer: 1, why: 'September shows {{metric:return_rate:M}}; mature months run at about {{metric:return_rate:P12}}. Compare months at least 90 days old.' },
      { q: 'Average order value is net sales divided by…', options: ['Order lines', 'Units', 'Distinct orders', 'Customers'], answer: 2, why: 'Distinct orders. Last 12 months: {{metric:aov:L12}}.' },
      { q: 'A dbt test warns that 9 refunds are larger than the line paid. What is the right action?', options: ['Delete the rows', 'Turn off the test', 'Ask customer service (the owner) why, and note the cause', 'Ignore it, it is only a warning'], answer: 2, why: 'They are shipping refunds coded on the item line. The data is real; the coding is wrong. The owner fixes the source; you keep the test.' },
      { q: 'Why is September compared with September last year, not with August?', options: ['Because finance requires it', 'Because the business is seasonal: November and December are the peak', 'Because August data is incomplete', 'It does not matter'], answer: 1, why: 'Seasonality. Month-on-month changes mostly show the calendar, not performance.' },
      { q: 'What is the grain of fact_order_line?', options: ['One row per order', 'One row per order line', 'One row per customer per day', 'One row per product'], answer: 1, why: 'One row per order line. Counting rows counts lines, not orders.' },
      { q: 'Which layer should a Tableau dashboard read from?', options: ['RAW', 'Staging', 'Marts', 'Any of them'], answer: 2, why: 'Marts are tested and documented. RAW can contain duplicates from re-syncs.' },
      { q: 'The 06:00 run failed because the store system was down. The trading meeting is at 09:00. What do you do first?', options: ['Wait for tomorrow\'s run', 'Rerun once the source is back, and warn the meeting owner if numbers will be late', 'Load yesterday\'s data again', 'Edit the dashboard numbers by hand'], answer: 1, why: 'Rerun when the source is available and tell people early. The 12 September run in the Pipeline monitor shows exactly this.' },
    ],
  };
})();
