import assert from "node:assert/strict";
import { test } from "node:test";
import { models } from "@/app/data/models";
import { workloadSchema, baselineWorkloadSchema } from "@/app/types/workload";
import { calculateBaselineCost, calculateTotalCost as totalWithCommitment, calculateWorkloadCost as costWithCommitment, getSavingsOpportunity } from "./calculator";
const calculateWorkloadCost = (workload: Parameters<typeof costWithCommitment>[0]) => costWithCommitment(workload, false);
const calculateTotalCost = (workloads: Parameters<typeof totalWithCommitment>[0]) => totalWithCommitment(workloads, false);

function createWorkload(overrides: Record<string, unknown> = {}) {
  return workloadSchema.parse({
    id: "test-workload",
    provider: "openai",
    modelId: "gpt-6.3-astra",
    monthlyRequests: 10,
    inputTokens: 1_000,
    outputTokens: 500,
    taskType: "chat",
    qualityRequirement: "frontier",
    repeatedPrefixPercentage: 50,
    batchEligiblePercentage: 40,
    ...overrides,
  });
}

function assertClose(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);
}

test("calculate cost uses list pricing only and does not require savings settings", () => {
  const workload = baselineWorkloadSchema.parse({
    id: "cost-only", provider: "openai", modelId: "gpt-6.3-astra",
    monthlyRequests: 10, inputTokens: 1000, outputTokens: 500,
  });
  const result = calculateBaselineCost([workload]);
  assertClose(result.totalInputCost, 0.08);
  assertClose(result.totalOutputCost, 0.2);
  assertClose(result.totalBaselineCost, 0.28);
  assert.equal(workloadSchema.safeParse(workload).success, false);
  assert.equal(baselineWorkloadSchema.safeParse({ ...workload, provider: "groq" }).success, false);
});

test("baseline calculation ignores optimization settings and aggregates workloads", () => {
  const workloads = [createWorkload(), createWorkload({ id: "second", taskType: "classification", qualityRequirement: "cheapest", repeatedPrefixPercentage: 100, batchEligiblePercentage: 100 })];
  const result = calculateBaselineCost(workloads);
  const savings = totalWithCommitment(workloads, true);
  assertClose(result.totalBaselineCost, 0.56);
  assertClose(result.totalBaselineCost, savings.totalBaselineCost);
  assert.ok(savings.totalOptimizedCost < result.totalBaselineCost);
});

test("applies batch pricing first and caches only non-batch input tokens", () => {
  const result = calculateWorkloadCost(createWorkload());

  assertClose(result.baselineCost, 0.28);
  assertClose(result.optimizedCost, 0.2012);
  assertClose(result.cachingSavings, 0.0228);
  assertClose(result.batchSavings, 0.056);
  assertClose(result.totalSavings, 0.0788);
  assertClose(result.savingsPercentage, (0.0788 / 0.28) * 100);
  assert.equal(result.monthlyInputTokens, 10_000);
  assert.equal(result.monthlyOutputTokens, 5_000);
});

test("falls back to regular pricing for unsupported batch and honors zero cache price", () => {
  const model = models.find((candidate) => candidate.id === "deepseek-v4-pro");
  assert.ok(model);

  const originalCachedInputPrice = model.cachedInputPrice;
  const originalBatchInputPrice = model.batchInputPrice;
  const originalBatchOutputPrice = model.batchOutputPrice;

  try {
    model.cachedInputPrice = 0;
    const result = calculateWorkloadCost(
      createWorkload({
        provider: "deepseek",
        modelId: "deepseek-v4-pro",
        monthlyRequests: 1,
        inputTokens: 1_000_000,
        outputTokens: 0,
        repeatedPrefixPercentage: 100,
        batchEligiblePercentage: 100,
      }),
    );

    assert.equal(result.baselineCost, 1.32);
    assert.equal(result.optimizedCost, 0);
    assert.equal(result.cachingSavings, 1.32);
    assert.equal(result.batchSavings, 0);
    assert.equal(result.savingsPercentage, 100);
  } finally {
    model.cachedInputPrice = originalCachedInputPrice;
    model.batchInputPrice = originalBatchInputPrice;
    model.batchOutputPrice = originalBatchOutputPrice;
  }
});

test("aggregates savings from total costs and safely handles zero baseline cost", () => {
  const result = calculateTotalCost([
    createWorkload(),
    createWorkload({
      id: "zero-cost-workload",
      inputTokens: 0,
      outputTokens: 0,
    }),
  ]);

  assertClose(result.totalBaselineCost, 0.28);
  assertClose(result.totalOptimizedCost, 0.2012);
  assertClose(result.totalSavings, 0.0788);
  assertClose(result.savingsPercentage, (0.0788 / 0.28) * 100);
  assert.equal(result.totalInputTokens, 10_000);
  assert.equal(result.totalOutputTokens, 5_000);

  const zeroCostResult = calculateWorkloadCost(
    createWorkload({
      inputTokens: 0,
      outputTokens: 0,
      repeatedPrefixPercentage: 100,
      batchEligiblePercentage: 100,
    }),
  );
  assert.equal(zeroCostResult.baselineCost, 0);
  assert.equal(zeroCostResult.optimizedCost, 0);
  assert.equal(zeroCostResult.savingsPercentage, 0);
});

test("ignores batch and cache pricing when required prices are missing", () => {
  const model = models.find((candidate) => candidate.id === "gpt-6.3-astra");
  assert.ok(model);

  const originalCachedInputPrice = model.cachedInputPrice;
  const originalBatchOutputPrice = model.batchOutputPrice;

  try {
    model.cachedInputPrice = undefined;
    model.batchOutputPrice = undefined;
    const result = calculateWorkloadCost(
      createWorkload({
        repeatedPrefixPercentage: 100,
        batchEligiblePercentage: 100,
      }),
    );

    assert.equal(result.optimizedCost, result.baselineCost);
    assert.equal(result.cachingSavings, 0);
    assert.equal(result.batchSavings, 0);
  } finally {
    model.cachedInputPrice = originalCachedInputPrice;
    model.batchOutputPrice = originalBatchOutputPrice;
  }
});


test("recommends a cheaper eligible downgrade and prices caching and batching on the replacement", () => {
  const workload = createWorkload({ taskType: "classification", qualityRequirement: "cheapest" });
  const result = costWithCommitment(workload);
  assert.equal(result.strategy, "downgrade");
  assert.equal(result.traffic[0].percentage, 100);
  assert.equal(result.routingSavings, 0);
  const replacement = models.find((model) => model.id === result.traffic[0].modelId && model.provider === result.traffic[0].provider)!;
  const replacementCost = calculateWorkloadCost(createWorkload({ provider: replacement.provider, modelId: replacement.id }));
  assertClose(result.costBeforeCommitment, replacementCost.optimizedCost);
  assertClose(result.cachingSavings, replacementCost.cachingSavings);
  assertClose(result.batchSavings, replacementCost.batchSavings);
  assertClose(result.committedCapacitySavings, result.costBeforeCommitment * 0.2);
  assertClose(result.totalSavings, result.downgradeSavings + result.routingSavings + result.batchSavings + result.cachingSavings + result.committedCapacitySavings);
});

test("routes only the easy share to a small model and preserves the current model for the remainder", () => {
  const result = costWithCommitment(createWorkload({ provider: "groq", modelId: "openai/gpt-oss-120b", qualityRequirement: "good-enough", repeatedPrefixPercentage: 0, batchEligiblePercentage: 0 }));
  assert.equal(result.strategy, "routing");
  assert.equal(result.traffic[0].tier, "small");
  assert.equal(result.traffic[0].percentage, 50);
  assert.equal(result.traffic[1].modelId, "openai/gpt-oss-120b");
  assert.equal(result.traffic[1].percentage, 50);
  assert.equal(result.downgradeSavings, 0);
  const small = models.find((model) => model.id === result.traffic[0].modelId && model.provider === result.traffic[0].provider)!;
  const routedCost = 0.5 * result.baselineCost + 0.5 * (0.01 * small.inputPrice + 0.005 * small.outputPrice);
  assertClose(result.costBeforeCommitment, routedCost);
  assertClose(result.optimizedCost, routedCost * 0.8);
});

test("frontier requirement prevents downgrade and routing and commitment is optional", () => {
  const workload = createWorkload();
  const without = costWithCommitment(workload, false);
  const withDiscount = costWithCommitment(workload);
  assert.equal(withDiscount.strategy, "keep");
  assert.equal(withDiscount.routingRecommendation, null);
  assert.equal(withDiscount.downgradeRecommendation, null);
  assert.equal(without.committedCapacitySavings, 0);
  assertClose(withDiscount.optimizedCost, without.optimizedCost * 0.8);
});

test("combined savings reconcile across workloads without counting alternate plans", () => {
  const result = totalWithCommitment([
    createWorkload({ qualityRequirement: "cheapest", taskType: "classification" }),
    createWorkload({ qualityRequirement: "good-enough", taskType: "chat", provider: "groq", modelId: "openai/gpt-oss-120b" }),
    createWorkload({ inputTokens: 0, outputTokens: 0 }),
  ]);
  assertClose(result.totalSavings, result.totalBaselineCost - result.totalOptimizedCost);
  assertClose(result.totalSavings, result.totalDowngradeSavings + result.totalRoutingSavings + result.totalCachingSavings + result.totalBatchSavings + result.totalCommittedCapacitySavings);
  for (const line of result.workloads) {
    assert.ok(line.optimizedCost >= 0 && line.optimizedCost <= line.baselineCost);
    assert.ok(line.downgradeSavings === 0 || line.routingSavings === 0);
  }
});

test("does not downgrade an already-small model or a model below the quality floor", () => {
  for (const qualityRequirement of ["cheapest", "frontier"]) {
    const result = costWithCommitment(createWorkload({ modelId: "gpt-6-luna", qualityRequirement }));
    assert.equal(result.strategy, "keep");
    assert.equal(result.downgradeRecommendation, null);
    assert.equal(result.routingRecommendation, null);
  }
});

test("routing applies each model's own batch and cache rates to its traffic only", () => {
  const workload = createWorkload({ provider: "groq", modelId: "openai/gpt-oss-120b", qualityRequirement: "good-enough", repeatedPrefixPercentage: 35, batchEligiblePercentage: 25 });
  const result = costWithCommitment(workload);
  assert.ok(result.routingRecommendation);
  const routing = result.routingRecommendation;
  let expectedCost = 0;
  let expectedBatch = 0;
  let expectedCache = 0;
  for (const segment of routing.traffic) {
    const segmentCost = calculateWorkloadCost(createWorkload({ ...workload, modelId: segment.modelId, provider: segment.provider, qualityRequirement: "frontier" }));
    expectedCost += segmentCost.optimizedCost * segment.percentage / 100;
    expectedBatch += segmentCost.batchSavings * segment.percentage / 100;
    expectedCache += segmentCost.cachingSavings * segment.percentage / 100;
  }
  assertClose(routing.cost, expectedCost);
  assertClose(routing.batchSavings, expectedBatch);
  assertClose(routing.cachingSavings, expectedCache);
});

test("model comparison returns three distinct quality-eligible options ranked by standalone cost", () => {
  const result = costWithCommitment(createWorkload({ qualityRequirement: "frontier" }));
  assert.equal(result.modelOptions.length, 3);
  assert.equal(new Set(result.modelOptions.map((option) => `${option.provider}/${option.modelId}`)).size, 3);
  for (let index = 0; index < result.modelOptions.length; index++) {
    const option = result.modelOptions[index];
    assert.equal(option.tier, "flagship");
    assert.ok(option.tradeOff.length > 0);
    if (index > 0) assert.ok(result.modelOptions[index - 1].monthlyCost <= option.monthlyCost);
    const expected = calculateWorkloadCost(createWorkload({ provider: option.provider, modelId: option.modelId }));
    assertClose(option.monthlyCost, expected.keepCost);
  }
  assert.equal(result.strategy, "keep");
  assert.ok(result.recommendationReason.length > 0);
});

test("savings calls to action use the exact monthly thresholds", () => {
  assert.equal(getSavingsOpportunity(0), "price-drop");
  assert.equal(getSavingsOpportunity(49.99), "price-drop");
  assert.equal(getSavingsOpportunity(50), "standard");
  assert.equal(getSavingsOpportunity(1000), "standard");
  assert.equal(getSavingsOpportunity(1000.01), "meterline");
});
