# Retrospective — first draft

These are suggested first-person drafts based on the actual repository, recorded build log and troubleshooting conversation. I need to review each answer before submitting, replace any wording that does not reflect my own experience, and choose my final self-ratings. No customer interviews or production success are claimed.

## 1. The hardest bug I hit and how I found it

The most frustrating integration bug was the lead form failing even though I had configured Neon. Instead of saving my report and sending the email, I saw the message "Lead capture is temporarily unavailable. Please try again later." At first, the UI gave me very little information about which service had failed. The flow involved a database, data validation, abuse protection and an email API, so changing the frontend was not a useful way to isolate the issue.

I looked at the server logs after adding more descriptive logging. The Neon request returned HTTP 400 with PostgreSQL code 42883, which means an undefined function. The log specifically pointed to the database schema. I executed the project's db/schema.sql in the configured Neon database and checked that the tokenlens_admit(text,text,boolean) function was present. The SQL editor returned the expected function signature. This resolved the immediate database admission problem; I then reached the separate state where a report was saved but email delivery could not be started. The interface gave me a saved link even though email failed.

My main lesson was to separate symptoms by boundary. An error response in the browser can hide a schema or configuration issue on the server. Logging the operation and status, without printing keys or personal data, made the error actionable. I would add an isolated integration test that applies the schema and exercises the real database admission and report flow. I still need to verify successful live transactional email delivery, so I would not describe the entire integration as solved.

## 2. A decision I reversed and what changed my mind

My initial approach to AI intake included a Redis-backed rate limiter and a spending reservation system. It was useful for demonstrating atomic reservations but introduced another infrastructure service that I did not understand well enough. I was already planning to store leads and reports in a PostgreSQL database, and I wanted the project to be something I could explain rather than just a collection of working snippets. During implementation I questioned why Redis had been added when the initial intake milestone did not need it.

I first narrowed the AI work to plain-English extraction and review, and later built abuse protection around Neon. The later implementation places persistent admissions in the same database as reports and leads. The database function uses an advisory transaction lock to serialize the admission decision; after checking the number of requests and the remaining global reservation budget it records an admission. Only then can the application call the paid LLM. This avoids independent app instances racing for the same budget.

Using PostgreSQL also has drawbacks. There is a round trip before intake, and a shared lock may become a bottleneck under heavy demand. But at current scale, reducing operational complexity and keeping reservations durable is more useful than optimizing a hypothetical high-throughput service. The reversal reinforced that I should start from the requirement, rather than adopting a technology simply because it is commonly used for a particular feature. I would reconsider a separate admission service only after measuring contention and operational cost.

## 3. How my intake prompt evolved

My first version of the AI intake hit an invalid workload response error during a request to /api/intake. The browser reported a 502 response. I did not have a preserved copy of the exact original description or the raw model output, so I cannot honestly claim to reproduce that original failure word for word. The following example reconstructs a relevant failure class that is now covered by an automated test.

Example input: "We use GPT-OSS 20B on Groq for 1,000 chats per month, with 200 input tokens and 100 output tokens per chat." A fragile extraction implementation might use "GPT-OSS 20B" as the model ID, return "1000" as a string, or use null for the quality requirement. These are illustrative responses, not a saved real response. The strict calculator expects the Groq provider and openai/gpt-oss-20b model ID, numeric counts and a valid quality selection.

The revised prompt includes an explicit catalogue of supported providers, model IDs and allowed enums. It instructs the model to preserve unknown fields as blanks, mark inferred values and produce one JSON object without recommendations or costs. The server normalizes recognized display names and numeric strings, converts unspecified values into editable blanks where permitted, and still validates the result with Zod. Invented model IDs and invalid ranges are rejected. The tests explicitly exercise these formatting differences.

The biggest improvement was treating the AI result as an editable draft, not ground truth. My next improvement would be collecting a small evaluation set of real workload descriptions and measuring field-level correctness and how often users correct the inferred values.

## 4. How I used AI coding tools

I used ChatGPT and the coding tools in this workspace to help me plan milestones, draft code, explain unfamiliar TypeScript, diagnose API errors, and write documentation. I also asked for simpler explanations of routing, traffic fractions, caching, batch eligibility, and how the Calculate buttons call the engine. My contribution included deciding the scope, creating the workload form and model catalogue, working through the implementation, reviewing behavior and choosing which features to tackle next. I should verify the exact tools and contributions listed here before submitting.

I found it important not to assume generated code was correct merely because it compiled or looked sophisticated. One concrete instance was that the calculator's normal Calculate Cost button had disappeared when optimization work was added. I noticed the functionality had changed and asked to restore it. I wanted two clear actions: current costs and savings, rather than a difference driven only by a commitment checkbox or button. The project now has distinct list-price and savings functions, and tests that ensure the baseline ignores optimization settings.

I also questioned the extra Redis dependency and requested a smaller implementation for the intake milestone. These experiences showed that AI can overcomplicate the solution or miss existing user interactions while adding functionality. I did not want the model itself to calculate financial recommendations. Those rely on explicit formulas, a source-backed model catalogue and tests that reconcile each lever with total savings.

I used AI to prepare this documentation draft, too. I must personally verify the reflections, source evidence, demo, deployment and real customer conversation notes; none should be presented as observed outcomes simply because an AI drafted them.

## 5. Self-rating

**Suggested ratings — confirm or replace with my own before submission.**

- **Discipline: 6/10.** I kept a dated build log, committed over multiple days and returned to the work after travelling, but several features were completed late and the final verification needs better planning.
- **Code quality: 6/10.** I separated validation, pricing, recommendations and report persistence, but some generated code was difficult for me to understand and existing type/lint failures must be addressed.
- **Design sense: 6/10.** I used a consistent component system, improved the results hierarchy and added shareable output, but the default landing page and a proper accessibility/mobile check remain unfinished.
- **Problem-solving: 7/10.** I narrowed debugging with server logs, resolved the database function problem and used incremental tests to reason about overlapping savings rather than relying on the AI response alone.
- **Product thinking: 6/10.** I made AI optional, offered honest low-savings messaging and removed the email requirement from sharing, but I still need three real conversations to validate whether users would actually act on the report.

Overall, I want to improve how I work under time pressure. I would reserve time earlier for deployment, interviews and tests rather than leaving all verification until the end. I would also implement fewer changes at once and make sure I can explain each critical function before moving on to the next milestone.
