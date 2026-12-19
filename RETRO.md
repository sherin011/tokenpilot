# Retrospective — TokenPilot

- **What Worked**: Isolating costEngine.ts and intakeExtractor.ts behind pure functions + Vitest made refactoring fast and safe.
- **What Broke**: PowerShell Get-Content -Raw and wildcard path handling on [id] wiped eport/[id]/page.tsx briefly; restored cleanly from Git history and switched to UTF-8 no-BOM writes.
- **Next Iteration**: Add server-backed shared report storage (Postgres/Neon), live model pricing sync, and automated Playwright smoke tests.