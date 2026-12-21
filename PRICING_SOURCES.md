# Pricing sources

All amounts are USD per 1 million tokens. The tables reproduce the actual catalogue in `src/app/data/models.ts` (20 models, six providers). Original catalogue verification date: 2026-12-16; official source pages reviewed again for this draft on 2026-12-21. Standard text API pricing is used, not subscriptions. A dash means no corresponding discount is modeled, not necessarily that a provider never offers it.

## OpenAI

[Official pricing](https://developers.openai.com/api/docs/pricing) — checked 2026-12-21.

| Model ID | Input | Output | Cache read | Batch input | Batch output |
| --- | ---: | ---: | ---: | ---: | ---: |
| gpt-6.3-astra | 8.00 | 40.00 | 0.40 | 4.00 | 20.00 |
| gpt-6.2-sol | 2.00 | 10.00 | 0.10 | 1.00 | 5.00 |
| gpt-6.1-terra | 1.00 | 5.00 | 0.05 | 0.50 | 2.50 |
| gpt-6-luna | 0.10 | 0.50 | 0.01 | 0.05 | 0.25 |

Short-duration cache read prices are modeled; extended cache writes (30 minutes and 12 hours respectively) are not included: Astra $10/$20, Sol $2.50/$5, Terra $1.25/$2.50, Luna $0.125/$0.25. Batch: see the standard/batch pricing tables at the same URL.

## Anthropic

[Official pricing](https://platform.claude.com/docs/en/about-claude/pricing) — checked 2026-12-21.

| Model ID | Input | Output | Cache read | Batch input | Batch output | Cache write 5m / 1h (not modeled) |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| claude-fable-5-2 | 8.00 | 40.00 | 0.20 | 4.00 | 20.00 | 10.00 / 16.00 |
| claude-opus-5-5 | 4.00 | 20.00 | 0.20 | 2.00 | 10.00 | 5.00 / 8.00 |
| claude-sonnet-5-5 | 2.00 | 10.00 | 0.10 | 1.00 | 5.00 | 2.50 / 4.00 |
| claude-haiku-5-5 | 0.10 | 0.50 | 0.01 | 0.05 | 0.25 | 0.125 / 0.20 |

Batch is modeled at 50% of list pricing. The source describes cache write premiums and pricing bands; the engine uses the base band, not premium long-context rates.

## Google Gemini

Each row has its official pricing page section — checked 2026-12-21.

| Model ID and source | Input | Output | Cache read | Batch input | Batch output |
| --- | ---: | ---: | ---: | ---: | ---: |
| [gemini-4-carbon](https://aistudio.google.com/docs/pricing#gemini-4-carbon) | 4.00 | 20.00 | 0.20 | 2.00 | 10.00 |
| [gemini-4-neon](https://aistudio.google.com/docs/pricing#gemini-4-neon) | 3.00 | 15.00 | 0.15 | 1.50 | 7.50 |
| [gemini-4-hydrogen](https://aistudio.google.com/docs/pricing#gemini-4-hydrogen) | 1.50 | 7.50 | 0.075 | 0.75 | 3.75 |
| [gemini-3.8-flash](https://aistudio.google.com/docs/pricing#gemini-3.8-flash) | 0.75 | 3.75 | 0.075 | 0.375 | 1.875 |

The Flash rates are time-limited through 2026-12-31; the pricing page indicates higher rates starting January 1, 2027. Cache storage ($0.50 per million token-hours for the applicable temporary rate, $1 thereafter) and announced future Gemini 4 cache-write fees are not modeled. Recheck before using these figures for annual forecasts. The annual figure assumes unchanged rates.

## Mistral

[Official inference pricing](https://docs.mistral.ai/inference/pricing) and [Batch processing](https://docs.mistral.ai/inference/batch-processing) — checked 2026-12-21.

| Model ID | Input | Output | Cache read | Batch input | Batch output |
| --- | ---: | ---: | ---: | ---: | ---: |
| mistral-large-4-0 | 0.70 | 2.10 | 0.07 | 0.35 | 1.05 |
| mistral-small-latest | 0.15 | 0.60 | — | 0.075 | 0.30 |
| ministral-3b-latest | 0.10 | 0.10 | — | 0.05 | 0.05 |

The catalogue conservatively omits unconfigured cache pricing for the two smaller models; no separate cache write charge is included. Batch values apply the published half-price assumption to base text processing. The latest aliases may change; verify the target model version and aliases before release. This is not an exhaustive list of newer Mistral models.

## DeepSeek

[Official pricing](https://api-docs.deepseek.com/quick_start/pricing/) — checked 2026-12-21.

| Model ID | Input (cache miss) | Output | Cache hit | Batch input | Batch output |
| --- | ---: | ---: | ---: | ---: | ---: |
| deepseek-v4-pro | 1.32 | 3.96 | 0.044 | — | — |
| deepseek-flash | 0.30 | 1.20 | 0.006 | — | — |

Peak standard rates; time-dependent off-peak discounts are excluded. Cache misses are priced at standard input rates. The source lists two distinct API offerings; no unsupported mid-tier ID or batch rate was invented. This is a known exception to the three-per-provider requirement.

## Groq (hosted open-weight)

Each row links its official model card; see [batch documentation](https://console.groq.com/docs/batch) for supported models and 50% batch pricing — checked 2026-12-21.

| Model ID and source | Input | Output | Cache read | Batch input | Batch output |
| --- | ---: | ---: | ---: | ---: | ---: |
| [openai/gpt-oss-120b](https://console.groq.com/docs/model/openai/gpt-oss-120b) | 0.33 | 0.71 | 0.17 | 0.165 | 0.355 |
| [qwen/qwen3.8-27b](https://console.groq.com/docs/model/qwen/qwen3.8-27b) | 0.80 | 4.00 | — | — | — |
| [openai/gpt-oss-20b](https://console.groq.com/docs/model/openai/gpt-oss-20b) | 0.17 | 0.36 | 0.09 | 0.085 | 0.18 |

No cache write surcharge is modeled. Qwen is a preview offering; availability and prices may change. The 20B model also powers intake.

## Calculation assumptions and maintenance

- The baseline is list-priced input and output; no existing commercial discounts are measured.
- Batch applies first to eligible traffic; cache reads apply only to the repeated prefix on non-batch traffic. The engine assumes eligible prefixes actually hit. Published cache eligibility, minimum prefix size, cache writes, expiry/storage, reasoning tokens, premium context and extra tool charges can affect actual bills.
- Meterline is fictional: 20% off remaining optimized spend is an assignment scenario, not a published provider price. Applying to the subtotal instead of subtracting 20% of the original list cost prevents overlapping savings; this interpretation should be made clear to reviewers.
- Prices are a dated snapshot. Recheck the official links before submission and update the catalogue and this document together. No model catalogue numbers were changed during this documentation pass.
