# Metrics

## North Star

**Qualified reports that lead to a held discovery call per month.** TokenLens is a lead-generation tool for occasional LLM budget decisions, not a habit product. A valuable report reaches an engineering decision-maker, identifies a credible opportunity and leads to a discussion. Define qualification as a consenting lead with estimated monthly savings above $1,000 and a workload that can realistically be optimized, confirmed during a call. Count each unique lead once; report estimates are not proof of realized savings.

## Three input metrics

1. **Calculator completion rate** = unique users completing a valid savings calculation / unique users starting a workload. This captures form friction, AI accuracy and the manual fallback.
2. **Qualified opportunity rate** = reports above $1,000/month with a realistic optimization path / completed reports. This tests targeting and the depth of value rather than inflating reported savings.
3. **Held call conversion** = qualified leads who attend a call / qualified reports with a consenting lead. This reflects CTA relevance, follow-up quality and the fit of Meterline's offer.

## Instrument first

Track privacy-safe events for calculator start, extraction success/failure reason, valid calculation completed, savings band, share created, lead submitted and email accepted. Link a report ID to consented lead and booking outcomes server-side; track held calls in a CRM. Do not send email addresses, company names, free-text descriptions or raw workload inputs to third-party analytics. Document retention, and distinguish booked calls from attended calls and API email acceptance from delivery. Use a coarse savings band rather than exporting exact amounts. This instrumentation is proposed, not already implemented.

## Decision thresholds

For week one, target 25 completed reports, five shares and three qualified call requests. After at least 100 starts, a completion rate below 30% means pause distribution and fix onboarding. If 100 completed reports generate fewer than five plausible high-savings opportunities, reconsider the seed-stage target or narrow the use case. If at least 20 consenting qualified leads produce fewer than two held calls, test the CTA and personal follow-up. Revisit assumptions once actual calls close; do not optimize for page views or daily active users.
