# Build Log — TokenPilot

- **Core Engine & Intake**: Implemented non-overlapping sequential cost levers (downgrade, caching, batching, routing), 6-provider model catalog, and Zod-validated intake extraction.
- **CI & Lint Hardening**: Added .github/workflows/ci.yml (Lint, TypeScript, Vitest, Build) and resolved eact-hooks/set-state-in-effect warnings via deferred client hydration.
- **Shareable Report & OG**: Added /report/[id] privacy-safe view, savings threshold callouts, print/PDF export, and dynamic /report/[id]/opengraph-image.
- **Documentation**: Committed core technical docs (Batch 1) followed by GTM, unit economics, landing copy, and metrics (Batch 2).