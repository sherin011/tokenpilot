# TokenPilot — LLM Cost Optimizer

Next.js 16 (App Router, Turbopack) SaaS built for the **Meterline take-home assignment**. Models sequential, non-overlapping LLM cost levers (model downgrade, prompt caching, batch API, intelligent routing) across 6 providers with zero double-counting.

## Key Features
- **6-Provider Catalog (`src/data/models.ts`)**: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq (Llama).
- **Non-Overlapping Cost Engine (`src/lib/calculations/costEngine.ts`)**: Applies token-level levers sequentially and reports the 20% committed-capacity scenario separately.
- **Natural-Language Intake (`/api/intake`)**: Zod-validated extraction with server-only `gpt-4o-mini` and a deterministic heuristic fallback (zero client-side keys required).
- **Shareable Public Reports (`/report/[id]`)**: Privacy-safe view (omits emails, company names, and API keys), `>$1,000/mo` Meterline CTA, `<$50/mo` honest guardrail, and dynamic OG image (`/report/[id]/opengraph-image`).

## Quick Start
```bash
npm install
<<<<<<< Updated upstream
npm run dev
=======
npm run dev
>>>>>>> Stashed changes
