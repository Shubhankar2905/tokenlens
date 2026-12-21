# MVP 6 — Shareable reports

After calculating savings, click **Share Report**. `POST /api/reports` validates the workloads, recalculates the cost on the server and stores the result in the existing Neon `reports` table using a random UUID. No email submission, lead record, AI call or email delivery is required. Creating a report shares the existing lead admission limit (3 requests per IP per minute).

Copy the generated `/report/[id]` URL or open the public report. The share controls also appear on the public report. When available the browser's native share dialog can be used; otherwise the link can be copied or selected manually.

The report is an immutable calculation snapshot, not a live re-pricing. The public report and `/report/[id]/social-image` only read the saved result, never the lead table. No contact details are required or published. Anyone with the URL can view model names, volumes and savings, so do not share sensitive usage details. Pages are marked noindex; the URL is not access control.

The image route generates a 1200 × 630 PNG with estimated annual and monthly savings, percentage saved, and original and optimized monthly costs. `generateMetadata` uses the saved result to produce Open Graph fields and a Twitter/X large-image card, with absolute URLs based on `APP_URL`.

## Local and deployed verification

1. Ensure `db/schema.sql` has already been applied and `APP_URL` points to your app. There is no additional database migration.
2. Calculate savings and click Share Report without entering an email.
3. Copy the link and open it in an incognito window. Confirm the results match and no contact information appears.
4. Append `/social-image` to the report URL and open it to see the generated PNG.
5. After deployment, set `APP_URL` to your public HTTPS origin. Verify the page's Open Graph and Twitter meta tags, and preview the public URL in a social platform. Localhost links are not reachable by social crawlers.
