# Documentation Index

## Current sources of truth

| Source | Covers |
|---|---|
| [`../README.md`](../README.md) | Setup, scripts, environment variables, architecture overview |
| [`specs/website-rebuild-2026-12-11.md`](specs/website-rebuild-2026-12-11.md) | Approved website rebuild scope, research and execution plan |
| [`reports/WEBSITE-REBUILD-2026-12-11.md`](reports/WEBSITE-REBUILD-2026-12-11.md) | Integrated implementation, revised visual direction, passing source/build checks and remaining release gates |
| [`reports/SPECWISE-V2-TECH-DEBT.md`](reports/SPECWISE-V2-TECH-DEBT.md) | Maintained source debt and release gates; replaces obsolete Phase 0 instructions |
| Source code | `src/lib/recommend/v3/` (engine), `src/app/api/` (contracts), `prisma/schema.prisma` (data model), `src/proxy.ts` (region cookie) |

Where a document and the code disagree, the code wins and the document should be fixed.

## Historical / superseded

Kept for context only. Do not cite these for current behaviour, file paths or APIs.

| Document | Status |
|---|---|
| [`specs/specwise-v4-rebuild.md`](specs/specwise-v4-rebuild.md), [`specs/v4-delivery-plan.md`](specs/v4-delivery-plan.md) | Superseded by the approved December 11 plan; their old counts, quiz structure and release assumptions are historical. |
| [`PRODUCTION-AUDIT.md`](PRODUCTION-AUDIT.md) | Historical — 2026-08-02 audit of the pre-V3 site; refers to modules that no longer exist. |
| [`REDESIGN-ARCHITECTURE.md`](REDESIGN-ARCHITECTURE.md) | Historical — 2026-08-09 front-end contract that predates the V3 rewrite. |
| [`specwise-2/`](specwise-2/) | Historical — V2 product, questionnaire, recommendation and roadmap planning set. |
| [`reports/SPECWISE-V2-PHASE-*.md`](reports/) | Historical — phase-by-phase V2 build and traceability records. |
| [`archive/HANDOFF-2026-09-23-V1-AUDIT.md`](archive/HANDOFF-2026-09-23-V1-AUDIT.md) | Historical — V1 audit; references deleted `src/lib/scoring.ts` and `src/lib/decomposition.ts`. |

Other files under [`reports/`](reports/) (database, design, architecture-map and audit reports) are point-in-time records. The rebuild delivery record and maintained tech-debt list are the current implementation/release references. The V2 filename is retained for link compatibility; its old Phase 0 instructions no longer apply.
