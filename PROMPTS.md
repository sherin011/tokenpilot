# Prompts & Extraction Guardrails

- intakeExtractor.ts converts workload descriptions into Zod-validated WorkloadInput rows without inventing traffic volumes.
- Deterministic fallback runs when OPENAI_API_KEY is unset or upstream calls fail.
- Public /report/[id] views exclude emails, company names, and API keys.