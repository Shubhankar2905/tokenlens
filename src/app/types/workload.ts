import { z } from "zod";
import type { Provider } from "@/app/types/model";
import { models } from "@/app/data/models";
import {
  providers,
  qualityRequirements,
  taskTypes,
} from "@/app/constants/workform";

export type TaskType = (typeof taskTypes)[number]["id"];
export type QualityRequirement = (typeof qualityRequirements)[number]["id"];

export const workloadFieldNames = ["provider", "modelId", "monthlyRequests", "inputTokens", "outputTokens", "taskType", "qualityRequirement", "repeatedPrefixPercentage", "batchEligiblePercentage"] as const;

export interface Workload {
  id: string;
  provider: Provider | "";
  modelId: string;
  monthlyRequests: number | "";
  inputTokens: number | "";
  outputTokens: number | "";
  taskType: TaskType | "";
  qualityRequirement: QualityRequirement | "";
  repeatedPrefixPercentage: number;
  batchEligiblePercentage: number;
  inferredFields?: WorkloadField[];
}

export type WorkloadField = (typeof workloadFieldNames)[number];

const isProvider = (value: string): value is Provider =>
  providers.some((provider) => provider.id === value);
const isTaskType = (value: string): value is TaskType =>
  taskTypes.some((taskType) => taskType.id === value);
const isQualityRequirement = (value: string): value is QualityRequirement =>
  qualityRequirements.some((requirement) => requirement.id === value);

const numericInputSchema = z
  .union([z.number(), z.string()])
  .transform((value) => (value === "" ? Number.NaN : Number(value)));

const nonNegativeIntegerSchema = numericInputSchema
  .pipe(z.number().int("Enter a whole number."))
  .pipe(z.number().min(0, "Enter zero or a positive number."));

const costFieldsSchema = z.object({
    id: z.string().min(1, "Workload ID is required."),
    provider: z
      .string()
      .refine(isProvider, "Select a valid provider."),
    modelId: z.string().min(1, "Select a valid model."),
    monthlyRequests: numericInputSchema
      .pipe(z.number().int("Enter a whole number."))
      .pipe(z.number().positive("Enter at least one request per month.")),
    inputTokens: nonNegativeIntegerSchema,
    outputTokens: nonNegativeIntegerSchema,
});

function validateModel(workload: { modelId: string; provider: string }, context: z.RefinementCtx) {
  const model = models.find((candidate) => candidate.id === workload.modelId && candidate.provider === workload.provider);
  if (!model) {
    context.addIssue({
      code: "custom",
      path: ["modelId"],
      message: "Select a model available from this provider.",
    });
  }
}

// Only usage and model are needed to calculate the current cost.
export const baselineWorkloadSchema = costFieldsSchema.superRefine(validateModel);

export const workloadSchema = costFieldsSchema.extend({
    taskType: z.custom<TaskType>((value) => typeof value === "string" && isTaskType(value), "Select a valid task type."),
    qualityRequirement: z.custom<QualityRequirement>((value) => typeof value === "string" && isQualityRequirement(value), "Select a valid quality requirement."),
    repeatedPrefixPercentage: z
      .number()
      .int("Choose a whole-number percentage.")
      .min(0, "Percentage must be at least 0.")
      .max(100, "Percentage must be no more than 100."),
    batchEligiblePercentage: z
      .number()
      .int("Choose a whole-number percentage.")
      .min(0, "Percentage must be at least 0.")
      .max(100, "Percentage must be no more than 100."),
  })
  // Check that the selected model belongs to the selected provider.
  .superRefine(validateModel);

const providerDraftSchema = z.custom<Provider | "">(
  (value) => typeof value === "string" && (value === "" || isProvider(value)),
);
const taskTypeDraftSchema = z.custom<TaskType | "">(
  (value) => typeof value === "string" && (value === "" || isTaskType(value)),
);
const qualityRequirementDraftSchema = z.custom<QualityRequirement | "">(
  (value) =>
    typeof value === "string" &&
    (value === "" || isQualityRequirement(value)),
);
const numberDraftSchema = z.union([z.number().finite(), z.literal("")]);

export const workloadStorageSchema = z.object({
  id: z.string().min(1),
  provider: providerDraftSchema,
  modelId: z.string(),
  monthlyRequests: numberDraftSchema,
  inputTokens: numberDraftSchema,
  outputTokens: numberDraftSchema,
  taskType: taskTypeDraftSchema,
  qualityRequirement: qualityRequirementDraftSchema,
  repeatedPrefixPercentage: z.number().min(0).max(100),
  batchEligiblePercentage: z.number().min(0).max(100),
  inferredFields: z.array(z.enum(workloadFieldNames)).optional(),
});
