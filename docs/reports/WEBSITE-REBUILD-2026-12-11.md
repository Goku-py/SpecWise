# Website rebuild — implementation and verification record

Date: 11 December 2026. Status: implementation integrated; automated source/build checks pass. Rendered release QA remains blocked by a saved local-origin browser permission.

This is the current delivery record for the approved [rebuild plan](../specs/website-rebuild-2026-12-11.md). Source code remains authoritative. This report supersedes earlier V2 audit claims about the current website; historical production observations are not evidence of today's deployed state.

## Scope and subsequent visual direction

The approved scope covers every existing page, an accessible conversational quiz, purposeful motion and correctness fixes. Next.js, React, the canonical V3 profile and server-authoritative ranking remain in place. No framework replacement, production deployment or production database migration is included.

After reviewing the first implementation, the user requested stronger art direction and named [Awwwards](https://www.awwwards.com/websites/) and [Site of Sites](https://www.siteofsites.co/?p=1) as inspiration. The coordinator reviewed those galleries, screenshots and the featured Stripe Press site. The revised direction is a typographic, object-led hardware field guide: off-white and ink with rust/acid accents, an animated laptop study, numbered editorial structure and fewer repetitive cards. This borrows visual principles; it does not copy source code, site assets or branded compositions. The earlier neutral/blue card direction is superseded by this steering.

The revised visual work is still being integrated across the site. This document does not claim that the final appearance, responsiveness, motion or accessibility has been verified in a rendered browser.

## Implemented behavior

### Quiz and recommendations

- A typed question registry and pure branch/answer adapter in `src/lib/quiz-flow.ts` drive one question at a time. Main purpose, local budget, optional secondary uses, relevant gaming/development follow-ups, priorities and OS precede optional exact specifications and an editable review.
- Back/forward URL navigation, explicit Continue, heading focus, uncertainty choices and versioned browser drafts replace the grouped questionnaire. Parent edits prune dependent answers and requirements; region changes require budget reconfirmation.
- Numeric requirements replace the same requirement identity when switching between preference and required. Workload edits preserve unrelated importance choices.
- Canonical validation accepts the six supported uppercase regions and requires both profile and budget currency to match that region. Invalid saved/share/draft/API input is rejected; numeric budgets are never converted or relabeled silently.
- The server remains authoritative. Exhausted eligibility returns no items instead of scoring laptops that violate remaining constraints. Required OS, new-only condition and minimum budget are not automatically relaxed.
- Shared OS-family normalization accepts catalog editions such as Windows 11 Home/Pro and Ubuntu Linux without confusing Windows, macOS, Linux and ChromeOS.
- Results emphasize a leading match, alternatives, practical reasons and trade-offs, with detailed scores/evidence disclosed on demand. Legacy exhausted-result and personalization handling is part of the final integration checklist below.

### Catalog, detail and comparison

- Browse filters and sorting are GET URLs, preserving search/filter state across navigation, pagination and reload. Search deliberately uses substring matching across brand, model, processor and graphics labels; the previous API's typo-tolerant ranking is not used for this page.
- Region-specific offer selection prefers the cheapest current in-stock offer. Missing prices remain null; stale prices carry an explicit state. Comparison selection persists in sessionStorage.
- Public ID/slug/API reads exclude drafts. Archived detail URLs remain accessible as unavailable historical listings; they are excluded from active recommendations and purchase actions.
- Detail and comparison presentation share stock/expiry semantics. Expired offers do not advertise purchasable stock in structured data. Product-image fallback behavior is retained and improved.
- Slugs, legacy redirects, canonical comparison routes, sitemap and other metadata endpoints remain part of the existing routing contract.

### Admin and data boundaries

- Logout deletes the same `/admin` cookie scope used by login.
- The admin catalog has bounded pagination, search, region and publication filters, readable empty/error states and accessible table headers. Missing prices show unavailable, and the selected current/stale offer has an explicit label.
- Grouped create/edit forms retain the existing authenticated mutation layer. Integer count/capacity fields reject fractional, negative and out-of-range values before Prisma; weight, display size and review scores retain legitimate decimal precision. HTML numeric steps match integer versus decimal fields.
- PATCH and form/import validation share numeric rules. Regional offer import rejects a mismatched currency, while an omitted currency uses the selected region's default. Stock and expiry travel through imports and writes without omitted fields resetting existing state.
- Create still publishes immediately. Draft-save/preview, a dedicated price editor and a full admin session redesign remain outside this delivery.

### Bounded price synchronization

- A separate `PriceSyncState` table records attempts and successful writes, independently from historical price snapshots. Failed and unpriced products advance through the queue rather than repeatedly blocking other products.
- Claims use an atomic transaction, oldest-attempt ordering, a cooldown and row locking with `SKIP LOCKED`. Runtime/provider operations are bounded; database queue semantics still require integration verification on a disposable PostgreSQL instance.
- Provider matches are accepted only when retailer, region, currency and a pinned HTTPS product URL agree with an existing offer. Ambiguous/missing identities are rejected and existing prices are retained. The first search result is no longer trusted automatically.
- Stock is preserved in snapshots and writes; absent provider stock does not fabricate availability. Signed affiliate URLs are retained. Verified refreshes expire after 24 hours.
- `LaptopPrice.price` remains an integer in major currency units. Provider decimal prices are rounded to that existing contract; this is an approximate listed price, not cent-precise retail accounting. Snapshot minor units are rounded defensively to an integer.
- Defaults: batch 20 (maximum 100), concurrency 3 (maximum 4), run budget 45 seconds (maximum 45 seconds), provider timeout 3 seconds. The daily scheduler is unchanged. Full daily catalog freshness is not guaranteed; configure suitable authorized scheduling and measure successful throughput before making that claim.

### Site-wide integration

Shared navigation, themes, motion preferences, content layouts, settings, legal pages, admin/system states and branding/metadata have source changes. Settings include the new quiz draft in clear/export behavior and report storage failures. The art-direction revision is integrated across the page families: off-white/ink/rust/acid tokens, open ruled composition, oversized headings, numbered sections and a custom interactive laptop illustration with reduced-motion-aware pointer tilt. Rendered viewport/theme checks remain unverified.

## Database and deployment boundary

The additive migration is [`20261211090000_price_sync_state/migration.sql`](../../prisma/migrations/20261211090000_price_sync_state/migration.sql). It has been authored, and the Prisma client has been generated locally. **The migration has not been applied.** No existing Laptop columns were added, so ordinary all-column laptop reads do not require the new table. The cron returns a clear 503 if the queue table is unavailable or its query cannot run.

No database seeding, provider calls, production deployment or live catalog mutation was performed by the backend agent. API mutation/integration tests require a confirmed disposable QA database. Deployment remains a separate action.

## Verification evidence

| Check | Observed result | Scope/limit |
|---|---|---|
| Original audit baseline | 325 unit tests passed; 9 skipped; TypeScript/lint passed | Before implementation |
| Final whole unit suite | 43 suites, 442 passed, 9 skipped | Includes quiz persistence/branch/region, eligibility, legacy-result suppression, admin numeric/offer validation and catalog regressions |
| Region/share/draft/API/provider/quiz focused run | 5 suites, 57 passed | After region/currency consistency and integer snapshot safeguards |
| Admin/data/image/price focused run | 5 suites, 71 passed | After numeric validation, import currency validation and admin offer changes |
| TypeScript | Passed | Also checked by the final Next production build |
| Whole-repository ESLint | Passed | Final integrated source; scoped checks also passed in each lane |
| Prisma schema validation | Passed | Does not apply migrations or exercise queue SQL |
| Production build | Passed | Compiled all existing route patterns and generated static outputs; local public-origin warning remains until a deployment origin is configured |
| Browser E2E / rendered screenshots | Not executed by backend agent | Saved localhost browser policy still blocked the origin despite chat approval; no alternate browser/request workaround used |
| Database migration/queue/provider verification | Not run | No disposable database/provider execution authorized in this lane |

Authored E2E scenarios cover the new quiz/results flow and URL-backed catalog, catalog history/reload, pagination parameters, compare tray, regional price lists, configurable baseURL cookies and mobile menu focus. Authored tests are not passing-test evidence until executed.

The initial browser test attempt failed before launching because Chromium was absent; Chromium was subsequently installed. After chat approval, the browser tool still reported a saved permission/managed-policy denial for localhost:3001, so no alternate browser or CLI-origin workaround was used. No rendered screenshots, passing E2E result, mobile visual result or measured performance score is claimed. The external inspiration sites were accessible and inspected.

## Remaining release gates and limits

### Follow-up from the supplied CI logs

The first CI run on `c1ddafc` reported four API failures and four E2E failures.
The fixes preserve strict canonical currency/numeric validation while restoring
case-insensitive API region normalization and the stable numeric type-error text.
Region fixtures now supply the correct regional currency and assert rejection of
real mismatches. The quiz E2E helper selects its action by the primary label,
independent of explanatory copy. Catalog selects now have separate explicit labels
so option text does not contaminate their accessible names; pagination tests check
the controls both before and after navigation.

Local follow-up verification: 43 unit suites, **455 passed / 9 skipped**;
TypeScript and whole-repository lint passed. The corrected live API and browser
journeys still require the seeded CI environment; these local checks do not claim
that the supplied integration/E2E failures have already passed on a rerun.

The first follow-up CI run (`48791530363`, commit `88a330b`) passed the API,
unit/lint/type and production-build jobs. Playwright reached 23 passing tests;
two assertions collided with Next.js's separate route-announcement alert. Those
assertions are now scoped to the named quiz region, preserving both accessible
alerts and their behavior. The next CI run verifies this final selector fix.

1. Verify the integrated art direction at 360px, 768px and 1440px, light/dark and reduced motion in an allowed browser. Source integration is complete, not a substitute for rendered QA.
2. Legacy exhausted DTOs are now guarded on results and shared personalization consumers; unit regressions pass. Execute the authored browser journey for this compatibility case when local-origin access is available.
3. Apply and test the price-sync migration only against a confirmed target with authorization. Exercise concurrent queue claims, failed/unpriced rows, importer rollback and cron authentication on a disposable database before production rollout.
4. Obtain effective browser-origin permission, then run the authored E2E journeys. Chat approval alone did not change the saved browser policy encountered during this task.
5. Measure accessibility, contrast, keyboard/screen-reader behavior and performance. No WCAG conformance or field Core Web Vitals claim is established by source review/unit tests.
6. Review manufacturer imagery and retailer identity/provenance. Pinned URL matching is deliberately conservative; it does not prove the original stored URL was manually verified for every configuration.
7. Open architectural/security debt remains in the [maintained debt list](SPECWISE-V2-TECH-DEBT.md): secret-based admin sessions, production CSP, trusted ingress/IP assumptions, public search bounds, deferred schema/spine work and admin draft/price workflows.

## File ownership and review

The coordinator integrates shared contracts and final checks. Specialist agents separately own backend/data, quiz flow and product/results/compare UI, with read-only cross-review and explicit handoffs for shared files. The report records implementation evidence and limitations; it does not authorize a deployment or production write.
