import { z } from "zod";
import { reportRequestSchema } from "@/app/types/report";

export const spendBands = ["Under $50", "$50–$499", "$500–$999", "$1,000–$4,999", "$5,000+"] as const;

export const leadRequestSchema = reportRequestSchema.extend({
  email: z.string().trim().max(254).pipe(z.email()),
  company: z.string().trim().max(100).optional(),
  role: z.string().trim().max(100).optional(),
  monthlySpendBand: z.union([z.enum(spendBands), z.literal("")]).optional(),
});
