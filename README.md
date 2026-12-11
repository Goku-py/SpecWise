# SpecWise

Match your workload to a laptop you can actually understand. No paid placement.
No spec-sheet archaeology.

The December 2026 rebuild introduces a guided quiz, interactive laptop study,
regional catalog filters and a consistent design across the public and admin pages.
See the [approved plan](docs/specs/website-rebuild-2026-12-11.md) and
[delivery and verification report](docs/reports/WEBSITE-REBUILD-2026-12-11.md).

---

## Design

A hardware field guide with off-white surfaces, ink text, a rust accent,
acid-green highlights, open ruled layouts and a matched dark theme. Product names are
cleaned of SKU codes and paired with a plain-purpose label; detail pages show
configurations as “16GB memory · 512GB storage” instead of raw SKU strings.

- **Typography:** Source Sans 3 for body text, Jost for display headings, Georgia for italic editorial accents, and system monospace for compact labels.
  Both are self-hosted through `next/font` (SIL Open Font License).
- **Logo:** the “verified shortlist” mark — two spec rules and a check.
- **Catalog:** 349 active configurations (221 priced, 128 spec-only). Cards show
  a human name and a purpose label such as “Work laptop” or “Gaming laptop”.
- **Imagery:** licensed illustrative photography, clearly labelled. No retailer
  scraping and no fake product renders.
- **Modes:** light and dark follow the saved or system preference.
- **Motion:** answer feedback, directional question transitions and entrance
  reveals respect both system and device-local reduced-motion preferences.

## Features

| Feature | Description |
|---|---|
| Guided quiz | One question at a time with relevant follow-ups, local budget presets, optional exact specifications, editable review, history and versioned draft recovery. `src/lib/quiz-flow.ts` maps answers into one canonical profile; the browser never scores. |
| Server-authoritative W/C/V engine | `src/lib/recommend/v3/` turns the profile into typed requirements, scores workload fit, constraint fit and pool-relative value, applies confidence, then returns a frozen `RecommendationDTO` from `POST /api/quiz`. Auto-relaxation is bounded to three steps and never relaxes OS, refurbished or minimum-budget constraints. |
| Results explanation | `/results` renders the returned DTO unchanged: why this laptop, what it beats the runner-up on, trade-offs, confidence factors, requirement ledger and contradictions. No client-side re-ranking. |
| Human-readable catalog | 349 active configurations. Model names are stripped of SKU suffixes and paired with a plain-purpose label; raw configurations are shown as “14-inch · 16GB memory · 512GB storage”. |
| Region pricing | Six regions — US, IN, GB, DE, CA, AU. `src/proxy.ts` derives the region from geo headers into a `region` cookie; manual selection always wins. Pages, quiz and APIs read the same cookie. |
| Browse, detail, compare | URL-backed search, brand/OS/budget/spec filters and sorting; persistent session comparison tray; product details with stock/expiry labels; aligned comparison and product search. |
| Honest missing data | 128 imported models have specs but no verified price or product image. They show “Price unavailable” and a labelled illustrative photo rather than fabricated data. |
| Admin | Key-protected `/admin` list, create/edit forms, and import/revalidate API routes. |
| Price sync | Key-protected scheduled endpoint with a persistent fair queue, bounded requests and pinned product URL verification. Requires the additive PriceSyncState migration. Daily scheduling does not guarantee every price is refreshed daily. |
| Accessibility | Reduced-motion support, semantic landmarks, skip link, labelled quiz controls and radiogroups, live result announcements, and a 44px mobile menu target. |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| UI | React 19, Tailwind CSS v4, Lucide icons, Source Sans 3 + Jost |
| 3D | Three.js, React Three Fiber v9, Drei (optional detail-page explorer) |
| Animation | Motion |
| State | Zustand 5 |
| Database | PostgreSQL (via `pg` adapter) |
| ORM | Prisma 7 |
| Validation | Zod 4 |
| Language | TypeScript 5 (strict) |
| Testing | Vitest 4 (unit + API integration), Playwright (e2e) |

---

## Architecture

```
src/
  app/            Routes and route handlers (App Router)
  components/     UI: quiz, results, catalog, compare, product, three, layout
  lib/            Engine, data access, presentation, helpers
  store/          V3 quiz profile store (Zustand)
  proxy.ts        Region cookie from geo headers
prisma/           Schema, migrations, seed
scripts/          Catalog generation, image fetch, DB validation
tests/            API integration and Playwright end-to-end suites
```

**Recommendation engine** — `src/lib/recommend/v3/engine.ts` runs eligibility → W/C/V/K → final score → deterministic ranking → explanation DTO. `scoring.ts` holds the weights and formulas, `requirements.ts` builds typed requirements from the profile, and `interpret.ts` produces the pre-submit review summary. Exhausted eligibility returns a constraint-revision state instead of ranking ineligible laptops. OS-family normalization treats Windows editions consistently. There is no client-side scorer.

**Results presentation** — `src/lib/results-presentation.ts` is a pure, JSX-free mapping from the DTO to display strings. It never re-ranks or rewords engine output.

**Catalog cache** — `src/lib/catalog-cache.ts` caches the active catalog with `unstable_cache` (tag `laptops-catalog`, TTL from `CATALOG_CACHE_TTL_SECONDS`). The active count is intentionally uncached so a seed/import is reflected immediately.

**Catalog import** — `scripts/merge-catalog-csv.py` merges a verified ingest CSV into `data/laptops.json`; rows with no price stay unpriced and rows with no approved image keep the labelled illustrative fallback. `prisma/seed.ts` accepts `price: null` and creates no regional price rows for those models.

**Region** — `src/proxy.ts` writes the `region` cookie from `x-vercel-ip-country` / `cf-ipcountry` / `cloudfront-viewer-country`; `src/lib/region.ts` reads it server-side and `src/lib/region-store.ts` mirrors it on the client.

**Data flow:**

```
Quiz (client, Zustand) → POST /api/quiz → Zod-validate v3 profile → rate limit (60/min/IP)
  → getActiveCatalog(region) → runV3() → RecommendationDTO (top 12)
Results (client) → render DTO → why / trade-offs / confidence / requirement ledger
```

**Design tokens** — `src/app/globals.css` defines colour, typography and motion tokens as CSS custom properties.

---

## Getting Started

```bash
git clone https://github.com/Goku-py/SpecWise
cd specwise
npm install            # postinstall runs prisma generate
cp .env.example .env   # set DATABASE_URL; NEXT_PUBLIC_APP_URL for deployed builds
npx prisma migrate deploy
npx tsx prisma/seed.ts
npm run dev
```

`npm run db:setup` does the generate → migrate → seed sequence in one step. Open [http://localhost:3000](http://localhost:3000).

**Environment variables:**

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `NEXT_PUBLIC_APP_URL` | Deployed builds | Public origin for canonicals, sitemap and JSON-LD. Vercel/CI builds reject a localhost value; local production builds warn and fall back. |
| `ADMIN_API_KEY` | Production | Secures `/admin`, the write APIs and the import/revalidate routes |
| `CRON_SECRET` | Production | Bearer token for `/api/cron/update-prices`. Unset in production → 403; unset in dev → unauthenticated runs allowed. |
| `PRICESAPI_API_KEY` | Optional | Live multi-retailer prices for the price-sync cron |
| `UNSPLASH_ACCESS_KEY` | Optional | Product images in `scripts/fetch-images.ts` |
| `TECHSPECS_API_ID` / `TECHSPECS_API_KEY` | Optional | Full spec fetch in `scripts/fetch-laptops.ts` |

Pool tuning, cache TTL and price-sync batching/concurrency/budget are documented
inline in `.env.example`. Price sync only refreshes existing verified product URLs;
it does not import arbitrary search results. The existing price schema stores
whole major currency units, so provider prices are rounded to that precision.

For an already running local QA server, set `E2E_BASE_URL` and
`E2E_EXTERNAL_SERVER=1` before `npm run test:e2e`. The guided quiz scenarios mock
recommendation responses; catalog/detail/region scenarios require a readable
seeded database. Run mutation-based API suites only against an identified QA database.

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm test` | Run all Vitest tests (unit + API integration) |
| `npm run test:unit` | Vitest unit tests (excludes `tests/api` and `tests/e2e`) |
| `npm run test:api` | Vitest API integration tests (needs a migrated, seeded database and a running server) |
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run prisma:generate` | Generate the Prisma client |
| `npm run prisma:migrate` | Create/apply a development migration |
| `npm run db:generate-laptops` | Generate laptop seed data |
| `npm run db:seed` | Seed the database |
| `npm run db:validate` | Validate catalog data |
| `npm run db:backfill-spine` | Backfill the spec spine |
| `npm run db:backfill-spine:dry` | Backfill dry run |
| `npm run db:fetch-images` | Report candidate product images (manual verification) |
| `python scripts/merge-catalog-csv.py <file.csv>` | Merge a verified catalog CSV into `data/laptops.json` |
| `npm run db:setup` | Generate laptops, migrate and seed |
