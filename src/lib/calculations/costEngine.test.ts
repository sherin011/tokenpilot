import { describe, expect, it } from "vitest";
import { analyzePortfolio, type WorkloadInput } from "./costEngine";

describe("costEngine — analyzePortfolio", () => {
  it("calculates baseline, optimized cost, and non-overlapping savings for valid workloads", () => {
    const workloads: WorkloadInput[] = [
      {
        id: "wl-1",
        label: "Support Bot",
        modelId: "gpt-4o",
        requestsPerMonth: 100_000,
        avgInputTokens: 2000,
        avgOutputTokens: 500,
        taskType: "chat",
        qualityReq: "good_enough",
        latencyReq: "realtime",
        repeatedPrefixShare: 40,
        batchableShare: 0,
      },
    ];

    const result = analyzePortfolio(workloads);

    expect(Number.isFinite(result.totalCurrentMonthlyCost)).toBe(true);
    expect(Number.isFinite(result.totalOptimizedMonthlyCost)).toBe(true);
    expect(result.totalCurrentMonthlyCost).toBeGreaterThan(0);
    expect(result.totalOptimizedMonthlyCost).toBeLessThanOrEqual(result.totalCurrentMonthlyCost);
    expect(result.totalAnnualSavings).toBeGreaterThanOrEqual(0);
    expect(result.overallSavingsPercent).toBeGreaterThanOrEqual(0);
    expect(result.overallSavingsPercent).toBeLessThanOrEqual(100);
  });

  it("guards against zero, negative, or non-finite inputs without producing NaN", () => {
    const workloads: WorkloadInput[] = [
      {
        id: "wl-edge",
        label: "Edge Case Row",
        modelId: "gpt-4o",
        requestsPerMonth: -500,
        avgInputTokens: 0,
        avgOutputTokens: Number.NaN,
        taskType: "classification",
        qualityReq: "cheapest",
        latencyReq: "batch_ok",
        repeatedPrefixShare: 150,
        batchableShare: -20,
      },
    ];

    const result = analyzePortfolio(workloads);

    expect(Number.isFinite(result.totalCurrentMonthlyCost)).toBe(true);
    expect(Number.isFinite(result.totalOptimizedMonthlyCost)).toBe(true);
    expect(Number.isFinite(result.totalCommitted20MonthlyCost)).toBe(true);
    expect(result.leverTotals.downgradeSavings).toBeGreaterThanOrEqual(0);
    expect(result.leverTotals.cachingSavings).toBeGreaterThanOrEqual(0);
    expect(result.leverTotals.batchSavings).toBeGreaterThanOrEqual(0);
    expect(result.leverTotals.routingSavings).toBeGreaterThanOrEqual(0);
  });

  it("respects frontier quality lock so routing/downgrade do not violate constraints", () => {
    const workloads: WorkloadInput[] = [
      {
        id: "wl-frontier",
        label: "Critical Code Review",
        modelId: "gpt-4o",
        requestsPerMonth: 50_000,
        avgInputTokens: 4000,
        avgOutputTokens: 1200,
        taskType: "code",
        qualityReq: "frontier",
        latencyReq: "realtime",
        repeatedPrefixShare: 20,
        batchableShare: 0,
      },
    ];

    const result = analyzePortfolio(workloads);
    const first = result.workloads[0];

    expect(first).toBeDefined();
    expect(first.recommendedModel.tier).toBe("frontier");
  });

  it("computes committed 20% scenario separately from baseline totals", () => {
    const workloads: WorkloadInput[] = [
      {
        id: "wl-commit",
        label: "Steady API",
        modelId: "gpt-4o",
        requestsPerMonth: 250_000,
        avgInputTokens: 1500,
        avgOutputTokens: 400,
        taskType: "rag",
        qualityReq: "good_enough",
        latencyReq: "balanced",
        repeatedPrefixShare: 50,
        batchableShare: 30,
      },
    ];

    const result = analyzePortfolio(workloads);

    expect(result.totalCommitted20MonthlyCost).toBeLessThan(result.totalCurrentMonthlyCost);
    expect(result.totalCommitted20AnnualSavings).toBeGreaterThan(0);
  });

  it("applies optimization levers sequentially without double-counting savings", () => {
    const workloads: WorkloadInput[] = [
      {
        id: "wl-no-double",
        label: "High-Volume Triage",
        modelId: "gpt-4o",
        requestsPerMonth: 200_000,
        avgInputTokens: 3000,
        avgOutputTokens: 400,
        taskType: "classification",
        qualityReq: "cheapest",
        latencyReq: "batch_ok",
        repeatedPrefixShare: 80,
        batchableShare: 80,
      },
    ];

    const result = analyzePortfolio(workloads);
    const {
      downgradeSavings,
      cachingSavings,
      batchSavings,
      routingSavings,
    } = result.leverTotals;

    const sumOfLevers =
      downgradeSavings + cachingSavings + batchSavings + routingSavings;
    const actualReduction =
      result.totalCurrentMonthlyCost - result.totalOptimizedMonthlyCost;

    expect(sumOfLevers).toBeLessThanOrEqual(result.totalCurrentMonthlyCost);
    expect(sumOfLevers).toBeCloseTo(actualReduction, 2);
    expect(result.totalOptimizedMonthlyCost).toBeGreaterThanOrEqual(0);
  });
});