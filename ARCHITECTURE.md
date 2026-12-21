# Architecture

## System diagram

```mermaid
flowchart TD
    U[User] --> F[Next.js calculator / WorkForm]
    F <--> LS[Browser localStorage]
    F -->|Optional description| I[POST /api/intake]
    I --> V[Size check and Zod validation]
    V --> A[Atomic Neon admission]
    A -->|Allowed| G[Groq GPT-OSS 20B]
    G --> Z[Normalize and validate JSON]
    Z -->|Editable draft and inferred fields| F
    I -->|Disabled / failed / blocked| F
    F -->|Explicit calculate action| C[Deterministic cost engine]
    M[Static model catalogue and policy] --> C
    C --> R[Results dashboard]
    R -->|Share without email| S[POST /api/reports]
    R -->|Email report / price-drop interest| L[POST /api/leads]
    S --> A2[Neon admission and server recalculation]
    L --> A2
    A2 --> D[(Neon reports and leads)]
    L --> E[Resend transactional email]
    D --> P[Public report /report/id]
    D --> O[Dynamic Open Graph PNG]
    E -->|Report URL| U
```

## Data flow and boundaries

1. The calculator stores editable workloads in browser localStorage; no user account is needed.
2. The optional intake request sends a description to the server. Groq receives the fixed system prompt containing available provider/model IDs and the description. The server normalizes the JSON and validates the draft with Zod; missing values are editable, inferred values are labelled. Failure returns a manual fallback.
3. The user explicitly starts calculation. The model catalogue, workload schema and quality rules feed pure calculation functions in `src/app/lib/calculator.ts`. A baseline calculation uses list prices; savings chooses a keep, downgrade or routing plan, then batch, non-batch cache reads and optional commitment. Alternative model plans never stack.
4. The dashboard displays monthly and annual totals, line-level reasons, comparison options, saving contributions and a CTA based on estimated monthly savings.
5. Sharing or emailing sends structured workloads and the commitment setting to the server, not a trusted client-supplied total. Server-side recalculation and validation precede saving an immutable report snapshot with a UUID. Lead PII is stored separately.
6. Public pages and social image metadata read the saved snapshot only. Resend receives the recipient and report link after the record is saved; if sending fails, the saved link is still usable. An unlisted public URL is not private access control.

## Why this stack

| Choice | Reason and trade-off |
|---|---|
| Next.js App Router | One TypeScript project for UI, server APIs, report pages and metadata; server and client boundaries must remain explicit. |
| React, shadcn/ui, Tailwind | Reusable responsive form components without building accessibility primitives from scratch; UI still needs keyboard/mobile review. |
| Zod and TypeScript | Share validation constraints between input, generated JSON and report APIs; runtime validation catches what static types cannot. |
| Groq GPT-OSS 20B | A low-cost extraction model with JSON output; extraction accuracy still requires review. |
| Neon | Durable hosted PostgreSQL; one database handles transactions, rate limits and snapshots via parameterized SQL over HTTPS. |
| Resend | Simple server-side transactional API; verified sender and successful delivery are external dependencies. |
| Recharts | Visualize numeric savings without custom chart rendering; ensure a text alternative for accessibility. |

## Bounding LLM cost and latency

Only intake calls the LLM. The description is capped at 4,000 characters, the body at 32,000 bytes, and the completion at 4,096 tokens. A single request has a 20-second Groq timeout, no automatic retry, and must pass database-backed rate limiting (five requests/IP/minute). The database atomically reserves $0.05 of worst-case cost against a $5 rolling 25-hour capacity (100 admissions); reservations are not refunded even on errors. This assumes one durable database and a dedicated key at documented model prices. If admission cannot be verified, the AI endpoint fails closed. Manual calculations stay available. Lead/report creation shares three submissions/IP/minute and does not call the LLM. See [ABUSE_PROTECTION.md](ABUSE_PROTECTION.md) for statuses and limitations.

## Scaling to 10,000 reports per day

10,000 per day averages roughly 0.12 reports/second, but campaigns create bursts. Start by measuring p95 endpoints, database lock waits, errors, storage growth, AI budget denials and email delivery. Keep the manual calculator client-side. The current budget allows only 100 AI admissions in a 25-hour window; do not silently raise it. Estimate actual token costs and request explicit budget approval before increasing AI capacity; otherwise offer manual entry, with the quota indicated clearly.

Separate email dispatch using a durable outbox and worker with idempotency keys and bounded retries. Cache immutable public pages and social PNGs at the CDN; persist pre-generated images only if demand justifies the storage. Use connection pooling or a more suitable DB transport if Neon SQL-over-HTTPS latency grows. Partition or prune admission records, add observability and test real concurrent reservations before changing locks. Add a trusted edge WAF and bot protection, privacy-aware analytics and retention policies. Introduce a separately versioned catalogue and record its version in every report to support historical reproducibility. Before any expansion, load-test the database and verify delivery using a verified email domain.

## Known limitations

- Global tier labels and per-task minimums are heuristics, not measured task-specific accuracy.
- Cache hit rate, write/storage fees, long-context bands and routing overhead are simplified.
- The report is a projection from user-entered values rather than a connection to real billing data.
- The automated tests mock external services; actual concurrency, deployment and email delivery require live verification.
