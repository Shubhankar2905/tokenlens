import type { AIModel, ModelTier } from "@/app/types/model";
import type { QualityRequirement, TaskType } from "@/app/types/workload";

export const tierRank: Record<ModelTier, number> = {
  small: 0,
  "mid-tier": 1,
  flagship: 2,
};

// Planning assumptions, not measured model accuracy. See MODEL_TIERS.md.
const taskPolicy: Record<TaskType, {
  goodEnough: ModelTier;
  cheapest: ModelTier;
  easyShare: number;
  reason: string;
}> = {
  chat: { goodEnough: "mid-tier", cheapest: "small", easyShare: 0.5, reason: "Routine FAQs and short replies may be handled by a small model." },
  classification: { goodEnough: "small", cheapest: "small", easyShare: 0.8, reason: "Straightforward labels and structured extraction are often simpler requests." },
  summarization: { goodEnough: "mid-tier", cheapest: "small", easyShare: 0.6, reason: "Short, straightforward summaries may need less reasoning." },
  "code-generation": { goodEnough: "mid-tier", cheapest: "mid-tier", easyShare: 0.2, reason: "Only simple snippets and boilerplate are assumed eligible for a small model." },
  rag: { goodEnough: "mid-tier", cheapest: "small", easyShare: 0.4, reason: "Direct answers from retrieved passages may not require advanced reasoning." },
  agentic: { goodEnough: "flagship", cheapest: "mid-tier", easyShare: 0.1, reason: "Only isolated, simple requests are assumed eligible; complex tool workflows stay on the current model." },
};

export function getQualityPolicy(task: TaskType, quality: QualityRequirement) {
  const policy = taskPolicy[task];
  return {
    minimumTier: quality === "frontier" ? "flagship" as const :
      quality === "good-enough" ? policy.goodEnough : policy.cheapest,
    easyShare: quality === "frontier" ? 0 : policy.easyShare,
    reason: policy.reason,
  };
}

export function meetsTier(model: AIModel, minimum: ModelTier) {
  return tierRank[model.tier] >= tierRank[minimum];
}
