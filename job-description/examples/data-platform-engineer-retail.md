# Sample job description: Data Platform Engineer (retail, Snowflake)

Fictional job description for practice. The company does not exist. It is written to switch on all eight capability modules (see `modules/README.md`).

---

**Data Platform Engineer**
Brightline Outfitters · Denver, CO (hybrid) · Full time

Brightline Outfitters sells outdoor clothing and gear online across the US and through six stores in Colorado, Utah, Idaho, Oregon and California. Our four-person Data & Analytics team runs the platform that finance, merchandising, store operations and customer service use every day. We are hiring our first dedicated platform engineer to make that platform reliable, secure and cheaper to run as we grow.

**What you will do**
- Own the daily pipelines that load web orders, store sales and warehouse returns into Snowflake, and keep them on time.
- Organise the warehouse into bronze, silver and gold layers with clear rules for what each layer guarantees.
- Move our largest loads from full reloads to incremental loading with merge logic, including late-arriving returns and safe backfills.
- Keep history for products, stores and customers (slowly changing dimensions) so last year's reports still match what leadership saw.
- Build monitoring and alerting for freshness, volumes and failures, and take part in a light on-call rota with clear runbooks.
- Put data contracts in place with source system owners, and handle schema changes without breaking reports.
- Manage access control: roles, grants and row-level security for regional store managers, reviewed every quarter.
- Run our deployment process: Git-based development, pull request reviews, CI/CD with GitHub Actions, and separate dev, test and production environments.
- Tune slow queries and dashboards, and keep warehouse costs under control.
- Work with analytics engineers who build dbt models and the Tableau dashboards on top of the platform.

**What you bring**
- 3+ years in data engineering or a similar role.
- Strong SQL and Python.
- Snowflake (or another cloud warehouse), dbt, and an orchestrator such as Airflow.
- Experience with CI/CD, Git workflows and infrastructure or access managed as code.
- Practical experience with incremental loading, data quality monitoring and performance tuning.
- Clear writing: you document what you build so others can run it.

**Nice to have**
- Retail or e-commerce data (orders, returns, inventory).
- Fivetran, Terraform, Tableau.

**Stack:** Fivetran, Snowflake, dbt Core, Airflow, GitHub and GitHub Actions, Tableau.
