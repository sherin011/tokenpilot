# Architecture — TokenPilot

TokenPilot is a Next.js 16 (App Router, Turbopack) LLM cost-optimizer SaaS built for the Meterline take-home assignment.

## System Overview
- UI Layer (src/app/**, src/components/**): Landing page (/), analyzer (/analyze), shareable report (/report/[id]), dynamic OG image (/report/[id]/opengraph-image), pricing, privacy, and terms.
- API Layer (src/app/api/**): POST /api/intake, POST /api/analyze, GET /api/reports/[id], POST /api/reports/[id]/share.
- AI Extraction (src/lib/ai/intakeExtractor.ts): Server-only gpt-4o-mini extraction when OPENAI_API_KEY is present, with deterministic heuristic fallback.
- Cost Engine (src/lib/calculations/costEngine.ts): Sequential, non-overlapping levers (downgrade, caching, batching, routing) plus a separate 20% committed-capacity comparison.
- Model Catalog (src/data/models.ts): 6 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq Llama) across flagship, mid, and small tiers.
- Persistence: Browser localStorage and local .data/ for take-home runs; production targets Postgres/Neon/Supabase and transactional email.