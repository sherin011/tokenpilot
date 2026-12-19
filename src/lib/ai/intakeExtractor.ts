import { MODELS } from "@/data/models";
import {
  workloadInputSchema,
  type ValidatedWorkloadInput,
} from "@/lib/validation/workloadSchema";

export interface IntakeExtractionResult {
  workloads: ValidatedWorkloadInput[];
  source: "llm" | "heuristic";
  warnings: string[];
}

function defaultModelId(): string {
  return MODELS[0]?.id ?? "gpt-4o";
}

function matchModelFromText(text: string): {
  modelId: string;
  provider?: string;
  inferred: boolean;
} {
  const lower = text.toLowerCase();
  for (const m of MODELS) {
    const idLower = m.id.toLowerCase();
    const nameLower = (m.name ?? m.id).toLowerCase();
    if (lower.includes(idLower) || lower.includes(nameLower)) {
      return { modelId: m.id, provider: m.provider, inferred: false };
    }
  }
  const fallback = MODELS[0];
  return {
    modelId: fallback?.id ?? defaultModelId(),
    provider: fallback?.provider,
    inferred: true,
  };
}

function parseRequestsPerMonth(text: string): { value: number; inferred: boolean } {
  const lower = text.toLowerCase();
  const match = lower.match(
    /(\d+(?:\.\d+)?)\s*(k|m|million|thousand)?\s*(?:requests?|calls?|req|prompts?|messages?)(?:\s*\/?\s*(?:mo|month|per month))?/
  );
  if (match) {
    let n = Number(match[1]);
    const unit = match[2];
    if (unit === "k" || unit === "thousand") n *= 1_000;
    if (unit === "m" || unit === "million") n *= 1_000_000;
    if (Number.isFinite(n) && n >= 1) {
      return { value: Math.round(Math.min(n, 1_000_000_000)), inferred: false };
    }
  }
  return { value: 100_000, inferred: true };
}

function parseTokens(
  text: string,
  kind: "input" | "output"
): { value: number; inferred: boolean } {
  const lower = text.toLowerCase();
  const pattern =
    kind === "input"
      ? /(\d+(?:\.\d+)?)\s*(k)?\s*(?:input|prompt)\s*tokens?/
      : /(\d+(?:\.\d+)?)\s*(k)?\s*(?:output|completion|response)\s*tokens?/;
  const match = lower.match(pattern);
  if (match) {
    let n = Number(match[1]);
    if (match[2] === "k") n *= 1_000;
    if (Number.isFinite(n) && n >= 1) {
      return { value: Math.round(Math.min(n, 2_000_000)), inferred: false };
    }
  }
  return { value: kind === "input" ? 1_200 : 300, inferred: true };
}

function extractHeuristic(prompt: string): IntakeExtractionResult {
  const lower = prompt.toLowerCase();
  const inferredFields: string[] = [];

  const modelMatch = matchModelFromText(prompt);
  if (modelMatch.inferred) inferredFields.push("modelId");

  const reqMatch = parseRequestsPerMonth(prompt);
  if (reqMatch.inferred) inferredFields.push("requestsPerMonth");

  const inTok = parseTokens(prompt, "input");
  if (inTok.inferred) inferredFields.push("avgInputTokens");

  const outTok = parseTokens(prompt, "output");
  if (outTok.inferred) inferredFields.push("avgOutputTokens");

  let taskType: ValidatedWorkloadInput["taskType"] = "chat";
  if (/classif|tag|label|triage|moderation/.test(lower)) taskType = "classification";
  else if (/summari[sz]|digest|tldr/.test(lower)) taskType = "summarisation";
  else if (/code|coding|pr review|refactor/.test(lower)) taskType = "code";
  else if (/rag|retriev|vector|search|kb|knowledge/.test(lower)) taskType = "rag";
  else if (/agent|workflow|tool call|autonomous/.test(lower)) taskType = "agentic";
  else inferredFields.push("taskType");

  let qualityReq: ValidatedWorkloadInput["qualityReq"] = "good_enough";
  if (/frontier|best quality|critical|legal|medical|zero error|highest/.test(lower)) {
    qualityReq = "frontier";
  } else if (/cheap|budget|lowest cost|simple/.test(lower)) {
    qualityReq = "cheapest";
  } else {
    inferredFields.push("qualityReq");
  }

  let latencyReq: ValidatedWorkloadInput["latencyReq"] = "balanced";
  if (/real[- ]?time|live|instant|streaming|interactive/.test(lower)) {
    latencyReq = "realtime";
  } else if (/batch|overnight|async|offline|cron|background/.test(lower)) {
    latencyReq = "batch_ok";
  } else {
    inferredFields.push("latencyReq");
  }

  let repeatedPrefixShare = 20;
  const cacheMatch = lower.match(/(\d{1,2})\s*%?\s*(?:cache|cached|system prompt|repeated|prefix)/);
  if (cacheMatch) {
    repeatedPrefixShare = Math.min(95, Math.max(0, Number(cacheMatch[1])));
  } else {
    inferredFields.push("repeatedPrefixShare");
  }

  let batchableShare = latencyReq === "batch_ok" ? 80 : 10;
  const batchMatch = lower.match(/(\d{1,3})\s*%?\s*(?:batch|batchable|async)/);
  if (batchMatch) {
    batchableShare = Math.min(100, Math.max(0, Number(batchMatch[1])));
  } else {
    inferredFields.push("batchableShare");
  }

  const label = prompt.trim().slice(0, 60) || "Parsed Workload";

  const candidate = {
    id: `wl_${Date.now().toString(36)}`,
    label,
    provider: modelMatch.provider,
    modelId: modelMatch.modelId,
    requestsPerMonth: reqMatch.value,
    avgInputTokens: inTok.value,
    avgOutputTokens: outTok.value,
    taskType,
    qualityReq,
    latencyReq,
    repeatedPrefixShare,
    batchableShare,
    inferredFields,
  };

  const parsed = workloadInputSchema.safeParse(candidate);
  const warnings =
    inferredFields.length > 0
      ? [`Inferred defaults for: ${inferredFields.join(", ")}. Review before locking the report.`]
      : [];

  return {
    workloads: parsed.success ? [parsed.data] : [],
    source: "heuristic",
    warnings: parsed.success
      ? warnings
      : ["Could not construct a valid workload from the prompt."],
  };
}

export async function extractWorkloadsFromPrompt(
  prompt: string
): Promise<IntakeExtractionResult> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return extractHeuristic(prompt);
  }

  const catalogIds = MODELS.map((m) => `${m.id} (${m.provider})`).join(", ");

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: [
              "Extract LLM workload items from the user's plain-English description.",
              `Use ONLY modelId values from this catalog: ${catalogIds}.`,
              "Return JSON: { \"workloads\": [ { id, label, modelId, requestsPerMonth, avgInputTokens, avgOutputTokens, taskType, qualityReq, latencyReq, repeatedPrefixShare, batchableShare, inferredFields } ] }.",
              "Allowed taskType: chat, classification, summarisation, code, rag, agentic.",
              "Allowed qualityReq: frontier, good_enough, cheapest.",
              "Allowed latencyReq: realtime, balanced, batch_ok.",
              "Bounds: repeatedPrefixShare 0-95, batchableShare 0-100.",
            ].join(" "),
          },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!res.ok) {
      return extractHeuristic(prompt);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = data.choices?.[0]?.message?.content;
    if (!rawContent) {
      return extractHeuristic(prompt);
    }

    const parsedJson = JSON.parse(rawContent) as { workloads?: unknown[] };
    const list = Array.isArray(parsedJson.workloads) ? parsedJson.workloads : [];
    const valid: ValidatedWorkloadInput[] = [];
    const warnings: string[] = [];

    for (const item of list) {
      const check = workloadInputSchema.safeParse(item);
      if (check.success) valid.push(check.data);
      else warnings.push("Skipped one LLM-extracted workload that failed schema validation.");
    }

    if (valid.length === 0) {
      return extractHeuristic(prompt);
    }

    return { workloads: valid, source: "llm", warnings };
  } catch {
    return extractHeuristic(prompt);
  }
}