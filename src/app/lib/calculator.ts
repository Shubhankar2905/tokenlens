import { z } from "zod";
import { models } from "@/app/data/models";
import { workloadSchema } from "@/app/types/workload";

type ValidatedWorkload = z.infer<typeof workloadSchema>;

const TOKENS_PER_MILLION = 1_000_000;

export function calculateWorkloadCost(
  workload: ValidatedWorkload
) {
  const model = models.find(
    (model) =>
      model.id === workload.modelId &&
      model.provider === workload.provider
  );

  if (!model) {
    throw new Error("Model not found");
  }

  const monthlyInputTokens =
    workload.monthlyRequests * workload.inputTokens;

  const monthlyOutputTokens =
    workload.monthlyRequests * workload.outputTokens;

  const inputCost =
    (monthlyInputTokens / TOKENS_PER_MILLION) *
    model.inputPrice;

  const outputCost =
    (monthlyOutputTokens / TOKENS_PER_MILLION) *
    model.outputPrice;

  const baselineCost = inputCost + outputCost;
  const cachedInputPrice = model.supportsCaching
    ? model.cachedInputPrice
    : undefined;
  const batchInputPrice = model.supportsBatch
    ? model.batchInputPrice
    : undefined;
  const batchOutputPrice = model.supportsBatch
    ? model.batchOutputPrice
    : undefined;
  const canCache = cachedInputPrice != null;
  const canBatch = batchInputPrice != null && batchOutputPrice != null;

  const batchFraction = canBatch
    ? workload.batchEligiblePercentage / 100
    : 0;
  const nonBatchFraction = 1 - batchFraction;
  const batchInputTokens = monthlyInputTokens * batchFraction;
  const batchOutputTokens = monthlyOutputTokens * batchFraction;
  const nonBatchInputTokens = monthlyInputTokens * nonBatchFraction;

  // Repeated prefix tokens are assumed to receive cache hits.
  const cachedInputTokens = canCache
    ? nonBatchInputTokens * (workload.repeatedPrefixPercentage / 100)
    : 0;
  const regularInputTokens = nonBatchInputTokens - cachedInputTokens;
  const regularOutputTokens = monthlyOutputTokens - batchOutputTokens;

  const regularInputCost =
    (regularInputTokens / TOKENS_PER_MILLION) * model.inputPrice;
  const cachedInputCost =
    (cachedInputTokens / TOKENS_PER_MILLION) *
    (cachedInputPrice ?? model.inputPrice);
  const batchInputCost =
    (batchInputTokens / TOKENS_PER_MILLION) *
    (batchInputPrice ?? model.inputPrice);
  const regularOutputCost =
    (regularOutputTokens / TOKENS_PER_MILLION) * model.outputPrice;
  const batchOutputCost =
    (batchOutputTokens / TOKENS_PER_MILLION) *
    (batchOutputPrice ?? model.outputPrice);

  const optimizedCost =
    regularInputCost +
    cachedInputCost +
    batchInputCost +
    regularOutputCost +
    batchOutputCost;
  const cachingSavings =
    (cachedInputTokens / TOKENS_PER_MILLION) *
    (model.inputPrice - (cachedInputPrice ?? model.inputPrice));
  const batchSavings =
    (batchInputTokens / TOKENS_PER_MILLION) *
      (model.inputPrice - (batchInputPrice ?? model.inputPrice)) +
    (batchOutputTokens / TOKENS_PER_MILLION) *
      (model.outputPrice - (batchOutputPrice ?? model.outputPrice));
  const totalSavings = baselineCost - optimizedCost;
  const savingsPercentage =
    baselineCost === 0 ? 0 : (totalSavings / baselineCost) * 100;

  return {
    workloadId: workload.id,
    modelId: model.id,
    modelName: model.name,
    provider: model.provider,
    monthlyInputTokens,
    monthlyOutputTokens,
    inputCost,
    outputCost,
    baselineCost,
    optimizedCost,
    cachingSavings,
    batchSavings,
    totalSavings,
    savingsPercentage,
  };
}

export function calculateTotalCost(
  workloads: ValidatedWorkload[]
) {
  const results = workloads.map((workload) =>
    calculateWorkloadCost(workload)
  );

  const totalBaselineCost = results.reduce(
    (total, result) => total + result.baselineCost,
    0
  );

  const totalOptimizedCost = results.reduce(
    (total, result) => total + result.optimizedCost,
    0
  );

  const totalCachingSavings = results.reduce(
    (total, result) => total + result.cachingSavings,
    0
  );

  const totalBatchSavings = results.reduce(
    (total, result) => total + result.batchSavings,
    0
  );

  const totalSavings = totalBaselineCost - totalOptimizedCost;
  const savingsPercentage =
    totalBaselineCost === 0
      ? 0
      : (totalSavings / totalBaselineCost) * 100;

  const totalInputTokens = results.reduce(
    (total, result) => total + result.monthlyInputTokens,
    0
  );

  const totalOutputTokens = results.reduce(
    (total, result) => total + result.monthlyOutputTokens,
    0
  );

  return {
    workloads: results,
    totalBaselineCost,
    totalOptimizedCost,
    totalCachingSavings,
    totalBatchSavings,
    totalSavings,
    savingsPercentage,
    totalInputTokens,
    totalOutputTokens,
  };
}