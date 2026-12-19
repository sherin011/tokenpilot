"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  PenLine,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import {
  MODELS,
  PROVIDERS,
  getModelById,
  getModelsByProvider,
  type LatencyRequirement,
  type ProviderId,
  type QualityRequirement,
  type TaskType,
} from "@/data/models";

export interface WorkloadLine {
  id: string;
  label: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityReq: QualityRequirement;
  latencyReq: LatencyRequirement;
  repeatedPrefixShare: number;
  batchableShare: number;
  inferredFields?: string[];
}

export const WORKLOAD_STORAGE_KEY = "tokenpilot_workloads_v1";

const DEFAULT_WORKLOAD: WorkloadLine = {
  id: "wl-1",
  label: "Customer Support Bot",
  provider: "openai",
  modelId: "gpt-4o",
  requestsPerMonth: 100000,
  avgInputTokens: 2000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityReq: "good_enough",
  latencyReq: "realtime",
  repeatedPrefixShare: 40,
  batchableShare: 0,
};

const AI_EXAMPLE =
  "Naanga monthly 100,000 customer support requests process panrom. GPT model use panrom. Average input 2,000 tokens and output 500 tokens.";

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function clampFinite(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

/**
 * Lightweight local heuristic parser so users can test plain-English extraction
 * & review/edit inferred fields right away, while backend /api/intake (Gemini + Zod)
 * handles full extraction & fallback in the next milestone.
 */
function parsePlainEnglishDraft(text: string): {
  lines: WorkloadLine[];
  note: string;
} {
  const lower = text.toLowerCase();

  let provider: ProviderId = "openai";
  if (lower.includes("claude") || lower.includes("anthropic")) provider = "anthropic";
  else if (lower.includes("gemini") || lower.includes("google")) provider = "google";
  else if (lower.includes("mistral")) provider = "mistral";
  else if (lower.includes("deepseek")) provider = "deepseek";
  else if (lower.includes("llama") || lower.includes("groq")) provider = "groq";

  const providerModels = getModelsByProvider(provider);
  const flagship =
    providerModels.find((m) => m.tier === "frontier") ?? providerModels[0] ?? MODELS[0];

  // Parse request counts like 100,000, 40k, or 1.5m
  const reqMatch = lower.match(
    /(\d+(?:\.\d+)?(?:,\d{3})*)\s*(k|m)?\s*(requests?|chats?|tickets?|calls?)/
  );
  let requests = 100000;
  if (reqMatch) {
    const base = Number(reqMatch[1].replace(/,/g, ""));
    const mult = reqMatch[2] === "k" ? 1000 : reqMatch[2] === "m" ? 1_000_000 : 1;
    if (Number.isFinite(base) && base > 0) requests = Math.round(base * mult);
  }

  // Parse input tokens
  const inMatch =
    lower.match(/input[^0-9]*(\d+(?:\.\d+)?(?:,\d{3})*)/i) ??
    lower.match(/(\d+(?:\.\d+)?(?:,\d{3})*)\s*input/i);
  const avgInputTokens = inMatch
    ? Math.max(1, Math.round(Number(inMatch[1].replace(/,/g, "")) || 2000))
    : 2000;

  // Parse output tokens
  const outMatch =
    lower.match(/output[^0-9]*(\d+(?:\.\d+)?(?:,\d{3})*)/i) ??
    lower.match(/(\d+(?:\.\d+)?(?:,\d{3})*)\s*output/i);
  const avgOutputTokens = outMatch
    ? Math.max(1, Math.round(Number(outMatch[1].replace(/,/g, "")) || 500))
    : 500;

  let taskType: TaskType = "chat";
  if (lower.includes("tag") || lower.includes("classif") || lower.includes("extract")) {
    taskType = "classification";
  } else if (lower.includes("summar")) {
    taskType = "summarisation";
  } else if (lower.includes("code") || lower.includes("sql")) {
    taskType = "code";
  } else if (lower.includes("rag") || lower.includes("doc") || lower.includes("q&a")) {
    taskType = "rag";
  } else if (lower.includes("agent")) {
    taskType = "agentic";
  }

  const hasLongSystem = lower.includes("system prompt") || lower.includes("long context");
  const isBatch = lower.includes("nightly") || lower.includes("batch") || lower.includes("24h");

  const inferredFields: string[] = [];
  if (!reqMatch) inferredFields.push("requestsPerMonth");
  if (!inMatch) inferredFields.push("avgInputTokens");
  if (!outMatch) inferredFields.push("avgOutputTokens");
  inferredFields.push("repeatedPrefixShare", "batchableShare", "qualityReq", "latencyReq");

  const extracted: WorkloadLine = {
    id: createId("wl-ai"),
    label:
      taskType === "classification"
        ? "Ticket / Classification Job"
        : taskType === "summarisation"
          ? "Summarisation Workload"
          : "Customer Support Workload",
    provider,
    modelId: flagship.id,
    requestsPerMonth: requests,
    avgInputTokens,
    avgOutputTokens,
    taskType,
    qualityReq: taskType === "classification" ? "cheapest" : "good_enough",
    latencyReq: isBatch ? "batch_ok" : "realtime",
    repeatedPrefixShare: hasLongSystem ? 65 : 30,
    batchableShare: isBatch ? 90 : 0,
    inferredFields,
  };

  return {
    lines: [extracted],
    note: "Draft parsed from your description. Review or edit any field (including inferred defaults) before analyzing costs.",
  };
}

function normalizeWorkloadLine(
  raw: unknown,
  fallbackIndex: number,
  seenIds?: Set<string>
): WorkloadLine {
  const candidate = (raw && typeof raw === "object" ? raw : {}) as Partial<WorkloadLine>;
  const provider = PROVIDERS.some((p) => p.id === candidate.provider)
    ? (candidate.provider as ProviderId)
    : DEFAULT_WORKLOAD.provider;
  const providerModels = getModelsByProvider(provider);
  const modelValid = providerModels.some((m) => m.id === candidate.modelId);
  const modelId = modelValid
    ? (candidate.modelId as string)
    : (providerModels[0] ?? MODELS[0]).id;

  const baseId =
    typeof candidate.id === "string" && candidate.id.trim()
      ? candidate.id.trim()
      : `wl-${fallbackIndex + 1}`;
  let uniqueId = baseId;
  if (seenIds) {
    if (seenIds.has(uniqueId)) {
      uniqueId = `${baseId}-${fallbackIndex + 1}`;
    }
    seenIds.add(uniqueId);
  }

  return {
    id: uniqueId,
    label:
      typeof candidate.label === "string" && candidate.label.trim()
        ? candidate.label.trim()
        : `Workload ${fallbackIndex + 1}`,
    provider,
    modelId,
    requestsPerMonth: clampFinite(candidate.requestsPerMonth, 0, 1_000_000_000, 0),
    avgInputTokens: clampFinite(candidate.avgInputTokens, 0, 2_000_000, 0),
    avgOutputTokens: clampFinite(candidate.avgOutputTokens, 0, 2_000_000, 0),
    taskType: candidate.taskType ?? DEFAULT_WORKLOAD.taskType,
    qualityReq: candidate.qualityReq ?? DEFAULT_WORKLOAD.qualityReq,
    latencyReq: candidate.latencyReq ?? DEFAULT_WORKLOAD.latencyReq,
    repeatedPrefixShare: clampFinite(candidate.repeatedPrefixShare, 0, 95, 0),
    batchableShare: clampFinite(candidate.batchableShare, 0, 100, 0),
    inferredFields: Array.isArray(candidate.inferredFields) ? candidate.inferredFields : undefined,
  };
}

export default function AnalyzePage() {
  const router = useRouter();
  const [mode, setMode] = useState<"ai" | "manual">("manual");
  const [plainInput, setPlainInput] = useState("");
  const [draftLines, setDraftLines] = useState<WorkloadLine[] | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [lines, setLines] = useState<WorkloadLine[]>([DEFAULT_WORKLOAD]);
  const [hydrated, setHydrated] = useState(false);

  // Restore saved state on reload with duplicate-ID protection
  useEffect(() => {
    try {
      const raw = localStorage.getItem(WORKLOAD_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed) && parsed.length > 0) {
          const seenIds = new Set<string>();
          const normalized = parsed.map((item, idx) => normalizeWorkloadLine(item, idx, seenIds)); queueMicrotask(() => setLines(normalized));
        }
      }
    } catch {
      // Ignore invalid JSON in localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist form state across reloads
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WORKLOAD_STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore storage quota errors
    }
  }, [lines, hydrated]);

  function updateLine(
    list: WorkloadLine[],
    id: string,
    patch: Partial<WorkloadLine>
  ): WorkloadLine[] {
    return list.map((item) => (item.id === id ? { ...item, ...patch } : item));
  }

  function handleProviderChange(
    list: WorkloadLine[],
    id: string,
    provider: ProviderId
  ): WorkloadLine[] {
    const firstModel = getModelsByProvider(provider)[0] ?? MODELS[0];
    return updateLine(list, id, { provider, modelId: firstModel.id });
  }

  function addWorkloadRow() {
    const nextIndex = lines.length + 1;
    setLines((prev) => [
      ...prev,
      {
        id: createId("wl"),
        label: `Workload ${nextIndex}`,
        provider: "openai",
        modelId: "gpt-4o",
        requestsPerMonth: 50000,
        avgInputTokens: 1200,
        avgOutputTokens: 300,
        taskType: "classification",
        qualityReq: "cheapest",
        latencyReq: "batch_ok",
        repeatedPrefixShare: 20,
        batchableShare: 80,
      },
    ]);
  }

  function removeWorkloadRow(id: string) {
    setLines((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== id) : prev));
  }

  function handleExtractPlainEnglish(e: React.FormEvent) {
    e.preventDefault();
    if (!plainInput.trim()) {
      setStatusBanner("Please enter a short description of your workload first.");
      return;
    }
    const parsed = parsePlainEnglishDraft(plainInput);
    setDraftLines(parsed.lines);
    setStatusBanner(parsed.note);
  }

  function handleConfirmDraft() {
    if (!draftLines || draftLines.length === 0) return;
    setLines(draftLines);
    setDraftLines(null);
    setMode("manual");
    setStatusBanner("Confirmed extracted workload into your editable rows below.");
  }

  function handleAnalyzeCosts() {
    const seenIds = new Set<string>();
    const normalized = lines.map((item, idx) => {
      const clean = normalizeWorkloadLine(item, idx, seenIds);
      return {
        ...clean,
        requestsPerMonth: Math.max(1, clean.requestsPerMonth),
        avgInputTokens: Math.max(1, clean.avgInputTokens),
        avgOutputTokens: Math.max(1, clean.avgOutputTokens),
      };
    });

    setLines(normalized);
    try {
      localStorage.setItem(WORKLOAD_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage errors
    }
    router.push("/report/live");
  }

  // Total estimated monthly usage summary
  const totalRequests = lines.reduce((sum, l) => sum + (l.requestsPerMonth || 0), 0);
  const totalInputTokens = lines.reduce(
    (sum, l) => sum + (l.requestsPerMonth || 0) * (l.avgInputTokens || 0),
    0
  );
  const totalOutputTokens = lines.reduce(
    (sum, l) => sum + (l.requestsPerMonth || 0) * (l.avgOutputTokens || 0),
    0
  );

  function renderLineEditor(item: WorkloadLine, index: number, isDraft: boolean) {
    const providerModels = getModelsByProvider(item.provider);
    const inferred = new Set(item.inferredFields ?? []);

    const onPatch = (patch: Partial<WorkloadLine>) => {
      if (isDraft && draftLines) {
        setDraftLines(updateLine(draftLines, item.id, patch));
      } else {
        setLines((prev) => updateLine(prev, item.id, patch));
      }
    };

    const onProvider = (provider: ProviderId) => {
      if (isDraft && draftLines) {
        setDraftLines(handleProviderChange(draftLines, item.id, provider));
      } else {
        setLines((prev) => handleProviderChange(prev, item.id, provider));
      }
    };

    return (
      <div
        key={item.id}
        className="rounded-2xl border border-white/[0.09] bg-[#0B1120]/90 p-5 sm:p-6"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-purple-500/15 text-xs font-semibold text-cyan-300">
              {index + 1}
            </span>
            <input
              type="text"
              value={item.label}
              onChange={(e) => onPatch({ label: e.target.value })}
              aria-label={`Workload ${index + 1} name`}
              className="w-full max-w-sm rounded-lg border border-white/10 bg-[#0F172A] px-3 py-1.5 text-sm font-medium text-white focus:border-cyan-400/60 focus:outline-none"
            />
          </div>

          {!isDraft && lines.length > 1 && (
            <button
              type="button"
              onClick={() => removeWorkloadRow(item.id)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-400 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Provider */}
          <label className="block text-xs text-slate-400">
            Provider
            <select
              value={item.provider}
              onChange={(e) => onProvider(e.target.value as ProviderId)}
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3 py-2 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
            >
              {PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          {/* Model */}
          <label className="block text-xs text-slate-400">
            Model
            <select
              value={item.modelId}
              onChange={(e) => onPatch({ modelId: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3 py-2 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
            >
              {providerModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.tier})
                </option>
              ))}
            </select>
          </label>

          {/* Monthly requests */}
          <label className="block text-xs text-slate-400">
            <span className="flex items-center justify-between gap-2">
              <span>Monthly requests</span>
              {inferred.has("requestsPerMonth") && (
                <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-medium text-purple-200">
                  Inferred
                </span>
              )}
            </span>
            <input
              type="number"
              min={0}
              value={item.requestsPerMonth}
              onChange={(e) =>
                onPatch({ requestsPerMonth: clampFinite(e.target.value, 0, 1_000_000_000, 0) })
              }
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3 py-2 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
            />
          </label>

          {/* Input tokens/request */}
          <label className="block text-xs text-slate-400">
            <span className="flex items-center justify-between gap-2">
              <span>Input tokens/request</span>
              {inferred.has("avgInputTokens") && (
                <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-medium text-purple-200">
                  Inferred
                </span>
              )}
            </span>
            <input
              type="number"
              min={0}
              value={item.avgInputTokens}
              onChange={(e) =>
                onPatch({ avgInputTokens: clampFinite(e.target.value, 0, 2_000_000, 0) })
              }
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3 py-2 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
            />
          </label>

          {/* Output tokens/request */}
          <label className="block text-xs text-slate-400">
            <span className="flex items-center justify-between gap-2">
              <span>Output tokens/request</span>
              {inferred.has("avgOutputTokens") && (
                <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-medium text-purple-200">
                  Inferred
                </span>
              )}
            </span>
            <input
              type="number"
              min={0}
              value={item.avgOutputTokens}
              onChange={(e) =>
                onPatch({ avgOutputTokens: clampFinite(e.target.value, 0, 2_000_000, 0) })
              }
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3 py-2 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
            />
          </label>

          {/* Task type */}
          <label className="block text-xs text-slate-400">
            Task type
            <select
              value={item.taskType}
              onChange={(e) => onPatch({ taskType: e.target.value as TaskType })}
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3 py-2 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
            >
              <option value="chat">Chat</option>
              <option value="classification">Classification / Extraction</option>
              <option value="summarisation">Summarisation</option>
              <option value="code">Code Generation</option>
              <option value="rag">RAG / Q&amp;A</option>
              <option value="agentic">Agentic / Multi-step</option>
            </select>
          </label>

          {/* Quality requirement */}
          <label className="block text-xs text-slate-400">
            <span className="flex items-center justify-between gap-2">
              <span>Quality requirement</span>
              {inferred.has("qualityReq") && (
                <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-medium text-purple-200">
                  Inferred
                </span>
              )}
            </span>
            <select
              value={item.qualityReq}
              onChange={(e) => onPatch({ qualityReq: e.target.value as QualityRequirement })}
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3 py-2 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
            >
              <option value="frontier">Must stay frontier</option>
              <option value="good_enough">Good enough is fine</option>
              <option value="cheapest">Cheapest that works</option>
            </select>
          </label>

          {/* Latency requirement */}
          <label className="block text-xs text-slate-400">
            <span className="flex items-center justify-between gap-2">
              <span>Latency requirement</span>
              {inferred.has("latencyReq") && (
                <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-medium text-purple-200">
                  Inferred
                </span>
              )}
            </span>
            <select
              value={item.latencyReq}
              onChange={(e) => onPatch({ latencyReq: e.target.value as LatencyRequirement })}
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3 py-2 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
            >
              <option value="realtime">Real-time interactive</option>
              <option value="balanced">Standard / async ok</option>
              <option value="batch_ok">Can wait up to 24h</option>
            </select>
          </label>

          {/* Repeated prefix % & Batch % */}
          <div className="space-y-3 rounded-xl border border-white/[0.06] bg-[#0F172A]/70 p-3">
            <label className="block text-xs text-slate-300">
              <span className="flex items-center justify-between">
                <span>
                  Repeated prefix: <strong>{item.repeatedPrefixShare}%</strong>
                </span>
                {inferred.has("repeatedPrefixShare") && (
                  <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] text-purple-200">
                    Inferred
                  </span>
                )}
              </span>
              <input
                type="range"
                min={0}
                max={95}
                step={5}
                value={item.repeatedPrefixShare}
                onChange={(e) => onPatch({ repeatedPrefixShare: Number(e.target.value) })}
                className="mt-1.5 w-full accent-cyan-400"
              />
            </label>

            <label className="block text-xs text-slate-300">
              <span className="flex items-center justify-between">
                <span>
                  24h batch share: <strong>{item.batchableShare}%</strong>
                </span>
                {inferred.has("batchableShare") && (
                  <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] text-purple-200">
                    Inferred
                  </span>
                )}
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={item.batchableShare}
                onChange={(e) => onPatch({ batchableShare: Number(e.target.value) })}
                className="mt-1.5 w-full accent-purple-400"
              />
            </label>
          </div>
        </div>

        <p className="mt-4 text-[11px] text-slate-500">
          Current selection: {getModelById(item.modelId)?.name ?? item.modelId} â€¢{" "}
          {((item.requestsPerMonth * item.avgInputTokens) / 1_000_000).toFixed(2)}M input tokens/mo â€¢{" "}
          {((item.requestsPerMonth * item.avgOutputTokens) / 1_000_000).toFixed(2)}M output tokens/mo
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#060913] text-slate-100">
      {/* Ambient glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-44 left-1/3 h-[440px] w-[760px] -translate-x-1/2 rounded-full bg-purple-600/15 blur-[130px]" />
        <div className="absolute right-0 top-72 h-[360px] w-[360px] rounded-full bg-cyan-500/10 blur-[110px]" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#060913]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-cyan-400 text-slate-950">
              <Zap className="h-4 w-4 fill-current" />
            </span>
            <span className="text-base text-white sm:text-lg">
              Token<span className="text-cyan-400">Pilot</span>
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-300 transition hover:text-white sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14">
        {/* Heading */}
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Step 1 of 3 â€¢ Workload Setup
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Understand Your LLM Workload
          </h1>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">
            Enter workload details manually or describe them in plain English and review before
            running cost calculations.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setMode("manual")}
            className={`rounded-2xl border p-5 text-left transition ${
              mode === "manual"
                ? "border-purple-400/70 bg-purple-500/10 shadow-lg shadow-purple-600/15"
                : "border-white/[0.08] bg-[#0B1120]/80 hover:border-white/20"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.06] text-purple-300">
                <PenLine className="h-4 w-4" />
              </span>
              {mode === "manual" && (
                <span className="rounded-full bg-purple-500/20 px-2.5 py-0.5 text-[11px] font-medium text-purple-200">
                  Active
                </span>
              )}
            </div>
            <h2 className="mt-3 text-base font-semibold text-white">Manual Input</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-sm">
              Add one or multiple workload rows with exact models, token counts, and task types.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setMode("ai")}
            className={`rounded-2xl border p-5 text-left transition ${
              mode === "ai"
                ? "border-cyan-400/70 bg-cyan-500/10 shadow-lg shadow-cyan-500/15"
                : "border-white/[0.08] bg-[#0B1120]/80 hover:border-white/20"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-400/15 text-cyan-300">
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="rounded-full bg-cyan-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
                AI Powered
              </span>
            </div>
            <h2 className="mt-3 text-base font-semibold text-white">AI Input</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-sm">
              Describe workload in plain English, inspect inferred values, and confirm before math.
            </p>
          </button>
        </div>

        {/* AI Plain-English Intake Panel */}
        {mode === "ai" && (
          <section className="mt-6 rounded-2xl border border-white/[0.09] bg-[#0B1120]/90 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-white">
                Describe your workload in plain English
              </h2>
              <button
                type="button"
                onClick={() => setPlainInput(AI_EXAMPLE)}
                className="text-xs font-medium text-cyan-400 hover:underline"
              >
                Use sample prompt
              </button>
            </div>

            <form onSubmit={handleExtractPlainEnglish} className="mt-3 space-y-3">
              <textarea
                value={plainInput}
                onChange={(e) => setPlainInput(e.target.value)}
                rows={3}
                maxLength={1000}
                placeholder={`Example: "${AI_EXAMPLE}"`}
                className="w-full rounded-xl border border-white/10 bg-[#0F172A] p-3.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500">{plainInput.length}/1000 characters</span>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-95 sm:text-sm"
                >
                  Extract &amp; Review Fields
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>

            {/* Editable AI Draft Preview before calculation */}
            {draftLines && draftLines.length > 0 && (
              <div className="mt-6 border-t border-white/[0.08] pt-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-cyan-300">
                      Review Extracted Fields Before Calculation
                    </h3>
                    <p className="text-xs text-slate-400">
                      Edit any value below, then confirm to load into your workload list.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleConfirmDraft}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-300"
                  >
                    <Check className="h-4 w-4" />
                    Confirm &amp; Use Workload
                  </button>
                </div>

                <div className="space-y-4">
                  {draftLines.map((d, idx) => renderLineEditor(d, idx, true))}
                </div>
              </div>
            )}
          </section>
        )}

        {statusBanner && (
          <div className="mt-5 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-3 text-xs text-cyan-200 sm:text-sm">
            {statusBanner}
          </div>
        )}

        {/* Multi-Workload Manual Editor */}
        <section className="mt-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Active Workloads ({lines.length})
              </h2>
              <p className="text-xs text-slate-400">
                Saved automatically in your browser across page reloads.
              </p>
            </div>
            <button
              type="button"
              onClick={addWorkloadRow}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-white transition hover:border-cyan-400/50 hover:bg-white/[0.09] sm:text-sm"
            >
              <Plus className="h-4 w-4 text-cyan-400" />
              Add Workload Row
            </button>
          </div>

          <div className="space-y-4">
            {lines.map((line, idx) => renderLineEditor(line, idx, false))}
          </div>

          {/* Total Estimated Monthly Usage Summary Bar */}
          <div className="rounded-2xl border border-white/[0.1] bg-[#0B1120]/95 p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="grid flex-1 gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-400">Total Monthly Requests</p>
                  <p className="mt-1 text-xl font-bold text-white">
                    {totalRequests.toLocaleString("en-US")}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Est. Monthly Input Tokens</p>
                  <p className="mt-1 text-xl font-bold text-cyan-300">
                    {(totalInputTokens / 1_000_000).toFixed(2)}M
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Est. Monthly Output Tokens</p>
                  <p className="mt-1 text-xl font-bold text-purple-300">
                    {(totalOutputTokens / 1_000_000).toFixed(2)}M
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAnalyzeCosts}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-600/20 transition hover:opacity-95"
              >
                Analyze Costs
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}