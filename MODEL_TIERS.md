# Model tiers and recommendation policy

The calculator uses the model catalogue in `src/app/data/models.ts` and the deterministic task policy in `src/app/lib/model-policy.ts`. Flagship > mid-tier > small. The table below is a **provisional heuristic**, not a benchmark result; individual catalogue tier assignments still need to be independently backed by provider documentation or public benchmark evidence before submission. A model in an eligible tier is a candidate for testing, not a guarantee that it meets a particular application's accuracy or context requirements.

| Task | Good enough minimum | Cheapest that works minimum | Assumed easy traffic for routing | Rationale |
| --- | --- | --- | --- | --- |
| Chat | Mid-tier | Small | 50% | Routine FAQs and short replies |
| Classification/extraction | Small | Small | 80% | Simple labels and structured extraction |
| Summarization | Mid-tier | Small | 60% | Short summaries of straightforward content |
| Code generation | Mid-tier | Mid-tier | 20% | Simple snippets or boilerplate only |
| RAG/Q&A | Mid-tier | Small | 40% | Direct answers from retrieved passages |
| Agentic/multi-step | Flagship | Mid-tier | 10% | Isolated simple requests, not complex tool workflows |

Must stay frontier: no downgrade or routing regardless of task. A current model below the quality floor is flagged rather than silently replaced or downgraded. Small-model routing assumes easy requests have different requirements from the full workload. These splits are illustrative, not measured traffic distributions; validate with a representative evaluation set and a router before deploying.

## Savings calculation

1. Calculate baseline at the selected model's regular token prices.
2. Compare keeping the current model, replacing all traffic with an eligible lower-tier model, and routing the assumed easy share to a small model while keeping the remainder on the current model. Compare across the existing provider catalogue, using each plan's actual estimated batch/cache cost. A different provider may require migration, evaluation, and integration work. Reject model changes that increase list cost or post-batch/cache cost. Only the single cheapest plan is applied; alternatives are not added together.
3. Apply the chosen plan's supported batch prices to the batch-eligible share of its traffic. Apply cached-input prices only to repeated input on the remaining non-batch traffic. Assume uniform average token counts, batch eligibility and repeated-prefix shares across route segments, and cache hits on eligible prefixes. No additional batch/cache stacking, cache write charges, gateway overhead, or retries are modeled.
4. Apply the optional hypothetical Meterline 20% discount to the remaining optimized spend, assuming all of it qualifies. This is an assignment assumption, not a provider quote or guaranteed discount.

The result is baseline minus the final cost; each lever contributes only the incremental reduction at its stage. Full-replacement savings and routing savings are mutually exclusive for a workload.
