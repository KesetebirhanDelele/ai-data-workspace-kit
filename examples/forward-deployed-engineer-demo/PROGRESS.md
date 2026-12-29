# Kit progress

| Stage | Status | Date | Notes |
|---|---|---|---|
| 1 Starting point | done | 2026-12-29 | Mode: job description (sample). Role: Forward Deployed Engineer. Modules M1, M2, M4, M5, M7 and M8 on. |
| 2 Set up the stack | done | 2026-12-29 | Local route for every layer. 9 of 9 tests pass. Snowflake, a hosted model, OpenTelemetry and customer systems not connected. |
| 3 Primer, playbook, metric dictionary | done | 2026-12-29 | 13 metrics. Figures added in stage 7. |
| 4 Practice data | done | 2026-12-29 | 19 of 19 checks pass. 17 of 17 figures match a separate calculation. |
| 5 Interactive preview | done | 2026-12-29 | 23 pages. All render. Needs a click-through by a person. |
| 6 Reference build | done | 2026-12-29 | 46 of 46 checks pass. 17 of 17 figures match. Local route; no real AI model. |
| 7 Verification checklist | prepared | 2026-12-29 | Evidence is ready. A person still has to tick and sign it. |
| 8 Wrap up | done | 2026-12-29 | README and 10 practice questions. |

## Decisions

- 2026-12-29: use case is a returns assistant for Brightline Outfitters, because the return data already exists.
- 2026-12-29: built in `examples/`, so it does not mix with work already in `my-kit/`.
- 2026-12-29: fictional job description, informed by three real postings.
- 2026-12-29: AI engineering leads; integration work gets equal weight. A "Does this need AI?" exercise is included.
- 2026-12-29: the assistant pays only small, clear refunds. A person approves the rest.
- 2026-12-29: new page types are allowed in this example's own copy of the preview only.
- 2026-12-29: built on the branch `feature/fde-example`, merged to main in pull request 6. The branch is deleted. The original examples stay unchanged, and `build/check_stack.py` tests that.
- 2026-12-29: stages 4 and 5 were built in one go, at the reviewer's request, with one review at the end.
- 2026-12-29: refund limit $100; pass marks 85%, 3% and 3%; staff cost $0.55 a minute; three policy versions. All are assumptions.
- 2026-12-29: the console's Releases page now shows the real checks file from the build.
- 2026-12-29: this console is the sample for a planned feature: a student uploads a job description and gets a practice console for that job.

## Open items

- Confirm the settings above.
- The checklist in document 07 is not signed. Nobody has reported a click-through of the console.
- For the course owner: decide whether the five new page types should move into the shared preview.
- The planned feature is not built: the upload, the automatic build, and a quality check before a student sees the result.
- The three guides in `stacks/` are untested against real accounts.

## Postings read in full (2026-12-29)

- Afresh, Senior Forward Deployed Engineer: https://job-boards.greenhouse.io/afresh/jobs/6108303004
- Arthur AI, Forward Deployed Engineer: https://www.indexventures.com/startup-jobs/arthurai/forward-deployed-engineer/
- Titan Holdings, Forward Deployed Engineer (Agentic Systems): https://www.careers-page.com/titan-holdings/job/93R4V366
