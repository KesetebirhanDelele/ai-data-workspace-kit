# Verification checklist

<!-- Part 7. The AI prepared the evidence below; it does not tick boxes. The student ticks each line after checking it. -->

**Kit:** Brightline Outfitters, Data Platform Engineer · **Data as of:** 30 September 2026 · **Seed:** 20260930

## 1. The practice data hangs together

- [ ] `node tools/export-kit.js examples/data-engineer-demo/preview` reports "All checks passed" (evidence: C01 to C14 pass)
- [ ] Planted issues show their expected counts: DQ-06 9, DQ-07 2, DQ-08 10,656; 1 short file, 25 re-sent rows, 1 renamed column
- [ ] Key figures are inside the realism ranges: gross margin 43.9%, return rate 9.3% (mature months)

## 2. The build reproduces the answer key

Evidence (from `build.py --env test`): `20 of 20 figures match; 0 differ; 0 not reported.`

- [ ] Every figure matches
- [ ] I can trace one figure from a CSV file to the final output. Suggested: "Refunds processed, August" ($53,591.80):
  `data/incoming/returns_2026-08.csv` (stopped on 31 August) → loaded on 1 September after the approved rename →
  `bronze.wms_returns` → `silver.returns` → `gold.fact_return` → sum of `refund_amount` where the return month is 2026-08.

## 3. Tie-outs

| Must agree | Value A | Value B | Agrees |
|---|---|---|---|
| Returns: incremental load vs the full table the generator made | silver 8,577 rows, $1,226,191.96 | `fact_return.csv` 8,577 rows, $1,226,191.96 | [ ] |
| Returns: bronze vs silver, explained | bronze 8,602 | silver 8,577 + 25 re-sent removed | [ ] |
| What the Mountain manager sees through the secure view vs the answer key | $1,772,513.53 | $1,772,513.53 | [ ] |

## 4. The planted issues

| Issue | How the build caught it | What should happen next | Owner |
|---|---|---|---|
| June file short (156 rows) | Volume monitor, alert on 30 June | Ask for a re-send; it arrived 3 July | Warehouse system team |
| 25 returns sent twice | Silver keeps one row per `return_id` | Nothing: expected with re-sends | Platform team |
| `refund_amt` rename | Contract stopped the file on 31 August | Approved rename added to the contract (PR-48) | Warehouse system team and platform team |
| Region-only access policy | Access test: $1,097,067 too much | Policy on the store, not the sale's region | Platform team, retail operations |
| PR-47 refunds by sale month | Answer-key check failed in test | Sent back; finance books refunds by return month | Analytics engineer, finance |
| DQ-06 refunds above line paid (9) | Warning test | Customer service to code shipping refunds separately | Customer service |
| DQ-07 cost above price (2) | Warning test | Merchandising to confirm the clearance items | Merchandising |

## 4b. Capability modules

- [ ] M1 Access control: 4 of 4 access proofs pass; the region-only policy leaks $1,097,067 and is rejected. Check by hand:
  set `app_user` to `mgr_west` and count rows from outside the West.
- [ ] M2 CI/CD and environments: test build 28 of 28; `--change PR-47` fails the answer key and `promote.py` refuses.
  Check by hand: read `build/out/releases.json` after both runs.
- [ ] M3 Medallion: bronze 8,602, silver 8,577, gold 8,577; gold never reads bronze.
- [ ] M4 Incremental: same result as a full rebuild; a rerun changes nothing; a naive load would miss 775 rows ($112,443.33).
- [ ] M5 History: one current row per store, no overlaps; Mountain as-was $1.37M, as-is $1.63M.
- [ ] M6 Tuning: 102,204 → 4,000 rows read for one month, 102,204 → 1,728 for the trend; results identical.
- [ ] M7 Monitoring: June warned on 30 June and passed after the late file; no false alerts on other files.
- [ ] M8 Schema drift: August stopped on 31 August, loaded on 1 September after the approved rename.

## 5. Before anyone else sees this

- [ ] Every number on screen says its period and basis (refunds: return month; return rate: sale month)
- [ ] The as-was and as-is store figures are labelled as such wherever both appear
- [ ] No real names, customer data or secrets anywhere in the files (customers are IDs only; no keys needed for the local route)
- [ ] The CI workflow needs no secrets; if a cloud warehouse is added, its keys go in repository secrets, never in the file
- [ ] Someone else could rerun the build from `06-reference-build.md`

## 6. Questions I can now answer

1. Why can't the returns load use the latest sale month as its watermark? Returns arrive up to 90 days late; that filter
   would miss 775 rows and $112,443.33. Evidence: Data feeds page, M4 proof.
2. Why did August's refunds not load on 31 August? The column was renamed; the contract stopped it until the rename was
   approved. Evidence: file panel for `returns_2026-08`, `alerts.md`.
3. Why was PR-47 blocked when its code was fine? It changed net revenue from $6.39M to $6.42M by booking refunds by sale
   month. Evidence: Releases page, PR-47 panel.
4. Why does the Mountain manager's figure differ from "Mountain net sales"? Online sales carry the customer's home region.
   Evidence: Access control page.
5. Why do last year's Mountain store sales differ between two reports? Boise moved region in January 2026: as-was $1.37M,
   as-is $1.63M. Evidence: Trading page note, M5.

## Sign-off

I have checked each ticked line myself and can explain it.

Name: ______________________ Date: ______________
