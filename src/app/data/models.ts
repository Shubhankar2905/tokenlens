import { AIModel } from "../types/model";

export const openAIModels: AIModel[] = [
  {
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    provider: "openai",
    tier: "flagship",
    inputPrice: 8.0,
    outputPrice: 40.0,
    supportsCaching: true,
    cachedInputPrice: 0.40,
    supportsBatch: true,
    batchInputPrice: 4.0,
    batchOutputPrice: 20.0,
    pricingSource: "https://developers.openai.com/api/docs/pricing",
    lastVerified: "2026-12-16"
  },
  {
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    provider: "openai",
    tier: "mid-tier",
    inputPrice: 2.0,
    outputPrice: 10.0,
    supportsCaching: true,
    cachedInputPrice: 0.10,
    supportsBatch: true,
    batchInputPrice: 1.0,
    batchOutputPrice: 5.0,
    pricingSource: "https://developers.openai.com/api/docs/pricing",
    lastVerified: "2026-12-16"
  },
  {
    id: "gpt-6.1-terra",
    name: "GPT-6.1 Terra",
    provider: "openai",
    tier: "mid-tier",
    inputPrice: 1.0,
    outputPrice: 5.0,
    supportsCaching: true,
    cachedInputPrice: 0.05,
    supportsBatch: true,
    batchInputPrice: 0.50,
    batchOutputPrice: 2.50,
    pricingSource: "https://developers.openai.com/api/docs/pricing",
    lastVerified: "2026-12-16"
  },
  {
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    provider: "openai",
    tier: "small",
    inputPrice: 0.10,
    outputPrice: 0.50,
    supportsCaching: true,
    cachedInputPrice: 0.01,
    supportsBatch: true,
    batchInputPrice: 0.05,
    batchOutputPrice: 0.25,
    pricingSource: "https://developers.openai.com/api/docs/pricing",
    lastVerified: "2026-12-16"
  }
];

export const geminiModels: AIModel[] = [
  {
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    provider: "google",
    tier: "flagship",
    inputPrice: 4.0,
    outputPrice: 20.0,
    supportsCaching: true,
    cachedInputPrice: 0.20,
    supportsBatch: true,
    batchInputPrice: 2.0,
    batchOutputPrice: 10.0,
    pricingSource: "https://aistudio.google.com/docs/pricing#gemini-4-carbon",
    lastVerified: "2026-12-16"
  },
  {
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    provider: "google",
    tier: "mid-tier",
    inputPrice: 3.0,
    outputPrice: 15.0,
    supportsCaching: true,
    cachedInputPrice: 0.15,
    supportsBatch: true,
    batchInputPrice: 1.50,
    batchOutputPrice: 7.50,
    pricingSource: "https://aistudio.google.com/docs/pricing#gemini-4-neon",
    lastVerified: "2026-12-16"
  },
  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    provider: "google",
    tier: "mid-tier",
    inputPrice: 1.50,
    outputPrice: 7.50,
    supportsCaching: true,
    cachedInputPrice: 0.075,
    supportsBatch: true,
    batchInputPrice: 0.75,
    batchOutputPrice: 3.75,
    pricingSource: "https://aistudio.google.com/docs/pricing#gemini-4-hydrogen",
    lastVerified: "2026-12-16"
  },
  {
    id: "gemini-3.8-flash",
    name: "Gemini 3.8 Flash",
    provider: "google",
    tier: "small",
    inputPrice: 0.75,
    outputPrice: 3.75,
    supportsCaching: true,
    cachedInputPrice: 0.075,
    supportsBatch: true,
    batchInputPrice: 0.375,
    batchOutputPrice: 1.875,
    pricingSource: "https://aistudio.google.com/docs/pricing#gemini-3.8-flash",
    lastVerified: "2026-12-16"
  }
];

export const anthropicModels: AIModel[] = [
  {
    id: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    provider: "anthropic",
    tier: "flagship",
    inputPrice: 8.0,
    outputPrice: 40.0,
    supportsCaching: true,
    cachedInputPrice: 0.20,
    supportsBatch: true,
    batchInputPrice: 4.0,
    batchOutputPrice: 20.0,
    pricingSource: "https://platform.claude.com/docs/en/about-claude/pricing",
    lastVerified: "2026-12-16"
  },
  {
    id: "claude-opus-5-5",
    name: "Claude Opus 5.5",
    provider: "anthropic",
    tier: "flagship",
    inputPrice: 4.0,
    outputPrice: 20.0,
    supportsCaching: true,
    cachedInputPrice: 0.20,
    supportsBatch: true,
    batchInputPrice: 2.0,
    batchOutputPrice: 10.0,
    pricingSource: "https://platform.claude.com/docs/en/about-claude/pricing",
    lastVerified: "2026-12-16"
  },
  {
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    provider: "anthropic",
    tier: "mid-tier",
    inputPrice: 2.0,
    outputPrice: 10.0,
    supportsCaching: true,
    cachedInputPrice: 0.10,
    supportsBatch: true,
    batchInputPrice: 1.0,
    batchOutputPrice: 5.0,
    pricingSource: "https://platform.claude.com/docs/en/about-claude/pricing",
    lastVerified: "2026-12-16"
  },
  {
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    provider: "anthropic",
    tier: "small",
    inputPrice: 0.10,
    outputPrice: 0.50,
    supportsCaching: true,
    cachedInputPrice: 0.01,
    supportsBatch: true,
    batchInputPrice: 0.05,
    batchOutputPrice: 0.25,
    pricingSource: "https://platform.claude.com/docs/en/about-claude/pricing",
    lastVerified: "2026-12-16"
  }
];

export const mistralModels: AIModel[] = [
  {
    id: "mistral-large-4-0",
    name: "Mistral Large 4",
    provider: "mistral",
    tier: "flagship",
    inputPrice: 0.70,
    outputPrice: 2.10,
    supportsCaching: true,
    cachedInputPrice: 0.07,
    supportsBatch: true,
    batchInputPrice: 0.35,
    batchOutputPrice: 1.05,
    pricingSource: "https://docs.mistral.ai/inference/pricing",
    lastVerified: "2026-12-16"
  },
  {
    id: "mistral-small-latest",
    name: "Mistral Small 4",
    provider: "mistral",
    tier: "mid-tier",
    inputPrice: 0.15,
    outputPrice: 0.60,
    supportsCaching: false,
    supportsBatch: true,
    batchInputPrice: 0.075,
    batchOutputPrice: 0.30,
    pricingSource: "https://docs.mistral.ai/inference/pricing",
    lastVerified: "2026-12-16"
  },
  {
    id: "ministral-3b-latest",
    name: "Ministral 3 (3B)",
    provider: "mistral",
    tier: "small",
    inputPrice: 0.10,
    outputPrice: 0.10,
    supportsCaching: false,
    supportsBatch: true,
    batchInputPrice: 0.05,
    batchOutputPrice: 0.05,
    pricingSource: "https://docs.mistral.ai/inference/pricing",
    lastVerified: "2026-12-16"
  }
];

export const deepseekModels: AIModel[] = [
  {
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    provider: "deepseek",
    tier: "flagship",
    inputPrice: 1.32,
    outputPrice: 3.96,
    supportsCaching: true,
    cachedInputPrice: 0.044,
    supportsBatch: false,
    pricingSource: "https://api-docs.deepseek.com/quick_start/pricing/",
    lastVerified: "2026-12-16"
  },
  {
    id: "deepseek-flash",
    name: "DeepSeek V4.1 Flash",
    provider: "deepseek",
    tier: "small",
    inputPrice: 0.30,
    outputPrice: 1.20,
    supportsCaching: true,
    cachedInputPrice: 0.006,
    supportsBatch: false,
    pricingSource: "https://api-docs.deepseek.com/quick_start/pricing/",
    lastVerified: "2026-12-16"
  }
];

export const groqModels: AIModel[] = [
  {
    id: "openai/gpt-oss-120b",
    name: "GPT-OSS 120B",
    provider: "groq",
    tier: "flagship",
    inputPrice: 0.33,
    outputPrice: 0.71,
    supportsCaching: true,
    cachedInputPrice: 0.17,
    supportsBatch: true,
    batchInputPrice: 0.165,
    batchOutputPrice: 0.355,
    pricingSource: "https://console.groq.com/docs/model/openai/gpt-oss-120b",
    lastVerified: "2026-12-16"
  },
  {
    id: "qwen/qwen3.8-27b",
    name: "Qwen 3.8 27B",
    provider: "groq",
    tier: "mid-tier",
    inputPrice: 0.80,
    outputPrice: 4.00,
    supportsCaching: false,
    supportsBatch: false,
    pricingSource: "https://console.groq.com/docs/model/qwen/qwen3.8-27b",
    lastVerified: "2026-12-16"
  },
  {
    id: "openai/gpt-oss-20b",
    name: "GPT-OSS 20B",
    provider: "groq",
    tier: "small",
    inputPrice: 0.17,
    outputPrice: 0.36,
    supportsCaching: true,
    cachedInputPrice: 0.09,
    supportsBatch: true,
    batchInputPrice: 0.085,
    batchOutputPrice: 0.18,
    pricingSource: "https://console.groq.com/docs/model/openai/gpt-oss-20b",
    lastVerified: "2026-12-16"
  }
];

export const models: AIModel[] = [
  ...openAIModels,
  ...anthropicModels,
  ...geminiModels,
  ...deepseekModels,
  ...mistralModels,
  ...groqModels,
];