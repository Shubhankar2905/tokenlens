import { randomUUID } from "node:crypto";
import { checkAbuse, MAX_REQUEST_BYTES, readLimitedJson } from "@/app/lib/abuse-protection";
import { calculateTotalCost } from "@/app/lib/calculator";
import { queryDatabase } from "@/app/lib/db";
import { getReportUrl } from "@/app/lib/reports";
import { reportRequestSchema } from "@/app/types/report";

export async function POST(request: Request) {
  const { body, tooLarge } = await readLimitedJson(request, MAX_REQUEST_BYTES);
  // Report creation shares the existing lead rate limit; no database migration needed.
  const blocked = await checkAbuse(request, "leads");
  if (blocked) return blocked;
  if (tooLarge) return Response.json({ error: "Report request is too large." }, { status: 413 });
  const input = reportRequestSchema.safeParse(body);
  if (!input.success) return Response.json({ error: "Enter valid report details (up to 20 workloads)." }, { status: 400 });

  try {
    const id = randomUUID();
    const reportUrl = getReportUrl(id);
    // Recalculate server-side with the catalogue and strip client-provided workload IDs.
    const workloads = input.data.workloads.map((workload, index) => ({ ...workload, id: `workload-${index + 1}` }));
    const results = calculateTotalCost(workloads, input.data.includeCommitment);
    // Save only the results; do not create a lead or send an email.
    await queryDatabase("INSERT INTO reports (id, result) VALUES ($1::uuid, $2::jsonb)", [id, JSON.stringify(results)]);
    return Response.json({ reportUrl }, { status: 201 });
  } catch {
    return Response.json({ error: "Could not create a shareable report. Please try again later." }, { status: 503 });
  }
}
