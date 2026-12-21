# Automated tests

The suite uses Node's built-in test runner via tsx and standard assertions. It includes 21 top-level tests: 14 cost/results, 6 intake/abuse and 1 sharing. No live paid services are required.

```bash
npm ci
npm test
```

For one file: `npx tsx --test src/app/lib/calculator.test.ts` (or substitute either of the other filenames).

## src/app/lib/calculator.test.ts (14)

| Test | Coverage |
| --- | --- |
| calculate cost uses list pricing only and does not require savings settings | Baseline math without optimization fields |
| baseline calculation ignores optimization settings and aggregates workloads | Multiple-line baseline |
| applies batch pricing first and caches only non-batch input tokens | Prevents cache/batch overlap |
| falls back to regular pricing for unsupported batch and honors zero cache price | Unsupported discount and valid zero rate |
| aggregates savings from total costs and safely handles zero baseline cost | Aggregate totals and division by zero |
| ignores batch and cache pricing when required prices are missing | Missing pricing fallback |
| recommends a cheaper eligible downgrade and prices caching and batching on the replacement | Uses replacement model rates |
| routes only the easy share to a small model and preserves the current model for the remainder | Traffic split and commitment math |
| frontier requirement prevents downgrade and routing and commitment is optional | Quality and commitment controls |
| combined savings reconcile across workloads without counting alternate plans | Total savings equals sum of exclusive incremental levers |
| does not downgrade an already-small model or a model below the quality floor | Eligibility edge cases |
| routing applies each model's own batch and cache rates to its traffic only | Segment-specific pricing |
| model comparison returns three distinct quality-eligible options ranked by standalone cost | Top-three comparison, ordering and reason |
| savings calls to action use the exact monthly thresholds | $50 and $1,000 boundary conditions |

## src/app/lib/intake.test.ts (6)

| Test | Coverage |
| --- | --- |
| accepts multiple workloads and preserves inferred labels in storage | Valid JSON and inference metadata |
| rejects invalid model IDs, negative tokens and invalid percentages | Invalid data and disallowed inferred field |
| missing fields remain editable but cannot be calculated | Draft versus complete schema |
| normalizes AI display names, numeric strings and missing values without inventing IDs | Safe normalization |
| AI disabled, invalid output, timeout and successful extraction | Mocked Groq/Neon; also invalid credentials, upstream throttling, spend/rate denials, DB failure, oversized and too-long input, no charged call after denial |
| request body limit counts bytes and does not trust Content-Length | Actual byte enforcement |

## src/app/lib/report.test.ts (1)

| Test | Coverage |
| --- | --- |
| email-free report creation, privacy, rate limits and social image | Mocked Neon; UUID links, stripped client IDs, stored volume, invalid IDs, dynamic metadata, Twitter card, PNG dimensions and denied admission |

## Verification

Local verification on 2026-12-21: `npm test` passed 21/21 tests (0 failures). CI must still be checked against the final submitted commit. See workflow at `.github/workflows/ci.yml`.

Still needed: live Neon integration and concurrent admission tests in an isolated database, actual Resend delivery and public link verification, mobile/keyboard browser checks and social preview in a real crawler. Mocks validate application behavior; they do not prove external service availability, SQL concurrency, real billing or email delivery.
