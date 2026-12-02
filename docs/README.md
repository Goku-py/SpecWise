# Documentation Index

## Current sources of truth

| Source | Covers |
|---|---|
| [`../README.md`](../README.md) | Setup, scripts, environment variables, architecture overview |
| [`reports/SPECWISE-V2-TECH-DEBT.md`](reports/SPECWISE-V2-TECH-DEBT.md) | Verified open technical debt and its risk ranking |
| Source code | `src/lib/recommend/v3/` (engine), `src/app/api/` (contracts), `prisma/schema.prisma` (data model), `src/proxy.ts` (region cookie) |

Where a document and the code disagree, the code wins and the document should be fixed.

## Historical / superseded

Kept for context only. Do not cite these for current behaviour, file paths or APIs.

| Document | Status |
|---|---|
| [`PRODUCTION-AUDIT.md`](PRODUCTION-AUDIT.md) | Historical — 2026-08-02 audit of the pre-V3 site; refers to modules that no longer exist. |
| [`REDESIGN-ARCHITECTURE.md`](REDESIGN-ARCHITECTURE.md) | Historical — 2026-08-09 front-end contract that predates the V3 rewrite. |
| [`specwise-2/`](specwise-2/) | Historical — V2 product, questionnaire, recommendation and roadmap planning set. |
| [`reports/SPECWISE-V2-PHASE-*.md`](reports/) | Historical — phase-by-phase V2 build and traceability records. |
| [`archive/HANDOFF-2026-09-23-V1-AUDIT.md`](archive/HANDOFF-2026-09-23-V1-AUDIT.md) | Historical — V1 audit; references deleted `src/lib/scoring.ts` and `src/lib/decomposition.ts`. |

Other files under [`reports/`](reports/) (database, design, architecture-map and audit reports) are point-in-time records. The V2 tech-debt report is the only one maintained as a live list.
