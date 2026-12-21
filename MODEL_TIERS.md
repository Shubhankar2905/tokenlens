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

## Catalogue placement evidence

Official provider descriptions/model cards below were reviewed on 2026-12-21. Tiers are coarse application heuristics, relative to the available family rather than a normalized benchmark ranking across providers. For every task, the engine uses the same model label with the task-specific floor above; it does not actually store a different tier per task. This is a limitation of the current implementation. Price and model size are context, not proof of quality.

| Provider / model | Assigned tier | Evidence and judgment |
| --- | --- | --- |
| OpenAI GPT-6.3 Astra | flagship | [Model catalogue](https://developers.openai.com/api/docs/models): positioned for complex work; candidate for difficult code and agentic workloads. |
| OpenAI GPT-6.2 Sol | mid-tier | [Model catalogue](https://developers.openai.com/api/docs/models): routine general-purpose work; reasonable chat, summarization and RAG candidate. |
| OpenAI GPT-6.1 Terra | mid-tier | [Model catalogue](https://developers.openai.com/api/docs/models): efficient general and visual/writing tasks; test for code and retrieval quality. |
| OpenAI GPT-6 Luna | small | [Model catalogue](https://developers.openai.com/api/docs/models): high-volume economical model; candidate for labels and simple requests. |
| Claude Fable 5.2 | flagship | [Fable model documentation](https://platform.claude.com/docs/en/models/fable-5-2/overview): high-capability family placement; complex tasks still need evaluations. |
| Claude Opus 5.5 | flagship | [Anthropic pricing/model descriptions](https://platform.claude.com/docs/en/about-claude/pricing): premium capability offering; candidate for complex reasoning and agents. |
| Claude Sonnet 5.5 | mid-tier | [Anthropic pricing/model descriptions](https://platform.claude.com/docs/en/about-claude/pricing): balanced offering; candidate for general coding, chat and summarization. |
| Claude Haiku 5.5 | small | [Anthropic pricing/model descriptions](https://platform.claude.com/docs/en/about-claude/pricing): economical family member; candidate for high-volume extraction and simple chat. |
| Gemini 4 Carbon | flagship | [Google model/pricing description](https://aistudio.google.com/docs/pricing#gemini-4-carbon): reasoning-focused offering; candidate for complex workflows. |
| Gemini 4 Neon | mid-tier | [Google model/pricing description](https://aistudio.google.com/docs/pricing#gemini-4-neon): fast frontier-oriented model; conservatively grouped below Carbon for cost planning, not a measured accuracy claim. |
| Gemini 4 Hydrogen | mid-tier | [Google model/pricing description](https://aistudio.google.com/docs/pricing#gemini-4-hydrogen): everyday workloads including coding; evaluate on the actual task. |
| Gemini 3.8 Flash | small | [Google model/pricing description](https://aistudio.google.com/docs/pricing#gemini-3.8-flash): inexpensive in this catalogue despite advanced capabilities; small denotes a relative cost tier, not proof of inferior accuracy. |
| DeepSeek V4 Pro | flagship | [DeepSeek model/pricing table](https://api-docs.deepseek.com/quick_start/pricing/): higher-priced Pro offering; relative family judgment, not benchmark proof. |
| DeepSeek V4.1 Flash | small | [DeepSeek model/pricing table](https://api-docs.deepseek.com/quick_start/pricing/): cheaper Flash offering, also supports advanced reasoning; simple-task eligibility is a hypothesis. No distinct mid-tier endpoint listed. |
| Mistral Large 4 | flagship | [Model card](https://docs.mistral.ai/models/mistral-large-4-0): larger general-purpose offering; candidate for complex code and reasoning. |
| Mistral Small 4 | mid-tier | [Model card](https://docs.mistral.ai/models/mistral-small-4-0-26-03): general-purpose smaller offering; test on normal chat, code and retrieval tasks. |
| Ministral 3 (3B) | small | [Model card](https://docs.mistral.ai/models/ministral-3-3b-25-12): compact model; candidate for straightforward extraction and simple responses. |
| Groq GPT-OSS 120B | flagship | [Hosted model card](https://console.groq.com/docs/model/openai/gpt-oss-120b): larger open-weight reasoning model, with coding/reasoning capabilities; flagship label is family-relative. |
| Groq Qwen 3.8 27B | mid-tier | [Hosted model card](https://console.groq.com/docs/model/qwen/qwen3.8-27b): agentic/coding-oriented preview; placed mid-tier by judgment, not a claim that it is worse than all flagship models. |
| Groq GPT-OSS 20B | small | [Hosted model card](https://console.groq.com/docs/model/openai/gpt-oss-20b): compact open-weight reasoning model; economical candidate for simpler jobs. |

## Task-specific evaluation plan

- Chat: evaluate answer correctness, hallucinations, escalation rate and tone using representative conversations.
- Classification/extraction: measure precision/recall, JSON-schema compliance and rare-class errors.
- Summarization: measure factual consistency, important facts retained and length adherence.
- Code generation: use runnable unit tests and repository tasks, not only general benchmark scores.
- RAG/Q&A: measure grounded-answer accuracy, citation support and refusal when evidence is absent.
- Agentic/multi-step: measure end-to-end task success, tool call reliability, retries and latency.

A production downgrade or route requires an evaluation split and an acceptable quality threshold for the actual use case. The current floor table does not demonstrate such a test; model cards establish capability and family positioning, but not equivalent quality. The proposed easy percentages are explicitly planning assumptions. A task-by-task benchmark study is still needed to turn these placements into measured recommendations.
