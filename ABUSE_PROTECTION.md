# MVP 5 — Lead storage and abuse protection

## Database and email setup

1. Create a Neon PostgreSQL project and select its primary writable branch. Copy its PostgreSQL connection string to `DATABASE_URL` in `.env.local`.
2. Open the Neon SQL Editor for the same database and execute `db/schema.sql` once. This creates the reports, leads and request_admissions tables and the atomic admission function. No application data is removed by the setup script.
3. Create a Resend API key and configure `RESEND_API_KEY` and `REPORT_FROM_EMAIL` in `.env.local`. Use a verified sender/domain for sending to arbitrary users; the Resend test sender is restricted.
4. Set `APP_URL` to the public HTTPS origin of TokenLens. `http://localhost:3000` is only suitable for local development; recipients need a publicly accessible link.
5. Generate the IP hashing secret, for example using `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`, and set `IP_HASH_SECRET`. Use the same secret and database across application instances.
6. Keep `GROQ_API_KEY` dedicated to this application. Set `AI_INTAKE_ENABLED=false` to disable AI entirely. Never expose credentials through `NEXT_PUBLIC_` variables or commit `.env.local`.

The application uses Neon’s SQL-over-HTTPS endpoint via native fetch with parameterized SQL. No Redis, Prisma, additional driver packages or browser database access are required. See [Neon driver configuration](https://github.com/neondatabase/serverless/blob/main/CONFIG.md#fetchendpoint-string--host-string-port-number--string--string) and [Resend email API](https://resend.com/docs/api-reference/emails/send-email).

## Lead capture

The form submits email, optional company, role and monthly spend band, plus the validated workloads and commitment setting. The server recalculates the report, creates a random report UUID and inserts the report and lead in one SQL statement. Personal information lives in the lead table and is never returned from the public report route. The result is a saved snapshot; prices are not recalculated on subsequent views. Anyone with the random report URL can view the snapshot, so do not include confidential workload details.

After saving the report, the backend sends the report URL through Resend. If delivery is not accepted or configuration is missing, the saved report remains accessible via its link and the interface explicitly reports the email failure. Actual email delivery is not guaranteed by API acceptance. Price-drop interest is saved as a lead; automatic monitoring of provider prices is not implemented.

## Request limits

| Endpoint | Submissions per IP | Body limit | Other limits |
| --- | --- | --- | --- |
| POST /api/intake | 5 per rolling minute | 32,000 bytes | Description 1–4,000 characters; one fixed model call; 4,096 completion tokens |
| POST /api/leads | 3 per rolling minute | 32,000 bytes | Email 254 characters, company/role 100 characters each; 20 workloads; fixed spend bands |
| POST /api/reports | Shares the 3 per rolling minute lead limit | 32,000 bytes | 20 workloads, no email or LLM call |

Malformed/oversized requests consume the IP request allowance (when AI is enabled for intake) but do not reserve paid AI capacity or contact paid services. The backend checks both the declared request length and the actual bytes read, so a missing or understated Content-Length cannot bypass the limit. Oversized bodies receive HTTP 413; invalid form fields receive HTTP 400, unless the request is blocked earlier by the rate limiter or an unavailable database. The server uses Vercel's platform-set `x-vercel-forwarded-for` header when deployed there. On other hosts, optionally set `TRUSTED_IP_HEADER` only when a private reverse proxy overwrites that header and prevents direct access. Without a trusted IP, all such requests share a conservative bucket rather than trusting a spoofable header. Only a keyed hash of the IP is stored. Rate-limited requests receive HTTP 429 with `Retry-After: 60`; the manual form still works. For distributed bot traffic, a platform WAF can add further protection.

## Hard daily AI admission budget

Groq GPT-OSS 20B is the fixed extraction model. As documented in the [Groq model card](https://console.groq.com/docs/model/openai/gpt-oss-20b), input is $0.17 per million tokens and output is $0.36 per million tokens; the maximum context and output are 131,072 and 65,536 tokens respectively.

Conservatively reserving the entire maximum input and output separately gives $0.0458752 per request. The backend reserves **$0.05 per admitted call**, in integer microdollars. The global budget admits at most 100 calls per rolling 25 hours ($5 reserved), including calls that fail or time out. The extra hour is a conservative margin for delayed provider completion/billing. The actual API request caps completion at 4,096 tokens, does not ask for tools, and has a 20-second timeout; the reservation assumes a much larger worst case. No reservation is refunded.

PostgreSQL holds an endpoint-level advisory transaction lock while it removes expired admissions, checks the IP count and global reservations, and records the new reservation. Requests from concurrent instances cannot independently consume the same remaining budget. The reservation must commit successfully before any Groq call starts. The database clock is used and the admission rows survive process restarts. Automatic calls are not retried. A missing database, missing protection configuration, or a failed reservation blocks the paid service (HTTP 503). When the budget is exhausted the API returns HTTP 429 with a clear manual-input message, and old reservations expire without user intervention.

This is a hard, conservative application-level admission cap under the documented price/model limits, one shared durable database, and a dedicated key used only by TokenLens. It is not a provider-side account billing cap: direct usage of the same key elsewhere, a changed pricing model, database resets, or provider-side completion more than an hour after admission are outside its guarantee. Review the Groq model card before changing model or pricing. Groq's [provider spend limits](https://console.groq.com/docs/spend-limits) are monthly and organization-wide on paid accounts, not an individual key's daily budget; use one as an additional safeguard if available.

## What happens when protection blocks an action?

| Condition | Server response | User experience |
| --- | --- | --- |
| Too many submissions | 429 | Wait a minute and try again. |
| Daily AI allocation exhausted | 429 | AI intake is blocked until reservations expire; manual cost calculation and lead capture remain available. |
| Oversized request | 413 | Shorten the input. |
| Malformed input or out-of-range fields | 400 | Correct the fields. |
| Protection database unavailable | 503 | AI and lead submission fail closed; manual cost calculation remains available. |

## Verification

Apply `db/schema.sql` and configure credentials before using the protected endpoints. If the schema was already applied, no new SQL migration is required for the body-size improvements.

- `npm test` runs the calculator and intake tests, including mocked Neon admission responses for rate limiting, budget exhaustion, database failure, oversized bodies and invalid descriptions. Denied requests must not call Groq or Resend. These tests do not consume live AI budget or send emails.
- On a deployed instance with a trusted IP, confirm a sixth AI submission or fourth lead submission within one minute receives HTTP 429. Use invalid payloads to exercise the IP allowance without calling paid services or creating leads.
- Inspect the budget without modifying it in the Neon SQL Editor:

  ```sql
  SELECT count(*) FILTER (WHERE reserved_microdollars > 0) AS reserved_calls,
         coalesce(sum(reserved_microdollars), 0) / 1000000.0 AS reserved_usd
  FROM request_admissions
  WHERE endpoint = 'intake'
    AND created_at > now() - interval '25 hours';
  ```

Live database lock/concurrency behavior and provider-side billing are not verified by the mocked tests. Use an isolated test database for full integration testing of the cap; do not reset reservations or exhaust the live budget just to test it.
