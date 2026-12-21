import { randomUUID } from "node:crypto";
import { checkAbuse, readLimitedJson, MAX_REQUEST_BYTES } from "@/app/lib/abuse-protection";
import { queryDatabase } from "@/app/lib/db";
import { calculateTotalCost, getSavingsOpportunity } from "@/app/lib/calculator";
import { leadRequestSchema } from "@/app/types/lead";
import { sendReportEmail } from "@/app/lib/report-email";

export async function POST(request: Request) {
  const { body, tooLarge } = await readLimitedJson(request, MAX_REQUEST_BYTES);
  const input = leadRequestSchema.safeParse(body);
  const blocked = await checkAbuse(request, "leads");
  if (blocked) return blocked;
  if (tooLarge) return Response.json({ error: "Report request is too large. Reduce the number of workloads or shorten your contact details." }, { status: 413 });
  if (!input.success) return Response.json({ error: "Enter a valid email and report details (up to 20 workloads)." }, { status: 400 });

  try {
    // Never use an arbitrary Host header to generate a link sent by email.
    const origin = new URL(process.env.APP_URL ?? "");
    if (origin.protocol !== "https:" && !(origin.protocol === "http:" && origin.hostname === "localhost")) {
      throw new Error("APP_URL must be HTTPS in production");
    }
    const { email, company, role, monthlySpendBand, workloads, includeCommitment } = input.data;
    // Recompute on the server. Only trusted catalogue prices go into saved reports.
    const safeWorkloads = workloads.map((workload, index) => ({ ...workload, id: `workload-${index + 1}` }));
    const results = calculateTotalCost(safeWorkloads, includeCommitment);
    const snapshot = results;
    const reportId = randomUUID();
    const reportUrl = new URL(`/report/${reportId}`, origin.origin).toString();

    // A single SQL statement stores both records atomically; personal details stay out of the report JSON.
    const [lead] = await queryDatabase<{ id: string }>(
      `WITH saved_report AS (
        INSERT INTO reports (id, result) VALUES ($1::uuid, $2::jsonb) RETURNING id
      ) INSERT INTO leads (report_id, email, company, role, monthly_spend_band, interest)
        SELECT id, $3, $4, $5, $6, $7 FROM saved_report RETURNING id::text`,
      [reportId, JSON.stringify(snapshot), email, company || null, role || null, monthlySpendBand || null, getSavingsOpportunity(results.totalSavings)],
    );
    if (!lead) throw new Error("Lead not saved");

    const emailSent = await sendReportEmail(email, reportUrl, reportId, results.totalSavings);
    if (emailSent) {
      // A status update failure must not hide a report that was already saved and emailed.
      await queryDatabase("UPDATE leads SET email_sent = true WHERE id = $1::uuid", [lead.id]).catch(() => undefined);
    }
    return Response.json({ reportUrl, emailSent }, { status: 201 });
  } catch {
    return Response.json({ error: "Could not save your report. Please try again later." }, { status: 503 });
  }
}
