# Reference build

<!-- Part 6. Stage 6 of BUILD-KIT.md. The real thing in the student's stack (or the local route). Code lives in my-kit/build/. -->

**Route per layer:** <!-- cloud (tool) or local (fallback), copied from PROGRESS.md -->

## What was built

| Component | Tool | Location (file or cloud object) | Built by |
|---|---|---|---|

## Architecture

<!-- Sources → raw → staging → marts → semantic model / dashboard / model. A small diagram in text or Mermaid is fine. Name the layers as in the preview's lineage page. -->

## How to run it from scratch

<!-- Numbered commands, in order, from an empty warehouse to final output. Someone else must be able to follow them. -->

## Checks along the way

| Step | Check | Expected | Result |
|---|---|---|---|
| Load | Row count per table | from expected-totals.json rowCounts | |
| Transform | Data quality tests | planted issues only | |
| Output | compare-totals.js | all figures match | |

## Answer key comparison

<!-- Paste the output of: node tools/compare-totals.js -->

## Capability modules

<!-- Only if modules are on. One row per module, from my-kit/build/checks.json. Say whether it ran in the cloud stack or the local route. -->

| Module | What was built | Proof | Expected | Actual | Pass | Route |
|---|---|---|---|---|---|---|

## Decisions and differences from the preview

<!-- Anything built differently from how the preview shows it, and why. -->

## Cloud resources created

<!-- Every workspace, warehouse, dataset, schedule or report created, so it can be found and removed later. "None" if local only. -->

## Untested or incomplete

- 
