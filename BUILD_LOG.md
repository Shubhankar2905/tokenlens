# Build log

The six assignment days are reproduced from the original `BUILD_LOGS.md` and reconciled with local Git author dates. Hours are the original recorded estimates, not inferred from commits.

## Day 1 — 2026-12-15
**Hours worked:** 2.5
**Shipped today:** Understood the requirements, named the project TokenLens, selected the stack and set up the initial project.
**Learned:** Input/output tokens, LLM pricing, prefix caching, batch processing and model routing.
**Stuck on:** How to calculate savings from repeated prompts.
**Tomorrow:** Build the workload form and start the cost engine.

## Day 2 — 2026-12-16
**Hours worked:** 4.5
**Shipped today:** Built the provider/model catalogue and calculator form using shadcn/ui; separated reusable constants.
**Learned:** Provider pricing, model tiers, Base UI Select and TypeScript types.
**Stuck on:** Task-specific quality tiers and cost-engine design; the engine was not finished.
**Tomorrow:** Implement multiple workloads, localStorage, Zod and baseline calculations.

## Day 3 — 2026-12-17
**Hours worked:** 4.5
**Shipped today:** Added multiple workloads, persistence and validation, then implemented baseline, caching and batch pricing with a breakdown.
**Learned:** Token cost formulas, React state management and separation of calculation logic from UI.
**Stuck on:** Avoiding overlapping discounts and handling validated types.
**Tomorrow:** Add model recommendations, alternatives and edge-case checks.

## Day 4 — 2026-12-18
**Hours worked:** 0
**Shipped today:** No development work; travelling. The Git history includes a build-log update.
**Learned:** —
**Stuck on:** Travel prevented progress.
**Tomorrow:** Resume optimization work.

## Day 5 — 2026-12-19
**Hours worked:** 3.5
**Shipped today:** Worked on downgrade, routing and the optional 20% committed-capacity discount; improved the savings engine and results logic. The implementation was committed on December 20.
**Learned:** Routing fractions, task-quality requirements and how optimization levers interact.
**Stuck on:** Understanding the recommendations and preventing double-counting.
**Tomorrow:** Implement AI intake, improve results and start the backend.

## Day 6 — 2026-12-20
**Hours worked:** 3.5
**Shipped today:** Committed the completed cost engine and recommendations, AI-powered workload intake, model comparison dashboard and initial Neon/Resend lead capture and abuse protection.
**Learned:** Structured LLM responses, transactional email, lead generation and persistent database-backed admission limits.
**Stuck on:** Invalid AI responses and API errors; live database/email verification pending.
**Tomorrow:** Configure integrations, verify the app, complete sharing and finish documentation.

## Post-window follow-up — 2026-12-21
**Hours worked:** Approximately 4 (original estimate).
**Shipped today:** Resolved the Neon schema issue; added more abuse protection, public report sharing, copy link, social metadata and PNG generation; fixed accidental numeric form changes. The previous recorded test run passed 21 tests. Started the required documentation drafts.
**Learned:** Shared rate limiting, spend caps, public report privacy and metadata.
**Stuck on:** Resend test-sender restrictions, actual email delivery and remaining build/type issues.
**Tomorrow:** Finish documentation, real customer conversations, build fixes, deployment and final verification.

**Git history check:** Local author dates span all six days December 15–20, plus December 21. This does not confirm the evaluator's deadline or remote Git status. Do not backdate commits or present post-window work as earlier work.
