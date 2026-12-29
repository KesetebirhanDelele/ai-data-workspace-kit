# Kit progress

| Stage | Status | Date | Notes |
|---|---|---|---|
| 1 Starting point | done | 2026-12-29 | Mode: job description (sample). Role: Forward Deployed Engineer. Modules M1, M2, M4, M5, M7 and M8 on. |
| 2 Set up the stack | done | 2026-12-29 | Local route for every layer. 9 of 9 tests pass. Snowflake, a hosted model, OpenTelemetry and customer systems not connected. |
| 3 Primer, playbook, metric dictionary | waiting for review | 2026-12-29 | 13 metrics. Figures are added in stage 7. |
| 4 to 8 | not started | | |

## Decisions

- 2026-12-29: use case is a returns assistant for Brightline Outfitters, because the return data already exists.
- 2026-12-29: built in `examples/`, so it does not mix with work already in `my-kit/`.
- 2026-12-29: fictional job description, informed by three real postings.
- 2026-12-29: AI engineering leads; integration work gets equal weight. A "Does this need AI?" exercise is included.
- 2026-12-29: the assistant pays only small, clear refunds. A person approves the rest.
- 2026-12-29: new page types are allowed in this example's own copy of the preview only.
- 2026-12-29: work is on the branch `feature/fde-example`. The original examples stay unchanged, and `build/check_stack.py` tests that.

## Open items

- Set the refund limit, policy versions, pass marks and staff cost per minute in stage 4.
- The three guides in `stacks/` are untested against real accounts.

## Postings read in full (2026-12-29)

- Afresh, Senior Forward Deployed Engineer: https://job-boards.greenhouse.io/afresh/jobs/6108303004
- Arthur AI, Forward Deployed Engineer: https://www.indexventures.com/startup-jobs/arthurai/forward-deployed-engineer/
- Titan Holdings, Forward Deployed Engineer (Agentic Systems): https://www.careers-page.com/titan-holdings/job/93R4V366
