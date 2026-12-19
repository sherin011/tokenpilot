"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Copy,
  Printer,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { SavingsChart } from "@/components/report/SavingsChart";
import {
  analyzePortfolio,
  type PortfolioAnalysis,
  type WorkloadInput,
} from "@/lib/calculations/costEngine";
import { MODELS, getModelById } from "@/data/models";
import { WORKLOAD_STORAGE_KEY, type WorkloadLine } from "@/app/analyze/page";

const SHARED_REPORTS_KEY = "tokenpilot_shared_reports_v1";

interface SavedReportRecord {
  id: string;
  createdAt: string;
  workloads: WorkloadInput[];
  portfolio: PortfolioAnalysis;
}

function normalizeWorkloads(raw: unknown[]): WorkloadInput[] {
  return raw.map((item, idx) => {
    const w =
      item && typeof item === "object"
        ? (item as Partial<WorkloadLine & WorkloadInput>)
        : {};
    const resolvedModelId =
      typeof w.modelId === "string" && getModelById(w.modelId)
        ? w.modelId
        : (MODELS[0]?.id ?? "gpt-4o");

    return {
      id: typeof w.id === "string" && w.id ? w.id : `wl-${idx + 1}`,
      label:
        typeof w.label === "string" && w.label.trim()
          ? w.label
          : `Workload ${idx + 1}`,
      modelId: resolvedModelId,
      requestsPerMonth: Math.max(1, Number(w.requestsPerMonth) || 0),
      avgInputTokens: Math.max(1, Number(w.avgInputTokens) || 0),
      avgOutputTokens: Math.max(1, Number(w.avgOutputTokens) || 0),
      taskType: w.taskType ?? "chat",
      qualityReq: w.qualityReq ?? "good_enough",
      latencyReq: w.latencyReq ?? "realtime",
      repeatedPrefixShare: Math.min(
        95,
        Math.max(0, Number(w.repeatedPrefixShare) || 0)
      ),
      batchableShare: Math.min(
        100,
        Math.max(0, Number(w.batchableShare) || 0)
      ),
    };
  });
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

function formatExactUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function ShareableReportPage() {
  const params = useParams<{ id: string }>();
  const reportId =
    typeof params?.id === "string" && params.id ? params.id : "live";

  const [report, setReport] = useState<SavedReportRecord | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;

    const hydrate = () => {
      let nextReport: SavedReportRecord | null = null;

      try {
        const savedMapRaw = localStorage.getItem(SHARED_REPORTS_KEY);
        if (savedMapRaw) {
          const savedMap = JSON.parse(savedMapRaw) as Record<
            string,
            SavedReportRecord
          >;
          if (savedMap[reportId]?.portfolio) {
            nextReport = savedMap[reportId];
          }
        }

        if (!nextReport) {
          // Fallback: if someone opens /report/[id] in the same browser with active workloads
          const rawWorkloads = localStorage.getItem(WORKLOAD_STORAGE_KEY);
          if (rawWorkloads) {
            const parsed = JSON.parse(rawWorkloads) as unknown;
            if (Array.isArray(parsed) && parsed.length > 0) {
              const normalized = normalizeWorkloads(parsed);
              nextReport = {
                id: reportId,
                createdAt: new Date().toISOString(),
                workloads: normalized,
                portfolio: analyzePortfolio(normalized),
              };
            }
          }
        }
      } catch {
        // Ignore corrupt localStorage
      }

      if (!active) return;
      setReport(nextReport);
      setLoaded(true);
    };

    const timerId = window.setTimeout(hydrate, 0);
    return () => {
      active = false;
      window.clearTimeout(timerId);
    };
  }, [reportId]);

  function handleCopyLink() {
    if (typeof window === "undefined") return;
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  }

  function handlePrintPdf() {
    if (typeof window === "undefined") return;
    window.print();
  }

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060913] text-sm text-slate-300">
        Loading shareable report...
      </div>
    );
  }

  if (!report) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060913] px-4 text-slate-100">
        <div className="max-w-md rounded-2xl border border-white/[0.09] bg-[#0B1120] p-8 text-center">
          <AlertCircle className="mx-auto h-9 w-9 text-cyan-400" />
          <h1 className="mt-4 text-xl font-bold text-white">Report Not Found</h1>
          <p className="mt-2 text-sm text-slate-400">
            This report link does not exist in this browser yet. Run a new
            workload analysis to generate a fresh shareable report.
          </p>
          <Link
            href="/analyze"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Start New Analysis
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const { portfolio } = report;
  const monthlySavings = Math.max(
    0,
    portfolio.totalCurrentMonthlyCost - portfolio.totalOptimizedMonthlyCost
  );
  const formattedDate = new Date(report.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const optimizedBarPct =
    portfolio.totalCurrentMonthlyCost > 0
      ? Math.max(
          4,
          Math.min(
            100,
            (portfolio.totalOptimizedMonthlyCost /
              portfolio.totalCurrentMonthlyCost) *
              100
          )
        )
      : 0;

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 print:bg-white print:text-slate-900">
      {/* Top Action Bar (hidden when printing PDF) */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#060913]/90 backdrop-blur-md print:hidden">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold tracking-tight"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-cyan-400 text-slate-950">
              <Zap className="h-4 w-4 fill-current" />
            </span>
            <span className="text-base text-white">
              Token<span className="text-cyan-400">Pilot</span>
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/analyze"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-200 transition hover:bg-white/[0.08]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Edit Workloads
            </Link>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/10"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-cyan-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? "Copied!" : "Copy Link"}
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-95"
            >
              <Printer className="h-3.5 w-3.5" />
              Download PDF
            </button>
          </div>
        </div>
      </header>

      {/* Main Report Card */}
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 print:max-w-none print:py-4">
        <article className="space-y-8 rounded-2xl border border-white/[0.09] bg-[#0B1120] p-6 sm:p-8 print:space-y-6 print:border-slate-300 print:bg-white print:text-slate-900">
          {/* Branding & Meta */}
          <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-center print:break-inside-avoid print:border-slate-300">
            <div>
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-cyan-400 print:text-purple-700" />
                <span className="text-lg font-bold text-white print:text-slate-900">
                  TokenPilot Optimization Report
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400 print:text-slate-600">
                Report ID:{" "}
                <code className="text-slate-200 print:text-slate-800">
                  {report.id}
                </code>
              </p>
            </div>

            <div className="flex flex-col items-start gap-1 text-xs text-slate-400 sm:items-end print:text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-cyan-400" />
                Created: {formattedDate}
              </span>
              <span className="inline-flex items-center gap-1.5 text-emerald-300 print:text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Public-safe (no email or API keys exposed)
              </span>
            </div>
          </div>

          {/* Executive Summary Metrics */}
          <div className="grid gap-4 sm:grid-cols-3 print:break-inside-avoid">
            <div className="rounded-xl border border-white/[0.07] bg-[#0F172A] p-4 print:border-slate-300 print:bg-slate-50">
              <p className="text-xs text-slate-400 print:text-slate-600">
                Total Monthly Spend
              </p>
              <p className="mt-1 text-2xl font-bold text-white print:text-slate-900">
                {formatUsd(portfolio.totalCurrentMonthlyCost)}
              </p>
            </div>
            <div className="rounded-xl border border-cyan-400/25 bg-[#0F172A] p-4 print:border-slate-300 print:bg-slate-50">
              <p className="text-xs text-cyan-300 print:text-slate-600">
                Optimized Monthly Spend
              </p>
              <p className="mt-1 text-2xl font-bold text-cyan-300 print:text-purple-700">
                {formatUsd(portfolio.totalOptimizedMonthlyCost)}
              </p>
            </div>
            <div className="rounded-xl border border-purple-400/30 bg-purple-500/10 p-4 print:border-slate-300 print:bg-slate-50">
              <p className="text-xs text-purple-200 print:text-slate-600">
                Annual Savings
              </p>
              <p className="mt-1 text-2xl font-bold text-white print:text-slate-900">
                {formatUsd(portfolio.totalAnnualSavings)}
              </p>
              <p className="mt-0.5 text-xs text-purple-200 print:text-slate-700">
                {portfolio.overallSavingsPercent.toFixed(1)}% cost reduction
              </p>
            </div>
          </div>

          {/* Threshold Callout */}
          {monthlySavings > 1000 ? (
            <section className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 p-5 print:break-inside-avoid print:border-slate-300 print:bg-slate-50">
              <h2 className="text-sm font-semibold text-cyan-200 print:text-slate-900">
                High-Savings Opportunity: Talk to Meterline
              </h2>
              <p className="mt-1 text-xs text-slate-300 print:text-slate-700">
                Estimated savings exceed $1,000/month ({formatUsd(monthlySavings)}
                /mo). Committed-use routing can stack an illustrative 20%
                discount on top ({formatExactUsd(portfolio.totalCommitted20MonthlyCost)}
                /mo).
              </p>
            </section>
          ) : monthlySavings < 50 ? (
            <section className="rounded-xl border border-white/[0.08] bg-[#0F172A] p-5 print:break-inside-avoid print:border-slate-300 print:bg-slate-50">
              <h2 className="text-sm font-semibold text-white print:text-slate-900">
                Already Relatively Efficient
              </h2>
              <p className="mt-1 text-xs text-slate-400 print:text-slate-600">
                Estimated savings are under $50/month. We don&apos;t manufacture
                savings — tell me when prices drop for your stack instead.
              </p>
            </section>
          ) : null}

          {/* Cost Comparison Chart (Recharts screen view + Print-safe CSS bars) */}
          <section className="space-y-4 print:break-inside-avoid">
            <h2 className="text-base font-semibold text-white print:text-slate-900">
              Cost Comparison
            </h2>

            <SavingsChart
              currentMonthlyCost={portfolio.totalCurrentMonthlyCost}
              optimizedMonthlyCost={portfolio.totalOptimizedMonthlyCost}
              leverTotals={portfolio.leverTotals}
            />

            <div className="space-y-3 rounded-xl border border-white/[0.07] bg-[#0F172A] p-4 print:border-slate-300 print:bg-slate-50">
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-300 print:text-slate-700">
                    Current Monthly Spend
                  </span>
                  <span className="font-semibold text-white print:text-slate-900">
                    {formatExactUsd(portfolio.totalCurrentMonthlyCost)}
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-white/[0.06] print:bg-slate-200">
                  <div className="h-3 w-full rounded-full bg-slate-400 print:bg-slate-500" />
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-300 print:text-slate-700">
                    Optimized Monthly Spend
                  </span>
                  <span className="font-semibold text-cyan-300 print:text-purple-700">
                    {formatExactUsd(portfolio.totalOptimizedMonthlyCost)}
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-white/[0.06] print:bg-slate-200">
                  <div
                    className="h-3 rounded-full bg-gradient-to-r from-purple-500 to-cyan-400 print:bg-purple-600"
                    style={{ width: `${optimizedBarPct}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Optimization Breakdown */}
          <section className="space-y-3 print:break-inside-avoid">
            <h2 className="text-base font-semibold text-white print:text-slate-900">
              Optimization Breakdown (Non-Overlapping Monthly Savings)
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "Model Downgrade",
                  value: portfolio.leverTotals.downgradeSavings,
                },
                {
                  label: "Prompt Caching",
                  value: portfolio.leverTotals.cachingSavings,
                },
                {
                  label: "Batch Processing",
                  value: portfolio.leverTotals.batchSavings,
                },
                {
                  label: "Intelligent Routing",
                  value: portfolio.leverTotals.routingSavings,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-white/[0.06] bg-[#0F172A] p-3.5 print:border-slate-300 print:bg-slate-50"
                >
                  <p className="text-xs text-slate-400 print:text-slate-600">
                    {item.label}
                  </p>
                  <p className="mt-1 text-lg font-bold text-cyan-300 print:text-slate-900">
                    {formatExactUsd(item.value)}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400 print:text-slate-600">
              Separate 20% committed capacity scenario:{" "}
              <strong className="text-white print:text-slate-900">
                {formatExactUsd(portfolio.totalCommitted20MonthlyCost)}/mo
              </strong>{" "}
              ({formatExactUsd(portfolio.totalCommitted20AnnualSavings)}/yr saved
              vs. baseline).
            </p>
          </section>

          {/* Model Recommendations */}
          <section className="space-y-3 print:break-inside-avoid">
            <h2 className="text-base font-semibold text-white print:text-slate-900">
              Model Recommendations by Workload
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 print:border-slate-300 print:text-slate-600">
                    <th className="py-2.5 pr-3 font-medium">Workload</th>
                    <th className="py-2.5 px-3 font-medium">Current Model</th>
                    <th className="py-2.5 px-3 font-medium">Recommended</th>
                    <th className="py-2.5 pl-3 text-right font-medium">
                      Monthly Savings
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] print:divide-slate-200">
                  {portfolio.workloads.map((w) => {
                    const isCrossProvider =
                      w.currentModel.provider !== w.recommendedModel.provider;
                    return (
                      <tr key={w.workloadId}>
                        <td className="py-3 pr-3 font-medium text-white print:text-slate-900">
                          {w.label}
                        </td>
                        <td className="py-3 px-3 text-slate-300 print:text-slate-700">
                          {w.currentModel.name}
                        </td>
                        <td className="py-3 px-3 text-cyan-300 print:text-purple-700">
                          <span className="inline-flex flex-wrap items-center gap-1.5">
                            <span>{w.recommendedModel.name}</span>
                            {isCrossProvider && (
                              <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-300 print:border-amber-500/40 print:bg-amber-50 print:text-amber-700">
                                Cross-provider
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="py-3 pl-3 text-right font-semibold text-white print:text-slate-900">
                          {formatExactUsd(w.monthlySavings)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Calculation Assumptions */}
          <section className="border-t border-white/[0.08] pt-5 print:break-inside-avoid print:border-slate-300">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300 print:text-slate-700">
              Calculation Assumptions &amp; Limitations
            </h2>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs text-slate-400 print:text-slate-600">
              {portfolio.assumptionsAndLimitations.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </section>
        </article>
      </main>
    </div>
  );
}