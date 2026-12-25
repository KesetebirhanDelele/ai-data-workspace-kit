# M1. Access control

**What it is:** deciding who can see and change which data, writing those decisions as code, and testing them. Two levels: **object access** (who can read a schema, table or report) and **row-level security** (who sees which rows of a table they can read).

## Planted problem

A column that means two things. In the worked example, `region` on an order line is the **store's** region for store sales but the **customer's home** region for online sales. A policy written as "regional manager sees `region = their region`" leaks online sales of customers who happen to live in that region. The correct policy is written on the store: store sales whose store is in the manager's region.

Pick a similar trap for the student's industry: a team ID that is reused, a cost centre that moved, a "customer region" vs "service region", a shared mailbox user.

## Build requirement

1. A **role matrix** in `my-kit/build/security/roles.md`: every role, who holds it, what it can read or change. At least: an engineering role (read and write), an analyst role (read gold only), a restricted role (row-level security).
2. **Object access as code**, in the stack's own form (below). Nothing granted by clicking in a console.
3. **Row-level security** on one gold table or the semantic model.
4. **Access tests** that run as each test user and compare what they see with a figure from the answer key. One test must prove the planted leak is closed.

| Stack | Object access | Row-level security | Status |
|---|---|---|---|
| Local (DuckDB) | Separate schemas; analysts query only `gold` views | A secure view joined to a user-to-scope table, using `getvariable('app_user')` (`SET VARIABLE app_user = '...'`) to act as each user | **Tested** (worked example) |
| Power BI / Fabric | Workspace roles: Admin, Member, Contributor, Viewer. Give report readers app or Viewer access, never Member | Semantic model roles with DAX filters (`[store_region] = LOOKUPVALUE(...)`), tested with "View as role" | Untested in this kit |
| Snowflake | Roles and `GRANT` statements in a versioned SQL file; future grants on the schema | Row access policies (need Enterprise edition; trials let you choose it) | Untested |
| BigQuery | IAM roles at dataset level (`roles/bigquery.dataViewer`) | `CREATE ROW ACCESS POLICY ... GRANT TO (...) FILTER USING (...)` | Untested |
| dbt | `grants:` config on models | Not in dbt itself; done in the warehouse | Untested |

## Proof

- Every access test passes. For each test user the build records what they saw and the expected figure in `checks.json`.
- The planted leak test: the naive policy shows **more** than the expected figure; the correct policy shows exactly the expected figure.
- An analyst role reading a silver or bronze table is refused.

## In the preview

Page type `access` (`KIT.access`): roles, the access tests with live figures, and the policy code.

## In the playbook

"Granting access": who approves a request, how it goes into the code, how it is tested, how access is reviewed each quarter and removed when someone leaves.
