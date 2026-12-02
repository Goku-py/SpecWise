# SpecWise v4 — delivery plan

> Date: 2026-12-01
> Decisions from the user: v1 = "all of the above"; data = TechSpecs + PricesAPI; images = Unsplash;
> Phase 5 = deferred; release = commit → seeded QA → deploy; QA DB = Neon dev branch.

## 0. What "all of the above" means

The requested v1 spans four different products. Shipping them at once would delay every one of them, so
the plan is a release ladder:

| Release | What it proves | Deployable? |
|---|---|---|
| **R1 — Trustworthy recommender** | Quiz → real laptops, real images, price estimates, honest reasons/trade-offs | Yes, public |
| **R2 — Catalog product** | Browse, search, compare and category pages are complete, not just the quiz | Yes |
| **R3 — Production product** | Accounts, saved builds, price alerts, recurring price sync, analytics | Yes |
| **R4 — Domain upgrade** | Product → Configuration → Offer migration | After R1 data stabilizes |

R1 is the release that makes the site useful. R2 and R3 build on it. R4 is deliberately last.

## 1. Current facts

- The code is green: `tsc` 0, lint 0, **317 unit tests**, production build succeeds with the DB unreachable.
- Production DB: **56 active laptops, 672 prices, 0 image URLs, 0 retailer URLs**. Prices are synthetic FX
  estimates, not live offers.
- `scripts/fetch-laptops.ts` already calls TechSpecs v5 (`/v5/products/search`, `/v5/products/:id`) and
  PricesAPI (`/api/v1/products/search`) and writes `data/laptops.json`.
- `scripts/fetch-images.ts` and `prisma/seed.ts` are **report-only** for images: they print Unsplash
  candidates but deliberately do not attach them.
- Unsplash is already allowlisted in `next.config.ts`, CSP and `src/lib/product-image.ts`.
- `Configuration` / `Offer` tables exist in `schema.prisma` but no migration creates them. Not usable yet.
- Uncommitted work: the V3/V4 rebuild across ~99 files.

## 2. R0 — Unblock and preserve (now, one session)

1. Create/verify the QA database branch: **`dev-qa-2026-12-01`** (`br-frosty-dew-ao49l6fc`), copy of
   production, verified 56/672/10.
2. User copies the branch's **pooled** connection string into `.env`:
   ```
   DATABASE_URL="<branch pooled connection string>"
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   ```
   Never commit `.env`. Do not run a destructive seed against production.
3. Restart `npm run dev`; confirm `/` shows real counts and no `P1001`.
4. Commit the current work on a branch (`v4-rebuild`) with a message describing the rebuild, importer,
   pagination, methodology/SEO and settings work.
5. Run `tests/api` against the QA branch and a first Playwright smoke pass.

**Exit criteria:** no `P1001`; home counts match 56/672; `/laptops` renders 24 cards and pages; quiz reaches
results; work is committed.

## 3. R1 — Trustworthy recommender (estimate: 1–2 weeks)

### 3.1 Data pipeline

- **Inputs:** `TECHSPECS_API_ID` + `TECHSPECS_API_KEY`, `PRICESAPI_API_KEY`,
  `UNSPLASH_ACCESS_KEY` (all user-provided, local `.env` only).
- **Seed list:** grow `data/laptops.json` from 56 to **100–150** models across the six workloads. The
  TechSpecs API is query-driven, so each row needs a deliberate brand/model/variant query; this is a
  curated list, not a scrape-all.
- **Fetch:** run `scripts/fetch-laptops.ts` in batches; cache raw API responses; retry with backoff;
  checkpoint progress so a rate limit does not restart the run.
- **Quality gates:** reject rows missing brand/model/OS/RAM/storage/display; warn on missing CPU
  benchmark, GPU model, weight, battery, price URL, image; never fabricate a spec.
- **Prices:** PricesAPI first for US/IN/GB/DE/CA/AU; keep the estimate label where no real offer URL
  exists; do not show a buy button without a retailer URL. Free tier is 1,000 calls/month, so budget the
  initial run and keep `PRICE_SYNC_BATCH` low.
- **Images:** replace the report-only flow with an explicit attach step:
  - Unsplash search per model, store the chosen URL only after a recorded review decision;
  - add `imageCredit`, `imageCreditUrl`, `imageSource` (additive migration) and render attribution;
  - label generic photos as **representative** so a photo is not mistaken for the exact chassis;
  - keep the monogram fallback when no image passes.
- **Import:** write to the QA branch first with `scripts/import-catalog.ts --require-image --require-price`
  or explicit warnings; compare counts and spot-check 20 rows; only then request approval for production.

### 3.2 Product behavior

- Results show photo, localized price, budget status and a plain “estimate” label when applicable.
- Reason/trade-off copy matches the engine; no claim that images are exact unless they are.
- Fix the search-result count so it never says “N found” when the API capped at 20.
- Keep the quiz 3 steps + advanced panel; no new questions without engine effect.

### 3.3 Exit criteria

- 100+ active rows, at least 90% with an image and a price; no row with a fabricated spec.
- Ranking sanity on a fixture set; hard requirements never violated.
- Result pages legible at 360/768/1280; images have width/height, alt and attribution.
- `/laptops`, `/category`, `/compare`, `/laptops/[id]` show the same price/availability for the same row.
- API tests + Playwright quiz/results/catalog pass against the QA branch.

## 4. R2 — Catalog product (estimate: 1 week)

- Complete browse/search/compare: server pagination is done; add result counts, empty states, and
  compare entry points from category/detail pages.
- Category pages get real editorial copy and internal links, not only a grid.
- Detail pages get breadcrumbs, retailer/estimate clarity, and “compare with similar” consistency.
- SEO: keep page-aware canonicals, noindex search, sitemap only active rows, Product/ItemList/
  BreadcrumbList valid.
- Settings: region, appearance, reduce motion, export/clear stay; add no dead controls.

**Exit:** a user can start from a category or the catalog, compare, and reach the quiz without a dead end.

## 5. R3 — Production product (estimate: 2–4 weeks)

Open decisions before this starts:

- **Revenue:** stay zero-affiliate, or add disclosed affiliate links that never affect ranking.
- **Accounts:** which auth (Neon Auth is the natural fit with the current DB), and what is stored.
- **Alerts:** email only, or accounts + saved builds + price-drop notifications.
- **Ops:** who owns the nightly price sync and catalog corrections.

Work: auth, saved builds, alert subscriptions, price-sync reliability (current cron is batch-limited),
analytics/events with consent, admin audit trail, log sink/alerting.

## 6. R4 — Domain upgrade (estimate: 1–2 weeks)

Only after R1 data is stable: additive migration for `Product` → `Configuration` → `Offer`, backfill the
current 56+ rows, keep `legacyLaptopId` as the bridge, then move pricing to minor units with
`retailerCode`. No destructive change to `Laptop` until the new path is proven.

## 7. Gates

| Gate | Evidence required |
|---|---|
| G0 environment | `.env` set; `/` counts correct; no `P1001` |
| G1 data quality | import report: valid/errors/warnings, 20-row manual spot check, no fabricated fields |
| G2 ranking | unit + engine fixtures + hard-requirement checks |
| G3 visual/a11y | screenshots at 360/768/1280; keyboard pass; axe or manual a11y checklist |
| G4 production import | explicit approval with row counts and diff summary |
| G5 deploy | Vercel env set (`DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, `CRON_SECRET`, admin key); build green; smoke on the deployed URL; cron auth verified |

## 8. Risks

- **API rights and limits:** TechSpecs/PricesAPI terms, free-tier quotas, and image licensing must be
  checked before bulk use. No paid plan without approval.
- **Generic images:** Unsplash photos are representative, not exact models. Labeling is mandatory.
- **Scope:** R3 includes auth and personal data; it is not a weekend addition.
- **Deferred model:** without Phase 5, one row is still one SKU-ish laptop. R1 can ship on that; R4 fixes it.
- **No browser QA yet:** the current green state is type/unit/build only.

## 9. Immediate next actions

1. User copies the branch connection string into `.env`; restart dev; confirm no `P1001`.
2. Commit the current work (approved path) on `v4-rebuild`.
3. Run API tests + Playwright smoke against the QA branch.
4. Start R1 data: provide the three API keys, then build the 100–150 model seed list and run the fetch
   with caching and quality gates.
5. Re-review R1 data before any production import.

## 10. Open decisions

- Revenue/affiliate stance.
- Auth provider and whether R3 accounts are in v1.
- Target catalog size and monthly API budget.
- Whether generic Unsplash images are acceptable long-term or only a placeholder for manufacturer assets.
