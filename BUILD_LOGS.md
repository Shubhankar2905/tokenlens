## Day 1 — 15-12-2026

**Hours worked:** 2.5

**Shipped today:** Understood the project requirements, decided on the project name TokenLens, selected the tech stack, and planned the initial folder structure.

**Learned:** LLM token pricing, input and output tokens, KV caching, prefix caching, batch processing, and model routing.

**Stuck on:** Understanding how LLM caching works and how to calculate the cost savings from repeated prompts.

**Tomorrow:** Build the workload input form, and start implementing the cost calculation engine.

## Day 2 — 16-12-2026
**Hours worked:** 4.5

**Shipped today:** Collected model pricing data for six AI providers, created the calculator page, implemented workload input fields using shadcn/ui, and moved reusable constants into a separate file.

**Learned:** Provider-specific pricing, model quality tiers, Base UI components, TypeScript type handling, and Git branching.

**Stuck on:** Understanding task-specific model quality tiers and planning the cost calculation engine. The cost engine could not be completed today.

**Tomorrow:** Complete multiple workload support, localStorage persistence, Zod validation, and implement the cost calculation engine. 



## Day 3 - 17-12-2026
**Hours worked**: 4.5

**Shipped Today**
- Implemented multiple workloads, localStorage persistence, and Zod validation.
- Built the baseline calculation engine with caching, batch processing, and savings calculations.
- Integrated the calculation engine with the results UI and workload-wise cost breakdown.

**Learned**
- Learned how to calculate LLM costs and implement optimization strategies.
- Understood Zod validation, React state management, and separation of business logic from UI.

**Stuck On**
- Handling overlapping caching and batch discounts without double-counting.
- Understanding TypeScript types and integrating validated data with the calculation engine.

**Tomorrow**
- Implement model recommendations based on task type and quality requirements.
- Compare alternative models and recommend cheaper options.
- Test calculation accuracy and handle edge cases.

## Day 4 - 18-12-2026
- Could not make progress on Day 4 due to travelling. Will resume development on Day 5.

## Day 5 - 19-12-2026

**Hours worked:** 3.5

**Shipped today:**
- Implemented model downgrade recommendations, model routing, and the 20% committed capacity discount.
- Improved the savings calculation engine to prevent double-counting and updated the results UI.

**Learned:**
- Understood model routing, task-specific quality requirements, and combining multiple optimization strategies.

**Stuck on:**
- Handling overlapping optimization discounts and understanding the model recommendation logic.

**Tomorrow:**
- Implement plain-English AI intake, improve the results dashboard, and start backend integration.


## Day 6 - 20-12-2026

**Hours worked:** 3.5

**Shipped today:**
- Implemented AI-powered workload extraction using Groq with Zod validation, inferred fields, and manual fallback.
- Improved the results dashboard with model comparisons, savings charts, and conditional CTAs.
- Implemented Neon and Resend integration, lead capture, report storage, rate limiting, and daily AI spending protection.

**Learned:**
- Learned about structured LLM responses, transactional emails, lead generation, and concurrency-safe spending limits using PostgreSQL.

**Stuck on:**
- Encountered invalid AI-generated responses and API errors during workload extraction. Live database and email verification remain pending.

**Tomorrow:**
- Configure Neon and Resend credentials, verify the complete application, and finish shareable report features.
- Complete remaining documentation, testing, deployment, and assignment submission.

## Day 7 - 21-12-2026

**Hours worked:** ~ 4  

**Shipped today:**
- Configured Neon and Resend, resolved database issues, and implemented API abuse protection.
- Implemented shareable reports, copy-link functionality, dynamic Open Graph images, and Twitter/X metadata.
- Successfully passed all 21 automated tests.

**Learned:**
- Learned about database-backed rate limiting, LLM spending caps, transactional emails, and dynamic metadata generation.
- Understood how to generate public reports without exposing personal information.

**Stuck on:**
- Verifying transactional email delivery and resolving existing TypeScript errors.

**Tomorrow:**
- Complete pricing sources, model-tier documentation, and README.
- Fix remaining build errors, deploy TokenLens, verify production functionality, and submit the assignment.