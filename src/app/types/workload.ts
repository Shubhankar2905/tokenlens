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
}

export type WorkloadField = Exclude<keyof Workload, "id">;

const isProvider = (value: string): value is Provider =>
  providers.some((provider) => provider.id === value);
const isTaskType = (value: string): value is TaskType =>
  taskTypes.some((taskType) => taskType.id === value);
const isQualityRequirement = (
  value: string,
): value is QualityRequirement =>
  qualityRequirements.some((requirement) => requirement.id === value);

const numericInputSchema = z
  .union([z.number(), z.string()])
  .transform((value) => (value === "" ? Number.NaN : Number(value)));

const nonNegativeIntegerSchema = numericInputSchema
  .pipe(z.number().int("Enter a whole number."))
  .pipe(z.number().min(0, "Enter zero or a positive number."));

export const workloadSchema = z
  .object({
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
    taskType: z
      .string()
      .refine(isTaskType, "Select a valid task type."),
    qualityRequirement: z
      .string()
      .refine(isQualityRequirement, "Select a valid quality requirement."),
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
  .superRefine((workload, context) => {
    const model = models.find((candidate) => candidate.id === workload.modelId);

    if (!model || model.provider !== workload.provider) {
      context.addIssue({
        code: "custom",
        path: ["modelId"],
        message: "Select a model available from this provider.",
      });
    }
  });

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
  repeatedPrefixPercentage: z.number().finite().min(0).max(100),
  batchEligiblePercentage: z.number().finite().min(0).max(100),
});
