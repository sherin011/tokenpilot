import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { extractWorkloadsFromPrompt } from "./intakeExtractor";

describe("intakeExtractor — heuristic fallback", () => {
  const originalKey = process.env.OPENAI_API_KEY;

  beforeEach(() => {
    delete process.env.OPENAI_API_KEY;
  });

  afterEach(() => {
    if (originalKey) process.env.OPENAI_API_KEY = originalKey;
    else delete process.env.OPENAI_API_KEY;
  });

  it("extracts volume, tokens, taskType, and batching hints cleanly", async () => {
    const res = await extractWorkloadsFromPrompt(
      "We run 250k requests per month for batch summarisation with 2000 input tokens and 400 output tokens, 70% cached system prompt."
    );

    expect(res.source).toBe("heuristic");
    expect(res.workloads).toHaveLength(1);
    const wl = res.workloads[0];
    expect(wl.requestsPerMonth).toBe(250_000);
    expect(wl.avgInputTokens).toBe(2000);
    expect(wl.avgOutputTokens).toBe(400);
    expect(wl.taskType).toBe("summarisation");
    expect(wl.latencyReq).toBe("batch_ok");
    expect(wl.repeatedPrefixShare).toBe(70);
  });

  it("flags inferred defaults when prompt is minimal", async () => {
    const res = await extractWorkloadsFromPrompt("Customer support chatbot");

    expect(res.source).toBe("heuristic");
    expect(res.workloads).toHaveLength(1);
    expect(res.warnings.length).toBeGreaterThan(0);
    expect(res.workloads[0].inferredFields?.length).toBeGreaterThan(0);
  });

  it("respects frontier quality constraints from keywords", async () => {
    const res = await extractWorkloadsFromPrompt(
      "Legal document review agent requiring frontier best quality in real-time"
    );

    expect(res.workloads).toHaveLength(1);
    expect(res.workloads[0].qualityReq).toBe("frontier");
    expect(res.workloads[0].latencyReq).toBe("realtime");
  });
});