import { z } from "zod";
import { models } from "@/app/data/models";
import { workloadSchema, baselineWorkloadSchema } from "@/app/types/workload";
import type { AIModel } from "@/app/types/model";
import { getQualityPolicy, meetsTier, tierRank } from "./model-policy";

type ValidatedWorkload = z.infer<typeof workloadSchema>;
type BaselineWorkload = z.infer<typeof baselineWorkloadSchema>;
const TOKENS_PER_MILLION = 1_000_000;
export const COMMITTED_CAPACITY_DISCOUNT = 0.20;

export function getSavingsOpportunity(monthlySavings: number) {
  if (monthlySavings > 1000) return "meterline";
  if (monthlySavings < 50) return "price-drop";
  return "standard";
}

type Traffic = { model: AIModel; fraction: number };
type Strategy = "keep" | "downgrade" | "routing";

// Current model prices only: no caching, batching, routing or commitment.
function calculateCurrentWorkloadCost(workload: BaselineWorkload, model: AIModel) {
  const monthlyInputTokens = workload.monthlyRequests * workload.inputTokens;
  const monthlyOutputTokens = workload.monthlyRequests * workload.outputTokens;
  const inputCost = monthlyInputTokens / TOKENS_PER_MILLION * model.inputPrice;
  const outputCost = monthlyOutputTokens / TOKENS_PER_MILLION * model.outputPrice;
  return {
    workloadId: workload.id,
    modelName: model.name,
    provider: model.provider,
    monthlyInputTokens,
    monthlyOutputTokens,
    inputCost,
    outputCost,
    baselineCost: inputCost + outputCost,
  };
}

export function calculateBaselineCost(workloads: BaselineWorkload[]) {
  const results = [];
  let totalInputCost = 0;
  let totalOutputCost = 0;

  for (const workload of workloads) {
    const model = models.find((candidate) => candidate.id === workload.modelId && candidate.provider === workload.provider);
    if (!model) throw new Error("Model not found");
    const result = calculateCurrentWorkloadCost(workload, model);
    results.push(result);
    totalInputCost += result.inputCost;
    totalOutputCost += result.outputCost;
  }

  return {
    workloads: results,
    totalInputCost,
    totalOutputCost,
    totalBaselineCost: totalInputCost + totalOutputCost,
  };
}
// fraction is the fraction of total requests routed to this model, between 0 and 1.
function priceTraffic(workload: ValidatedWorkload, { model, fraction }: Traffic) {
  const input = workload.monthlyRequests * workload.inputTokens * fraction / TOKENS_PER_MILLION;

  const output = workload.monthlyRequests * workload.outputTokens * fraction / TOKENS_PER_MILLION;

  const listCost = input * model.inputPrice + output * model.outputPrice;

  // Each token receives at most one provider discount. Batch takes precedence.
  const batchInput = model.supportsBatch ? model.batchInputPrice : undefined;

  const batchOutput = model.supportsBatch ? model.batchOutputPrice : undefined;

  const batchFraction = batchInput != null && batchOutput != null &&
    input * batchInput + output * batchOutput < listCost
    ? workload.batchEligiblePercentage / 100 : 0;

  const cachedPrice = model.supportsCaching ? model.cachedInputPrice : undefined;

  const cachedInput = cachedPrice != null && cachedPrice < model.inputPrice
    ? input * (1 - batchFraction) * workload.repeatedPrefixPercentage / 100 : 0;

  const batchSavings = batchFraction * (
    input * (model.inputPrice - (batchInput ?? model.inputPrice)) +
    output * (model.outputPrice - (batchOutput ?? model.outputPrice))
  );

  const cachingSavings = cachedInput * (model.inputPrice - (cachedPrice ?? model.inputPrice));

  return { listCost, batchSavings, cachingSavings, cost: listCost - batchSavings - cachingSavings };
}

function priceStrategy(workload: ValidatedWorkload, strategy: Strategy, traffic: Traffic[]) {
  const costs = traffic.map((segment) => priceTraffic(workload, segment));
  return {
    strategy,
    traffic: traffic.map(({ model, fraction }) => ({
      modelId: model.id, modelName: model.name, provider: model.provider,
      tier: model.tier, percentage: fraction * 100,
    })),
    listCost: costs.reduce((sum, cost) => sum + cost.listCost, 0),
    batchSavings: costs.reduce((sum, cost) => sum + cost.batchSavings, 0),
    cachingSavings: costs.reduce((sum, cost) => sum + cost.cachingSavings, 0),
    cost: costs.reduce((sum, cost) => sum + cost.cost, 0),
  };
}

export function calculateWorkloadCost(workload: ValidatedWorkload, includeCommitment = true) {
  const model = models.find((candidate) => candidate.id === workload.modelId && candidate.provider === workload.provider);
  if (!model) throw new Error("Model not found");

  const current = calculateCurrentWorkloadCost(workload, model);
  const { monthlyInputTokens, monthlyOutputTokens, inputCost, outputCost, baselineCost } = current;
  const policy = getQualityPolicy(workload.taskType, workload.qualityRequirement);
  const keep = priceStrategy(workload, "keep", [{ model, fraction: 1 }]);
  const currentMeetsQuality = meetsTier(model, policy.minimumTier);

  // Full replacement and partial routing are alternatives, never stacked.
  const downgradeOptions = currentMeetsQuality ? models
    .filter((candidate) => tierRank[candidate.tier] < tierRank[model.tier] && meetsTier(candidate, policy.minimumTier))
    .map((candidate) => priceStrategy(workload, "downgrade", [{ model: candidate, fraction: 1 }]))
    .filter((candidate) => candidate.listCost < keep.listCost && candidate.cost < keep.cost)
    .sort((a, b) => a.cost - b.cost) : [];
  const downgrade = downgradeOptions[0] ?? null;

  const routingOptions = currentMeetsQuality && policy.easyShare > 0 && model.tier !== "small" ? models
    .filter((candidate) => candidate.tier === "small")
    .map((candidate) => priceStrategy(workload, "routing", [
      { model: candidate, fraction: policy.easyShare },
      { model, fraction: 1 - policy.easyShare },
    ]))
    .filter((candidate) => candidate.listCost < keep.listCost && candidate.cost < keep.cost)
    .sort((a, b) => a.cost - b.cost) : [];
  const routing = routingOptions[0] ?? null;
  const selected = [keep, ...downgradeOptions.slice(0, 1), ...routingOptions.slice(0, 1)]
    .sort((a, b) => a.cost - b.cost)[0];

  const modelSavings = keep.listCost - selected.listCost;
  const downgradeSavings = selected.strategy === "downgrade" ? modelSavings : 0;
  const routingSavings = selected.strategy === "routing" ? modelSavings : 0;
  const committedCapacitySavings = includeCommitment ? selected.cost * COMMITTED_CAPACITY_DISCOUNT : 0;
  const optimizedCost = selected.cost - committedCapacitySavings;
  const totalSavings = baselineCost - optimizedCost;

  // Compare standalone models against the same workload and quality floor.
  // These are comparison options only; they never change the selected savings plan.
  const modelOptions = models
    .filter((candidate) => meetsTier(candidate, policy.minimumTier))
    .map((candidate) => {
      const price = priceTraffic(workload, { model: candidate, fraction: 1 });
      const isCurrent = candidate.id === model.id && candidate.provider === model.provider;
      let tradeOff = "Comparable tier; benchmark on your real requests before switching.";
      if (isCurrent) tradeOff = "No migration; retain your existing model behavior.";
      else if (tierRank[candidate.tier] < tierRank[model.tier]) tradeOff = "Lower tier may reduce accuracy on harder requests; benchmark before switching.";
      else if (tierRank[candidate.tier] > tierRank[model.tier]) tradeOff = "Higher quality tier under our planning policy; actual accuracy is not guaranteed.";
      if (candidate.provider !== model.provider) tradeOff += " Requires a provider change.";
      return {
        modelId: candidate.id, modelName: candidate.name, provider: candidate.provider, tier: candidate.tier,
        inputPrice: candidate.inputPrice, outputPrice: candidate.outputPrice, monthlyCost: price.cost,
        listCost: price.listCost, isCurrent, tradeOff,
      };
    })
    .sort((a, b) => a.monthlyCost - b.monthlyCost)
    .slice(0, 3);

  let recommendationReason = "No eligible change reduces the estimated cost under these assumptions.";
  if (selected.strategy === "downgrade") {
    recommendationReason = `${selected.traffic[0].modelName} meets the planned ${policy.minimumTier} quality floor and is cheaper for this workload; validate accuracy before migration.`;
  } else if (selected.strategy === "routing") {
    recommendationReason = `Route ${selected.traffic[0].percentage}% of simpler requests to ${selected.traffic[0].modelName} and keep the current model for harder requests; validate the split on real traffic.`;
  } else if (!currentMeetsQuality) {
    recommendationReason = "The current model is below your selected quality floor; no model downgrade or routing is recommended.";
  } else if (totalSavings > 0) {
    recommendationReason = "Keep the current model and apply only the eligible pricing discounts to reduce spend without switching models.";
  }

  return {
    workloadId: workload.id, modelId: model.id, modelName: model.name, provider: model.provider,
    monthlyRequests: workload.monthlyRequests, monthlyInputTokens, monthlyOutputTokens, inputCost, outputCost, baselineCost,
    optimizedCost, costBeforeCommitment: selected.cost,
    cachingSavings: selected.cachingSavings, batchSavings: selected.batchSavings,
    downgradeSavings, routingSavings, committedCapacitySavings,
    totalSavings, savingsPercentage: baselineCost === 0 ? 0 : totalSavings / baselineCost * 100,
    strategy: selected.strategy, traffic: selected.traffic,
    minimumTier: policy.minimumTier, currentMeetsQuality,
    downgradeRecommendation: downgrade,
    routingRecommendation: routing,
    routingReason: policy.reason,
    easyShare: policy.easyShare,
    keepCost: keep.cost, modelOptions, recommendationReason,
  };
}

export function calculateTotalCost(workloads: ValidatedWorkload[], includeCommitment = true) {
  const results = workloads.map((workload) => calculateWorkloadCost(workload, includeCommitment));
  const total = (key: "baselineCost" | "optimizedCost" | "cachingSavings" | "batchSavings" | "downgradeSavings" | "routingSavings" | "committedCapacitySavings" | "monthlyInputTokens" | "monthlyOutputTokens") =>
    results.reduce((sum, result) => sum + result[key], 0);
  const totalBaselineCost = total("baselineCost");
  const totalOptimizedCost = total("optimizedCost");
  const totalSavings = totalBaselineCost - totalOptimizedCost;
  return {
    workloads: results, totalBaselineCost, totalOptimizedCost,
    totalCachingSavings: total("cachingSavings"), totalBatchSavings: total("batchSavings"),
    totalDowngradeSavings: total("downgradeSavings"), totalRoutingSavings: total("routingSavings"),
    totalCommittedCapacitySavings: total("committedCapacitySavings"), includeCommitment,
    totalSavings, savingsPercentage: totalBaselineCost === 0 ? 0 : totalSavings / totalBaselineCost * 100,
    totalInputTokens: total("monthlyInputTokens"), totalOutputTokens: total("monthlyOutputTokens"),
  };
}
