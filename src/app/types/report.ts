import { z } from "zod";
import { workloadSchema } from "@/app/types/workload";

// A public report needs workload data, not contact details or client-calculated prices.
export const reportRequestSchema = z.object({
  workloads: z.array(workloadSchema).min(1).max(20),
  includeCommitment: z.boolean(),
});
