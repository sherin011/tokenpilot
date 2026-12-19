import {
  MODELS,
  getModelById,
  type LatencyRequirement,
  type ModelSpec,
  type QualityRequirement,
  type QualityTier,
  type TaskType,
} from "@/data/models";

export interface WorkloadInput {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityReq: QualityRequirement;
  latencyReq: LatencyRequirement;
  repeatedPrefixShare: number; // 0..100 (% of input tokens repeating a cached prefix)
  batchableShare: number; // 0..100 (% of requests that can wait up to 24h)
}

export interface ModelRecommendation {
  model: ModelSpec;
  monthlyCost: number;
  monthlySavingsVsCurrent: number;
  savingsPercent: number;
  qualityTradeoff: string;
  latencyTradeoff: string;
  reason: string;
}

export interface LeverBreakdown {
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
}

export interface WorkloadAnalysis {
  workloadId: string;
  label: string;
  currentModel: ModelSpec;
  recommendedModel: ModelSpec;
  monthlyInputMillions: number;
  monthlyOutputMillions: number;
  inputCostCurrent: number;
  outputCostCurrent: number;
  currentMonthlyCost: number;
  /** Combined optimized monthly cost BEFORE committed capacity discount (no double-counting) */
  optimizedMonthlyCost: number;
  /** Combined optimized monthly cost WITH flat 20% committed capacity discount */
  committed20MonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercent: number;
  levers: LeverBreakdown;
  top3Recommendations: ModelRecommendation[];
  lowSavingsNotice: string | null;
  assumptions: string[];
}

export interface PortfolioAnalysis {
  workloads: WorkloadAnalysis[];
  totalCurrentMonthlyCost: number;
  totalOptimizedMonthlyCost: number;
  totalCommitted20MonthlyCost: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  totalCommitted20AnnualSavings: number;
  overallSavingsPercent: number;
  leverTotals: LeverBreakdown;
  assumptionsAndLimitations: string[];
}

const ROUTING_SIMPLE_TRAFFIC_SHARE = 0.35; // 35% routine requests routed to a smaller model
const ROUTING_SMALL_MODEL_COST_FACTOR = 0.25; // Small routed model costs ~25% of baseline model
const COMMITTED_CAPACITY_DISCOUNT = 0.2; // Flat 20% discount scenario on Meterline

function clampPercent(val: number, max = 100): number {
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.min(max, val);
}

function baseMonthlyCostForModel(
  model: ModelSpec,
  inputMillions: number,
  outputMillions: number
): { inputCost: number; outputCost: number; totalCost: number } {
  const inputCost = inputMillions * model.inputPer1M;
  const outputCost = outputMillions * model.outputPer1M;
  return {
    inputCost,
    outputCost,
    totalCost: inputCost + outputCost,
  };
}

function allowedTiersForQuality(qualityReq: QualityRequirement): QualityTier[] {
  if (qualityReq === "frontier") return ["frontier"];
  if (qualityReq === "good_enough") return ["frontier", "mid", "small"];
  return ["small", "mid", "frontier"];
}

function describeQualityTradeoff(current: ModelSpec, candidate: ModelSpec): string {
  const rank: Record<QualityTier, number> = { small: 1, mid: 2, frontier: 3 };
  const diff = rank[candidate.tier] - rank[current.tier];
  if (diff >= 0) return "Maintains or exceeds current tier capability";
  if (diff === -1) return "Slight quality step-down; validate with task evals";
  return "Smaller model tier; best for structured/routine tasks";
}

function describeLatencyTradeoff(
  current: ModelSpec,
  candidate: ModelSpec,
  latencyReq: LatencyRequirement,
  batchableShare: number
): string {
  const parts: string[] = [];
  if (candidate.provider === "groq") {
    parts.push("Low-latency hosted inference");
  } else if (candidate.tier === "small") {
    parts.push("Faster token generation than frontier");
  } else {
    parts.push("Comparable interactive latency");
  }
  if (batchableShare > 0 || latencyReq === "batch_ok") {
    parts.push("24h batch queue applies only to eligible async share");
  }
  return parts.join(" • ");
}

function buildRecommendationReason(
  candidate: ModelSpec,
  taskType: TaskType,
  qualityReq: QualityRequirement
): string {
  const taskNote: Record<TaskType, string> = {
    chat: "conversational responses",
    classification: "classification & extraction",
    summarisation: "text summarisation",
    code: "code generation & review",
    rag: "retrieval-augmented Q&A",
    agentic: "multi-step tool execution",
  };
  return `${candidate.name} (${candidate.providerName}) fits ${taskNote[taskType]} under "${qualityReq}" quality preference at $${candidate.inputPer1M}/1M in and $${candidate.outputPer1M}/1M out.`;
}

/**
 * Pure, deterministic single-workload cost & savings calculator.
 *
 * Non-overlapping lever sequence (prevents double-counting):
 * 1. Model Downgrade: Pick top recommended model within quality constraints -> base new cost.
 * 2. Prompt Caching: Applies ONLY to the repeated-prefix fraction of input tokens on models
 *    that define `cacheReadPer1M` (un-cached input remains at full inputPer1M).
 * 3. Batch Processing: Applies ONLY to `batchableShare` of the remaining post-caching cost
 *    for models that define `batchDiscount`.
 * 4. Intelligent Routing: Applies ONLY to the remaining non-batch share (35% simple traffic
 *    shifted to a lower-cost tier when qualityReq !== "frontier").
 * 5. Committed Capacity (20%): Reported separately as a scenario on top of combined savings.
 */
export function analyzeWorkload(input: WorkloadInput): WorkloadAnalysis {
  const currentModel = getModelById(input.modelId) ?? MODELS[0];
  const requests = Math.max(0, input.requestsPerMonth || 0);
  const avgIn = Math.max(0, input.avgInputTokens || 0);
  const avgOut = Math.max(0, input.avgOutputTokens || 0);
  const cacheShare = clampPercent(input.repeatedPrefixShare, 95) / 100;
  const batchShare = clampPercent(input.batchableShare, 100) / 100;

  const monthlyInputMillions = (requests * avgIn) / 1_000_000;
  const monthlyOutputMillions = (requests * avgOut) / 1_000_000;

  const currentBase = baseMonthlyCostForModel(
    currentModel,
    monthlyInputMillions,
    monthlyOutputMillions
  );
  const currentMonthlyCost = currentBase.totalCost;

  // Build ranked Top 3 model recommendations
  const allowedTiers = new Set(allowedTiersForQuality(input.qualityReq));
  const candidates = MODELS.filter((m) => allowedTiers.has(m.tier))
    .map((m) => {
      const est = baseMonthlyCostForModel(m, monthlyInputMillions, monthlyOutputMillions);
      const savingsVsCurrent = Math.max(0, currentMonthlyCost - est.totalCost);
      const savingsPercent =
        currentMonthlyCost > 0 ? (savingsVsCurrent / currentMonthlyCost) * 100 : 0;
      return {
        model: m,
        monthlyCost: est.totalCost,
        monthlySavingsVsCurrent: savingsVsCurrent,
        savingsPercent,
        qualityTradeoff: describeQualityTradeoff(currentModel, m),
        latencyTradeoff: describeLatencyTradeoff(
          currentModel,
          m,
          input.latencyReq,
          input.batchableShare
        ),
        reason: buildRecommendationReason(m, input.taskType, input.qualityReq),
      };
    })
    .sort((a, b) => {
      if (input.qualityReq === "frontier") {
        return a.monthlyCost - b.monthlyCost;
      }
      // Prefer meaningful savings while respecting quality tier
      return b.monthlySavingsVsCurrent - a.monthlySavingsVsCurrent || a.monthlyCost - b.monthlyCost;
    });

  const top3Recommendations = candidates.slice(0, 3);
  const recommendedModel =
    top3Recommendations.find((r) => r.model.id !== currentModel.id)?.model ??
    top3Recommendations[0]?.model ??
    currentModel;

  // Step 1: Model downgrade savings (on un-cached/un-batched baseline)
  const postDowngradeBase = baseMonthlyCostForModel(
    recommendedModel,
    monthlyInputMillions,
    monthlyOutputMillions
  );
  const downgradeSavings = Math.max(0, currentMonthlyCost - postDowngradeBase.totalCost);

  // Step 2: Prompt caching savings (on recommended model's repeated input prefix)
  let cachingSavings = 0;
  let postCacheInputCost = postDowngradeBase.inputCost;
  if (recommendedModel.cacheReadPer1M !== undefined && cacheShare > 0) {
    const cachedInputMillions = monthlyInputMillions * cacheShare;
    const normalInputMillions = monthlyInputMillions * (1 - cacheShare);
    const beforeCacheInput = postDowngradeBase.inputCost;
    const afterCacheInput =
      normalInputMillions * recommendedModel.inputPer1M +
      cachedInputMillions * recommendedModel.cacheReadPer1M;
    cachingSavings = Math.max(0, beforeCacheInput - afterCacheInput);
    postCacheInputCost = afterCacheInput;
  }

  const postCacheTotalCost = postCacheInputCost + postDowngradeBase.outputCost;

  // Step 3: Batch processing savings (on batchableShare of post-cache cost)
  let batchSavings = 0;
  if (recommendedModel.batchDiscount && batchShare > 0) {
    batchSavings = postCacheTotalCost * batchShare * recommendedModel.batchDiscount;
  }
  const postBatchCost = Math.max(0, postCacheTotalCost - batchSavings);

  // Step 4: Intelligent routing savings (on remaining interactive/non-batch cost when not frontier-locked)
  let routingSavings = 0;
  if (input.qualityReq !== "frontier") {
    const nonBatchShare = 1 - batchShare;
    const eligibleSpend = postBatchCost * nonBatchShare;
    routingSavings =
      eligibleSpend * ROUTING_SIMPLE_TRAFFIC_SHARE * (1 - ROUTING_SMALL_MODEL_COST_FACTOR);
  }

  const optimizedMonthlyCost = Math.max(0, postBatchCost - routingSavings);
  const monthlySavings = Math.max(0, currentMonthlyCost - optimizedMonthlyCost);
  const annualSavings = monthlySavings * 12;
  const savingsPercent =
    currentMonthlyCost > 0 ? (monthlySavings / currentMonthlyCost) * 100 : 0;

  // Committed capacity (20% scenario shown separately)
  const committed20MonthlyCost = optimizedMonthlyCost * (1 - COMMITTED_CAPACITY_DISCOUNT);

  const lowSavingsNotice =
    savingsPercent < 10
      ? "Low savings potential for this workload: you are already on a low-cost model or have minimal repeated-prefix / batchable traffic."
      : null;

  const assumptions = [
    `Pricing source: ${currentModel.pricingUrl} (checked ${currentModel.checkedDate}) and ${recommendedModel.pricingUrl} (checked ${recommendedModel.checkedDate}).`,
    "Levers stack sequentially (downgrade → caching → batch → routing) so token spend is never counted twice.",
    `Routing assumes ${Math.round(ROUTING_SIMPLE_TRAFFIC_SHARE * 100)}% of eligible non-batch requests can route to a smaller model at ~${Math.round(ROUTING_SMALL_MODEL_COST_FACTOR * 100)}% of model cost when quality is not locked to frontier.`,
    "20% committed capacity is shown as a separate enterprise/Meterline contract scenario and is not blended into baseline savings.",
  ];

  return {
    workloadId: input.id,
    label: input.label,
    currentModel,
    recommendedModel,
    monthlyInputMillions,
    monthlyOutputMillions,
    inputCostCurrent: currentBase.inputCost,
    outputCostCurrent: currentBase.outputCost,
    currentMonthlyCost,
    optimizedMonthlyCost,
    committed20MonthlyCost,
    monthlySavings,
    annualSavings,
    savingsPercent,
    levers: {
      downgradeSavings,
      cachingSavings,
      batchSavings,
      routingSavings,
    },
    top3Recommendations,
    lowSavingsNotice,
    assumptions,
  };
}

/**
 * Pure portfolio aggregator across multiple workloads.
 */
export function analyzePortfolio(inputs: WorkloadInput[]): PortfolioAnalysis {
  const workloads = inputs.map(analyzeWorkload);

  const totalCurrentMonthlyCost = workloads.reduce((s, w) => s + w.currentMonthlyCost, 0);
  const totalOptimizedMonthlyCost = workloads.reduce((s, w) => s + w.optimizedMonthlyCost, 0);
  const totalCommitted20MonthlyCost = workloads.reduce(
    (s, w) => s + w.committed20MonthlyCost,
    0
  );

  const totalMonthlySavings = Math.max(0, totalCurrentMonthlyCost - totalOptimizedMonthlyCost);
  const totalAnnualSavings = totalMonthlySavings * 12;
  const totalCommitted20AnnualSavings =
    Math.max(0, totalCurrentMonthlyCost - totalCommitted20MonthlyCost) * 12;

  const overallSavingsPercent =
    totalCurrentMonthlyCost > 0 ? (totalMonthlySavings / totalCurrentMonthlyCost) * 100 : 0;

  const leverTotals: LeverBreakdown = workloads.reduce(
    (acc, w) => ({
      downgradeSavings: acc.downgradeSavings + w.levers.downgradeSavings,
      cachingSavings: acc.cachingSavings + w.levers.cachingSavings,
      batchSavings: acc.batchSavings + w.levers.batchSavings,
      routingSavings: acc.routingSavings + w.levers.routingSavings,
    }),
    {
      downgradeSavings: 0,
      cachingSavings: 0,
      batchSavings: 0,
      routingSavings: 0,
    }
  );

  const assumptionsAndLimitations = [
    "All figures are pre-tax USD estimates based on published per-1M token rates and your entered volumes.",
    "Savings are computed sequentially without double-counting: model downgrade first, then prompt caching on repeated input prefixes, then batch discount on 24h-eligible spend, then routing on remaining non-batch spend.",
    "The 20% committed capacity discount is a separate contract scenario and not guaranteed without qualifying volume commitments.",
    "Quality and latency notes are heuristic tier estimates—always benchmark candidate models on your production prompts before switching.",
  ];

  return {
    workloads,
    totalCurrentMonthlyCost,
    totalOptimizedMonthlyCost,
    totalCommitted20MonthlyCost,
    totalMonthlySavings,
    totalAnnualSavings,
    totalCommitted20AnnualSavings,
    overallSavingsPercent,
    leverTotals,
    assumptionsAndLimitations,
  };
}