# TokenLens

TokenLens helps developers, founders and engineering leads understand and reduce their monthly LLM API costs before changing their production stack. Enter one or more workloads manually or describe them in plain English; the calculator compares deterministic optimization plans across six providers and creates an estimated savings report that can be shared without email.

## Demo

- **Live deployment:** TODO — add the production HTTPS URL (open /calculator).
- **Demo video:** https://drive.google.com/file/d/1Kq7cqYD3ZDrOZ2RycmV8RDzWg_I4Tcn5/view?usp=sharing
- **Screenshots:** ## Screenshots

![TokenLens Screenshot 1](public/screenshots/image.png)

![TokenLens Screenshot 2](public/screenshots/Screenshot%202026-12-21%20213859.png)

![TokenLens Screenshot 3](public/screenshots/Screenshot%202026-12-21%20213909.png)

![TokenLens Screenshot 4](public/screenshots/Screenshot%202026-12-21%20213920.png)

![TokenLens Screenshot 5](public/screenshots/Screenshot%202026-12-21%20213928.png)

![TokenLens Screenshot 6](public/screenshots/Screenshot%202026-12-21%20213934.png)
  1. Workload form and AI intake (workload-form.png).
  2. Results dashboard, model comparisons and savings chart (results.png).
  3. Public report and social preview (shared-report.png).

## Quick start

Requirements: Node.js 24, npm, and optionally a Neon, Groq and Resend account.

```bash
npm ci
npm run dev
```

Open http://localhost:3000/calculator. Manual calculations work without external credentials. For AI, saving reports and email, copy `.env.example` to `.env.local`, configure the variables below, and run `db/schema.sql` in your Neon SQL editor.

| Variable | Purpose |
| --- | --- |
| GROQ_API_KEY | Dedicated server-side extraction API key |
| AI_INTAKE_ENABLED | Set false to turn AI off; manual calculation remains available |
| DATABASE_URL | Neon PostgreSQL connection string |
| IP_HASH_SECRET | Stable random secret of at least 32 characters for IP hashing |
| TRUSTED_IP_HEADER | Optional trusted private reverse proxy header; do not trust arbitrary client headers |
| RESEND_API_KEY | Server-only transactional email key |
| REPORT_FROM_EMAIL | Resend sender; verified domain needed for arbitrary recipients |
| APP_URL | Local origin or deployed public HTTPS origin used in report links |

Never commit `.env.local` or expose API keys via public environment variables. Resend's test sender is restricted to the account owner's email; verify a domain for a full production launch.

## Deploy

1. Create a Neon project and execute `db/schema.sql`.
2. Import the Git repository into a Next.js-compatible host (e.g. Vercel).
3. Configure the above environment variables on the host. Set APP_URL to the deployed HTTPS origin.
4. Run the checks below, resolve failures, deploy, then verify the calculator, AI fallback, report link, social preview and email delivery in production.

```bash
npm run lint
npx next typegen
npx tsc --noEmit --incremental false
npm test
npm run build
```

Deployment and verified transactional delivery are pending confirmation. Current build/type/lint status must be checked before submission.

## Stack

Next.js App Router, TypeScript, React, shadcn/ui, Tailwind CSS, Recharts, Zod, Groq, Neon PostgreSQL and Resend.

## Decisions

1. **Deterministic financial calculations instead of AI recommendations.** The LLM extracts information only; ordinary functions do the math. That makes the results reproducible and testable, but quality and routing assumptions require human validation.
2. **Static, cited model catalogue rather than live scraping.** Pricing and eligibility can be audited without relying on fragile API calls. The trade-off is that provider updates must be maintained manually.
3. **Manual form plus AI drafts.** Inferred values are marked and missing details remain editable. This adds a review step, but avoids calculating costs on unsupported guesses.
4. **One PostgreSQL database for reports, leads and abuse protection.** Durable atomic admissions avoid an extra Redis service; the trade-off is additional database round trips and a serialized budget-admission path.
5. **Email-free public snapshots.** Anyone can share a report without providing contact information. This improves distribution and trust, but snapshots may become outdated and anyone with the link can read the non-contact workload data.

## Documentation

- [Architecture](ARCHITECTURE.md), [Build log](BUILD_LOG.md), [Retrospective](RETRO.md), [Tests](TESTS.md)
- [Pricing sources](PRICING_SOURCES.md), [Model tiers](MODEL_TIERS.md), [Prompts](PROMPTS.md)
- [Abuse protection](ABUSE_PROTECTION.md), [Shareable reports](SHAREABLE_REPORTS.md)
- [GTM](GTM.md), [Unit economics](UNIT_ECONOMICS.md), [Landing copy](LANDING_COPY.md), [Metrics](METRICS.md)
