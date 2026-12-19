"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Database,
  FileText,
  GitBranch,
  Layers,
  Lock,
  Mail,
  Route,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

const PROVIDERS = [
  "OpenAI",
  "Anthropic",
  "Google Gemini",
  "Mistral",
  "DeepSeek",
  "Llama (Groq)",
];

const FEATURES = [
  {
    icon: Cpu,
    title: "Smart Model Recommendations",
    desc: "Compare 18 models across 6 providers by task type and quality tier so routine extraction or classification jobs do not overpay for frontier models.",
  },
  {
    icon: Database,
    title: "Prompt Caching Optimization",
    desc: "Spot repeated system prompts and shared context, then estimate savings using each provider's actual cached token rates.",
  },
  {
    icon: Layers,
    title: "Batch Processing Savings",
    desc: "Separate async or non-urgent traffic that can wait up to 24 hours—such as nightly jobs—to capture batch pricing discounts cleanly.",
  },
  {
    icon: Route,
    title: "Intelligent Model Routing",
    desc: "Model splitting simple requests to a smaller model while keeping complex requests on your primary model, with transparent split assumptions.",
  },
];

const HOW_IT_WORKS = [
  {
    num: "01",
    title: "Enter your workload.",
    desc: "Describe your traffic in plain English or add multiple workload rows manually with models, tokens, and task types.",
  },
  {
    num: "02",
    title: "Analyze your spending.",
    desc: "Our deterministic cost engine runs pure TypeScript math across model downgrades, caching, batching, routing, and 20% committed capacity.",
  },
  {
    num: "03",
    title: "Discover savings.",
    desc: "Review current vs. optimized monthly cost, annual savings, top 3 model options per line, and honest low-savings feedback.",
  },
  {
    num: "04",
    title: "Share your report.",
    desc: "Save your breakdown via email or share a privacy-safe public report URL with dynamic preview cards.",
  },
];

const BENEFITS = [
  {
    role: "For Developers",
    points: [
      "Deterministic, unit-tested math — no black-box AI guesses inside cost calculations",
      "Plain-English intake turns rough descriptions into editable fields with manual fallback",
      "Clear visibility into quality and latency trade-offs before changing production code",
    ],
  },
  {
    role: "For Startups & Leads",
    points: [
      "Catch runaway token spend early before monthly LLM bills eat into runway",
      "Compare list pricing against 20% committed capacity scenarios on Meterline",
      "Share clean, privacy-safe optimization reports with co-founders or investors",
    ],
  },
];

const FAQS = [
  {
    q: "What is TokenPilot?",
    a: "TokenPilot is a free LLM cost intelligence platform built for Meterline that helps engineering teams audit API spending, evaluate cheaper model alternatives, and quantify caching, batch, and routing savings.",
  },
  {
    q: "Which LLM providers are supported?",
    a: "TokenPilot supports 6 providers across flagship, mid-tier, and small models: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq (hosted Llama).",
  },
  {
    q: "How is API cost calculated?",
    a: "All cost calculations run deterministically in TypeScript using published per-1M input and output token prices, cache read pricing, batch discounts, routing split assumptions, and a flat 20% committed-capacity discount—applied in a fixed order to avoid double-counting.",
  },
  {
    q: "Are model recommendations guaranteed?",
    a: "No. Cost and savings figures are estimates based on your workload inputs, cited public pricing sources, and task quality tiers. Always test on your real prompts and evaluations before switching production models.",
  },
  {
    q: "What is prompt caching?",
    a: "When requests share a repeated prefix—such as a long system prompt or static context—providers supporting prompt caching can serve cached input tokens at a discounted rate.",
  },
  {
    q: "What is batch processing?",
    a: "For non-real-time workloads that can wait up to 24 hours—such as nightly tagging or offline summarization—batch APIs typically offer discounted token rates.",
  },
  {
    q: "Is my data secure?",
    a: "No login is required to run an analysis. If you choose to save a report with your email, public report links strip email and company details while displaying models, volumes, and savings.",
  },
  {
    q: "Is the analysis free?",
    a: "Yes. Running workload analyses and viewing optimization results is free with no account required.",
  },
];

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#060913] text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-100">
      {/* Ambient background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-44 left-1/4 h-[480px] w-[760px] -translate-x-1/2 rounded-full bg-purple-600/20 blur-[130px]" />
        <div className="absolute top-20 right-0 h-[440px] w-[440px] rounded-full bg-cyan-500/15 blur-[120px]" />
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#060913]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5 font-semibold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-cyan-400 text-slate-950 shadow-md shadow-purple-500/25">
              <Zap className="h-4 w-4 fill-current" />
            </span>
            <span className="text-base text-white sm:text-lg">
              Token<span className="text-cyan-400">Pilot</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-slate-300 md:flex">
            <a href="#features" className="transition hover:text-white">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-white">
              How It Works
            </a>
            <Link href="/pricing" className="transition hover:text-white">
              Pricing
            </Link>
            <a href="#faq" className="transition hover:text-white">
              FAQ
            </a>
          </nav>

          <Link
            href="/analyze"
            className="shrink-0 whitespace-nowrap rounded-lg bg-gradient-to-r from-purple-600 to-cyan-500 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-purple-600/20 transition hover:opacity-95 sm:px-4 sm:text-sm"
          >
            Get Started
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-6 sm:pt-20">
        {/* Hero Section */}
        <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-6">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-purple-400/25 bg-purple-500/10 px-3.5 py-1 text-xs font-medium text-purple-200">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              TokenPilot • LLM Cost Intelligence Platform
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
              Stop Overpaying for{" "}
              <span className="bg-gradient-to-r from-purple-400 via-fuchsia-300 to-cyan-400 bg-clip-text text-transparent">
                AI APIs.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Optimize your LLM spending with intelligent model recommendations and real-time cost
              analysis.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/analyze"
                className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-600/25 transition hover:opacity-95 sm:w-auto"
              >
                Start Optimizing
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <a
                href="#features"
                className="inline-flex w-full items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-medium text-slate-200 transition hover:bg-white/[0.08] sm:w-auto"
              >
                Explore Features
              </a>
            </div>
          </div>

          {/* Right Side: LLM Cost Analytics Visual (Illustrative Sample Preview) */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-white/[0.1] bg-[#0B1120]/95 p-4 shadow-2xl shadow-black/70 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                  <BarChart3 className="h-4 w-4 text-cyan-400" />
                  <span>LLM Cost Analytics Visual</span>
                </div>
                <span className="rounded-full border border-purple-400/25 bg-purple-500/10 px-2.5 py-0.5 text-[11px] text-purple-200">
                  Illustrative sample preview
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="rounded-xl border border-white/[0.07] bg-[#0F172A] p-3">
                  <p className="text-[11px] text-slate-400">Current cost</p>
                  <p className="mt-1 text-base font-bold text-white sm:text-lg">$5,000</p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-[#0F172A] p-3">
                  <p className="text-[11px] text-slate-400">Optimized cost</p>
                  <p className="mt-1 text-base font-bold text-cyan-300 sm:text-lg">$3,200</p>
                </div>
                <div className="rounded-xl border border-purple-400/25 bg-purple-500/10 p-3">
                  <p className="text-[11px] text-purple-200">Annual savings</p>
                  <p className="mt-1 text-base font-bold text-white sm:text-lg">$21,600</p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-white/[0.07] bg-[#0F172A]/90 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-300">Sample Lever Breakdown</span>
                  <span className="text-cyan-400">36% sample reduction</span>
                </div>

                <div className="mt-4 space-y-3">
                  {[
                    { label: "Model downgrade", width: "w-4/5", pct: "$820", bar: "bg-cyan-400" },
                    { label: "Prompt caching", width: "w-3/5", pct: "$460", bar: "bg-purple-400" },
                    { label: "Batch processing", width: "w-2/5", pct: "$310", bar: "bg-sky-400" },
                    { label: "Model routing", width: "w-1/3", pct: "$210", bar: "bg-fuchsia-400" },
                  ].map((row) => (
                    <div key={row.label}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="text-slate-300">{row.label}</span>
                        <span className="font-medium text-slate-200">{row.pct}/mo</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-white/[0.06]">
                        <div className={`h-2 rounded-full ${row.width} ${row.bar}`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Trust / Provider Section */}
        <section className="mt-16 rounded-2xl border border-white/[0.08] bg-[#0B1120]/70 px-6 py-6">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-slate-400">
            Supported LLM Providers &amp; Hosted Models
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm font-medium text-slate-200">
            {PROVIDERS.map((provider) => (
              <span
                key={provider}
                className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3.5 py-1.5 text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300"
              >
                {provider}
              </span>
            ))}
          </div>
        </section>

        {/* Features Section — 4 Cards */}
        <section id="features" className="mt-24">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              Features
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-4xl">
              Practical levers to reduce LLM API spend
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border border-white/[0.08] bg-[#0B1120]/85 p-6 transition hover:border-purple-400/40"
              >
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-purple-500/15 text-cyan-300">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works — 4 Steps */}
        <section id="how-it-works" className="mt-24">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-purple-300">
              How It Works
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-4xl">
              Four steps from workload to shareable report
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.num}
                className="rounded-2xl border border-white/[0.08] bg-[#0B1120]/80 p-5"
              >
                <span className="text-xs font-bold tracking-widest text-cyan-400">{item.num}</span>
                <h3 className="mt-3 text-base font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Benefits for Developers and Startups */}
        <section className="mt-24">
          <div className="grid gap-6 md:grid-cols-2">
            {BENEFITS.map((group) => (
              <div
                key={group.role}
                className="rounded-2xl border border-white/[0.08] bg-[#0B1120]/85 p-6 sm:p-7"
              >
                <h3 className="text-xl font-bold text-white">{group.role}</h3>
                <ul className="mt-4 space-y-3">
                  {group.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-sm text-slate-300">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ Accordion */}
        <section id="faq" className="mt-24">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">FAQ</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-4xl">
              Frequently asked questions
            </h2>
          </div>

          <div className="mt-8 divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#0B1120]/85">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="px-5 py-4 sm:px-6">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left text-sm font-medium text-white sm:text-base"
                    aria-expanded={isOpen}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? "rotate-180 text-cyan-400" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm leading-relaxed text-slate-400">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Final CTA */}
        <section className="mt-24 rounded-2xl border border-white/[0.1] bg-gradient-to-br from-purple-600/20 via-[#0B1120] to-cyan-500/15 p-8 text-center sm:p-12">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs text-cyan-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            No login required • Deterministic cost analysis
          </div>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-4xl">
            Understand your AI spending. Reduce your API costs.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
            Enter your workloads manually or describe them in plain English to see where your tokens
            go.
          </p>
          <div className="mt-7 flex justify-center">
            <Link
              href="/analyze"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
            >
              Start Optimizing
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.08] bg-[#060913] py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 text-xs text-slate-400 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-cyan-400" />
            <span className="font-medium text-slate-200">TokenPilot</span>
            <span>• LLM Cost Intelligence for Meterline</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/privacy" className="inline-flex items-center gap-1 hover:text-white">
              <Lock className="h-3.5 w-3.5" />
              Privacy
            </Link>
            <Link href="/terms" className="inline-flex items-center gap-1 hover:text-white">
              <FileText className="h-3.5 w-3.5" />
              Terms
            </Link>
            <a
              href="mailto:hello@meterline.example"
              className="inline-flex items-center gap-1 hover:text-white"
            >
              <Mail className="h-3.5 w-3.5" />
              Contact
            </a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-white"
            >
              <GitBranch className="h-3.5 w-3.5" />
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}