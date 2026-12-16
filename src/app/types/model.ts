export type Provider =
  | "openai"
  | "anthropic"
  | "google"
  | "deepseek"
  | "mistral"
  | "groq";

export type ModelTier =
  | "flagship"
  | "mid-tier"
  | "small";

export interface AIModel {
  id: string;
  name: string;
  provider: Provider;
  tier: ModelTier;

  inputPrice: number;
  outputPrice: number;

  supportsCaching: boolean;
  cachedInputPrice?: number;

  supportsBatch: boolean;
  batchInputPrice?: number;
  batchOutputPrice?: number;

  pricingSource: string;
  lastVerified: string;
}