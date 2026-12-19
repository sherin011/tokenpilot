# Launch Post — TokenPilot

## Short Blog Post
Most LLM cost calculators sell a fantasy: "Switch models and cut your bill by 80%." In production, cost levers overlap—if you downgrade a model, apply prompt caching, batch async traffic, and route simple queries, naive math double-counts savings.

We built **TokenPilot** for the Meterline take-home assignment to model **4 sequential, non-overlapping levers** across 6 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq/Llama), keeping committed-capacity reporting (20%) separate so teams can defend the numbers in finance reviews.

Highlights:
- Natural-language intake (`/api/intake`) with Zod validation and a deterministic fallback (no client-side API keys).
- Privacy-safe public reports (`/report/[id]`) with dynamic OG images.
- Honest guardrails: Meterline CTA above `$1,000/mo`, restraint below `$50/mo`.

## X / Twitter Thread
1/ Most AI cost estimators double-count savings. We built TokenPilot to model 4 sequential, non-overlapping LLM cost levers across 6 providers—with zero inflated math.

2/ How the engine works:
- Model downgrade
- Prompt caching
- Batch API for async jobs
- Intelligent routing
Committed capacity (20%) is reported separately instead of stacked on top.

3/ Shareable reports at `/report/[id]` strip PII (no emails, company names, or keys) and ship with dynamic OG previews.

4/ Guardrails matter: if your spend is under $50/mo, orchestration rarely pays off. Above $1,000/mo, the math gets real.

5/ Full code, tests (Vitest), CI, and architecture docs are live: https://github.com/sherin011/tokenpilot