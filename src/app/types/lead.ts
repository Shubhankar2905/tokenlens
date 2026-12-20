import { z } from "zod";
import { workloadSchema } from "@/app/types/workload";

export const spendBands = ["Under $50", "$50–$499", "$500–$999", "$1,000–$4,999", "$5,000+"] as const;

export const leadRequestSchema = z.object({
  email: z.string().trim().max(254).pipe(z.email()),
  company: z.string().trim().max(100).optional(),
  role: z.string().trim().max(100).optional(),
  monthlySpendBand: z.union([z.enum(spendBands), z.literal("")]).optional(),
  workloads: z.array(workloadSchema).min(1).max(20),
  includeCommitment: z.boolean(),
});
