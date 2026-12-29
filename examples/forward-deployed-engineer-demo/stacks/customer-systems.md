# Customer systems: Shopify, store point of sale, warehouse system and help desk

**Status:** Untested. No store or account was connected. The local route uses files.
**Used for:** the orders, returns and requests the assistant reads.
**Official documentation (Shopify):** [access scopes](https://shopify.dev/docs/api/usage/access-scopes), [return apps](https://shopify.dev/docs/apps/build/orders-fulfillment/returns-apps), [returnProcess](https://shopify.dev/docs/api/admin-graphql/latest/mutations/returnProcess), [refundCreate](https://shopify.dev/docs/api/admin-graphql/latest/mutations/refundCreate), [protected customer data](https://shopify.dev/docs/apps/launch/protected-customer-data).

The job description names no vendor for the store, warehouse or help desk systems, so there are no vendor steps for them.

## Account and cost

Shopify has development stores for building and testing. Check current terms on its site. For the other systems, ask the customer for a test environment.

## Install

Nothing for the local route.

## Connect

The customer grants access. Ask for the least that works:

| Need | Shopify scope |
|---|---|
| Read orders from the last 60 days | `read_orders` |
| Read older orders | also `read_all_orders`, which may need Shopify's approval |
| Read returns | `read_returns` |
| Process a return, including its refund | `write_returns`: leave out until the pilot is approved |

**Ask early about older orders.** Without that scope, a late return can look like an order that does not exist.

## Read-only connection test

In Shopify's GraphQL tool, on a development store only:

```graphql
{ orders(first: 1) { nodes { id createdAt } } }
```

Expected: one order, or an empty list for a new store.

## Load the practice data

The generator writes files that stand in for each system. DuckDB loads them.

## Build steps for the reference build

1. Agree a data contract (the expected columns, types and arrival time) for each source.
2. Load each file once, and check it before use.
3. **Give every refund a unique key, so a retry cannot pay twice.** Shopify's `refundCreate` has required one since version 2026-07. For `returnProcess`, the documentation describes an optional key from version 2027-01. Check the version you use, and keep your own refund record as well.
4. Do not send names, addresses, email or phone numbers to the assistant. A return decision does not need them.
5. Ask the customer's legal team about automated decisions. Shopify's rules include an opt-out for decisions with legal or significant effects. Whether a refused return counts is a question for them.

## Known problems

| Problem | Fix |
|---|---|
| Refund and return rules change between API versions | Pin the version and read the change notes |
| A return arrives before its order is loaded | Hold it and retry; do not reject it |

## Clean up

Remove the app from the store and ask the customer to withdraw access.
