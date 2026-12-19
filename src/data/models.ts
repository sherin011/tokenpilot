export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type QualityTier = "frontier" | "mid" | "small";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code"
  | "rag"
  | "agentic";

export type QualityRequirement = "frontier" | "good_enough" | "cheapest";

export type LatencyRequirement = "realtime" | "balanced" | "batch_ok";

export interface ModelSpec {
  id: string;
  provider: ProviderId;
  providerName: string;
  name: string;
  tier: QualityTier;
  inputPer1M: number;
  outputPer1M: number;
  cacheReadPer1M?: number;
  batchDiscount?: number;
  pricingUrl: string;
  checkedDate: string;
}

export const PROVIDERS: { id: ProviderId; name: string }[] = [
  { id: "openai", name: "OpenAI" },
  { id: "anthropic", name: "Anthropic" },
  { id: "google", name: "Google Gemini" },
  { id: "mistral", name: "Mistral" },
  { id: "deepseek", name: "DeepSeek" },
  { id: "groq", name: "Groq (Llama)" },
];

export const MODELS: ModelSpec[] = [
  // OpenAI
  {
    id: "gpt-4o",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-4o",
    tier: "frontier",
    inputPer1M: 2.5,
    outputPer1M: 10.0,
    cacheReadPer1M: 1.25,
    batchDiscount: 0.5,
    pricingUrl: "https://openai.com/api/pricing/",
    checkedDate: "2026-12-17",
  },
  {
    id: "gpt-4.1-mini",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-4.1 mini",
    tier: "mid",
    inputPer1M: 0.4,
    outputPer1M: 1.6,
    cacheReadPer1M: 0.1,
    batchDiscount: 0.5,
    pricingUrl: "https://openai.com/api/pricing/",
    checkedDate: "2026-12-17",
  },
  {
    id: "gpt-4o-mini",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-4o mini",
    tier: "small",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cacheReadPer1M: 0.075,
    batchDiscount: 0.5,
    pricingUrl: "https://openai.com/api/pricing/",
    checkedDate: "2026-12-17",
  },

  // Anthropic
  {
    id: "claude-sonnet-4",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Sonnet 4",
    tier: "frontier",
    inputPer1M: 3.0,
    outputPer1M: 15.0,
    cacheReadPer1M: 0.3,
    batchDiscount: 0.5,
    pricingUrl: "https://www.anthropic.com/pricing",
    checkedDate: "2026-12-17",
  },
  {
    id: "claude-3-5-sonnet",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude 3.5 Sonnet",
    tier: "mid",
    inputPer1M: 3.0,
    outputPer1M: 15.0,
    cacheReadPer1M: 0.3,
    batchDiscount: 0.5,
    pricingUrl: "https://www.anthropic.com/pricing",
    checkedDate: "2026-12-17",
  },
  {
    id: "claude-3-5-haiku",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude 3.5 Haiku",
    tier: "small",
    inputPer1M: 0.8,
    outputPer1M: 4.0,
    cacheReadPer1M: 0.08,
    batchDiscount: 0.5,
    pricingUrl: "https://www.anthropic.com/pricing",
    checkedDate: "2026-12-17",
  },

  // Google Gemini
  {
    id: "gemini-2.5-pro",
    provider: "google",
    providerName: "Google Gemini",
    name: "Gemini 2.5 Pro",
    tier: "frontier",
    inputPer1M: 1.25,
    outputPer1M: 10.0,
    cacheReadPer1M: 0.31,
    batchDiscount: 0.5,
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedDate: "2026-12-17",
  },
  {
    id: "gemini-2.5-flash",
    provider: "google",
    providerName: "Google Gemini",
    name: "Gemini 2.5 Flash",
    tier: "mid",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cacheReadPer1M: 0.0375,
    batchDiscount: 0.5,
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedDate: "2026-12-17",
  },
  {
    id: "gemini-2.0-flash-lite",
    provider: "google",
    providerName: "Google Gemini",
    name: "Gemini 2.0 Flash-Lite",
    tier: "small",
    inputPer1M: 0.075,
    outputPer1M: 0.3,
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedDate: "2026-12-17",
  },

  // Mistral
  {
    id: "mistral-large-latest",
    provider: "mistral",
    providerName: "Mistral",
    name: "Mistral Large",
    tier: "frontier",
    inputPer1M: 2.0,
    outputPer1M: 6.0,
    pricingUrl: "https://mistral.ai/pricing",
    checkedDate: "2026-12-17",
  },
  {
    id: "mistral-medium-latest",
    provider: "mistral",
    providerName: "Mistral",
    name: "Mistral Medium",
    tier: "mid",
    inputPer1M: 0.4,
    outputPer1M: 2.0,
    pricingUrl: "https://mistral.ai/pricing",
    checkedDate: "2026-12-17",
  },
  {
    id: "mistral-small-latest",
    provider: "mistral",
    providerName: "Mistral",
    name: "Mistral Small",
    tier: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.3,
    pricingUrl: "https://mistral.ai/pricing",
    checkedDate: "2026-12-17",
  },

  // DeepSeek
  {
    id: "deepseek-reasoner",
    provider: "deepseek",
    providerName: "DeepSeek",
    name: "DeepSeek R1",
    tier: "frontier",
    inputPer1M: 0.55,
    outputPer1M: 2.19,
    cacheReadPer1M: 0.14,
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedDate: "2026-12-17",
  },
  {
    id: "deepseek-chat",
    provider: "deepseek",
    providerName: "DeepSeek",
    name: "DeepSeek V3",
    tier: "mid",
    inputPer1M: 0.27,
    outputPer1M: 1.1,
    cacheReadPer1M: 0.07,
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedDate: "2026-12-17",
  },
  {
    id: "deepseek-v3-lite",
    provider: "deepseek",
    providerName: "DeepSeek",
    name: "DeepSeek Chat (Off-peak)",
    tier: "small",
    inputPer1M: 0.14,
    outputPer1M: 0.55,
    cacheReadPer1M: 0.035,
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedDate: "2026-12-17",
  },

  // Groq (Hosted Open-Weight Llama)
  {
    id: "llama-3.3-70b-versatile",
    provider: "groq",
    providerName: "Groq (Llama)",
    name: "Llama 3.3 70B",
    tier: "frontier",
    inputPer1M: 0.59,
    outputPer1M: 0.79,
    pricingUrl: "https://groq.com/pricing/",
    checkedDate: "2026-12-17",
  },
  {
    id: "llama-3.1-70b-specdec",
    provider: "groq",
    providerName: "Groq (Llama)",
    name: "Llama 3.1 70B",
    tier: "mid",
    inputPer1M: 0.59,
    outputPer1M: 0.99,
    pricingUrl: "https://groq.com/pricing/",
    checkedDate: "2026-12-17",
  },
  {
    id: "llama-3.1-8b-instant",
    provider: "groq",
    providerName: "Groq (Llama)",
    name: "Llama 3.1 8B Instant",
    tier: "small",
    inputPer1M: 0.05,
    outputPer1M: 0.08,
    pricingUrl: "https://groq.com/pricing/",
    checkedDate: "2026-12-17",
  },
];

export function getModelById(id: string): ModelSpec | undefined {
  return MODELS.find((m) => m.id === id);
}

export function getModelsByProvider(provider: ProviderId): ModelSpec[] {
  return MODELS.filter((m) => m.provider === provider);
}