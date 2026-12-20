import { z } from "zod";
import { models } from "@/app/data/models";
import { workloadStorageSchema, workloadFieldNames } from "@/app/types/workload";
import { providers, taskTypes, qualityRequirements } from "@/app/constants/workform";

export const MAX_DESCRIPTION_LENGTH = 4000;

// A draft can have missing fields. The existing calculator validates them again.
export const intakeWorkloadSchema = workloadStorageSchema.omit({ id: true }).extend({
  monthlyRequests: z.union([z.number().int().positive(), z.literal("")]),
  inputTokens: z.union([z.number().int().nonnegative(), z.literal("")]),
  outputTokens: z.union([z.number().int().nonnegative(), z.literal("")]),
  repeatedPrefixPercentage: z.number().int().min(0).max(100),
  batchEligiblePercentage: z.number().int().min(0).max(100),
  inferredFields: z.array(z.enum(workloadFieldNames)),
}).strict().refine((workload) => {
  if (!workload.modelId) return true;
  return models.some((model) => model.id === workload.modelId && model.provider === workload.provider);
}, { path: ["modelId"], message: "Unknown model or provider mismatch." });

export const intakeResponseSchema = z.object({
  workloads: z.array(intakeWorkloadSchema).min(1).max(8),
}).strict();

export const intakeRequestSchema = z.object({
  description: z.string().trim().min(1).max(MAX_DESCRIPTION_LENGTH),
});

export type IntakeWorkload = z.infer<typeof intakeWorkloadSchema>;

// Accept simple formatting differences without accepting invented models or invalid numbers.
export function normalizeIntakeResponse(data: unknown): unknown {
  if (!data || typeof data !== "object" || !("workloads" in data) || !Array.isArray(data.workloads)) return data;
  function normalizeOption(value: unknown, options: readonly { id: string; name: string }[]) {
    if (typeof value !== "string") return value ?? "";
    const text = value.trim().toLowerCase();
    return options.find((option) => option.id.toLowerCase() === text || option.name.toLowerCase() === text)?.id ?? value;
  }

  return {
    ...data,
    workloads: data.workloads.map((item: unknown) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return item;
      const workload = { ...item } as Record<string, unknown>;
      workload.provider = normalizeOption(workload.provider, providers);
      workload.modelId = normalizeOption(workload.modelId, models.filter((model) => model.provider === workload.provider));
      workload.taskType = normalizeOption(workload.taskType, taskTypes);
      workload.qualityRequirement = normalizeOption(workload.qualityRequirement, qualityRequirements);

      // Preserve AI inference metadata; if omitted, flag populated values for review.
      const inferred = Array.isArray(workload.inferredFields) ? [...workload.inferredFields] : [...workloadFieldNames];
      for (const field of ["monthlyRequests", "inputTokens", "outputTokens", "repeatedPrefixPercentage", "batchEligiblePercentage"]) {
        const value = workload[field];
        if (typeof value === "string" && /^\d+$/.test(value.trim())) workload[field] = Number(value);
        else if (value == null || value === "") {
          if (field.endsWith("Percentage")) {
            workload[field] = 0;
            if (!inferred.includes(field)) inferred.push(field);
          } else workload[field] = "";
        }
      }
      workload.inferredFields = inferred.filter((field) => typeof field !== "string" || workload[field] !== "");
      return workload;
    }),
  };
}
