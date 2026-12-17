import assert from "node:assert/strict";
import { test } from "node:test";
import { models } from "@/app/data/models";
import { workloadSchema } from "@/app/types/workload";
import { calculateTotalCost, calculateWorkloadCost } from "./calculator";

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
