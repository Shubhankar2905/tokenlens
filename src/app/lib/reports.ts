import { cache } from "react";
import { z } from "zod";
import { queryDatabase } from "@/app/lib/db";
import type { calculateTotalCost } from "@/app/lib/calculator";

export function getReportUrl(id: string) {
  // Use the configured origin, not a potentially untrusted request Host header.
  const origin = new URL(process.env.APP_URL ?? "");
  if (origin.protocol !== "https:" && !(origin.protocol === "http:" && origin.hostname === "localhost")) {
    throw new Error("APP_URL must be HTTPS in production");
  }
  return new URL(`/report/${id}`, origin.origin).toString();
}

// Metadata and the page can reuse the same immutable snapshot within one render.
export const getSavedReport = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await queryDatabase<{ result: string }>(
    "SELECT result::text FROM reports WHERE id = $1::uuid", [id],
  );
  if (!row) return null;
  // Only the public result is read. Never select or join the leads table.
  return JSON.parse(row.result) as ReturnType<typeof calculateTotalCost>;
});

export function formatReportMoney(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}
