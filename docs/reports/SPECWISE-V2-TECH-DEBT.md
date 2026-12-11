# Maintained technical debt

Updated: 11 December 2026. The filename is retained for existing links. This is a current source-review list, not the old Phase 0 audit instruction or a production incident report.

Read the [current website rebuild report](WEBSITE-REBUILD-2026-12-11.md) for implementation, verification evidence and release gates. The initial approved scope is in the [December 11 plan](../specs/website-rebuild-2026-12-11.md). Source code wins when documentation disagrees.

## Current release gates

- **P1 — Final integration evidence pending.** Art-directed visual work is still being integrated. The report must receive final whole-repository unit/lint/type/build results; earlier passing runs do not establish the final tree is verified.
- **P1 — Rendered QA blocked/pending.** Browser-origin permission was still denied by the saved policy, despite chat approval. E2E scenarios are authored; responsive, keyboard, theme, reduced-motion and visual checks remain unverified until an allowed browser run.
- **P1 — Price-sync migration and queue integration unverified.** The separate PriceSyncState migration is unapplied. Ordinary laptop reads remain compatible; cron gives 503 until its queue is available. Transaction locking/concurrency and import rollback need a disposable PostgreSQL verification environment.
- **P2 — Operational freshness is limited.** Daily scheduling remains in vercel.json. Bounded batches, provider timeouts and rejected ambiguous identities mean coverage must be measured; do not advertise daily freshness for the whole catalog.

## Verified remaining source debt

| Priority | Problem/evidence | Impact and next step |
|---|---|---|
| P2 | Admin browser auth stores the configured master API key in an HTTP-only cookie; guards compare that value. `src/app/admin/actions.ts`, admin page guards. | A future session design should use opaque revocable sessions, while preserving server-side authorization on every action. Logout cookie scope is fixed. |
| P2 | Production CSP still permits unsafe-inline and unsafe-eval scripts. `next.config.ts`. | Design nonce-compatible production headers and verify framework/runtime compatibility before tightening them. This is hardening debt, not evidence of an observed exploit. |
| P2 | IP throttling trusts the first x-forwarded-for entry. `src/lib/rate-limit.ts`, admin login action. | Verify the actual deployment ingress sanitizes forwarding headers; clients without that header share the unknown bucket. |
| P2 | Admin create defaults to active publication; no draft-save/preview or dedicated price editor. `src/app/admin/actions.ts`, `src/lib/db/catalog.ts`, admin forms. | Existing authenticated Save publishes changes. Add a deliberately designed review workflow as a separate feature; no inferred approval flow was inserted during this rebuild. |
| P2 | Laptop prices remain integer major currency units. `prisma/schema.prisma`, price-sync and import contracts. | Decimal provider prices are rounded. Cent-precise pricing needs a coordinated database/API/display migration, not a local rounding change. |
| P2 | Product identity verification depends on existing pinned offer URLs and the catalog's original provenance. `src/lib/price-sync.ts`. | Ambiguous responses fail closed; manually verify configuration identities and introduce stable retailer/provider product IDs before widening automated imports. |
| P2 | Product image hosting remains limited to the existing allowlist, with representative/fallback imagery. `next.config.ts`, `src/lib/product-image.ts`. | Broaden only alongside permission/provenance, write/read validation, CSP and responsive-image updates. Never substitute guessed product renders. |
| P2 | Legacy Laptop data and the newer product/spec spine coexist; live catalog readers still primarily use Laptop. `prisma/schema.prisma`, `src/lib/catalog-cache.ts`. | Plan a measured migration/retirement path; do not treat older V4 proposals as shipped architecture. |
| P3 | Tiny/empty public search API queries can still return the active catalog without a result cap. `src/app/api/laptops/search/route.ts`. | The new browse page is URL-backed and paginated, but the legacy API still needs a bounded pagination contract if retained publicly. |
| P3 | Pool limits are configured by environment but are not range-validated. `src/lib/prisma.ts`. | Validate deployment values and collect pool/runtime evidence before changing concurrency defaults. |
| P3 | Performance and assistive-technology coverage remain unmeasured for final layouts. | Record representative lab and device checks; field LCP/INP/CLS targets require field data, not a build claim. |

## Closed or changed in the December rebuild

- Admin logout now deletes the correct cookie path.
- Public detail/API reads exclude drafts; archived detail pages have an unavailable policy.
- Exhausted eligibility no longer falls back to violating recommendations.
- JSON-null quiz bodies fail as 400, and canonical region/currency mismatch is rejected.
- Guided drafts, budget reconfirmation, requirement replacement and branch pruning have implementation/regressions.
- Offer stock/expiry and null prices are preserved through API/import/write/snapshot paths. Numeric writes are validated before Prisma; regional import currencies are checked.
- Admin lists are paginated, filtered and use current/stale offer selection.
- Public comparison selection is bounded; results/detail/compare continuity and expandable explanation views have been implemented.
- Older claims that lint fails, GET detail has no rate limit, JSON-LD is unescaped, there is no OG endpoint, or settings does not exist are stale and are not carried forward as current findings.

Historical audit observations about production emptiness, localhost canonicals or deployment wiring must be re-established with authorized current evidence before being treated as live incidents. No historical preservation/defer label grants or withholds permission for present user-authorized work.
