# SpecWise v4 — Rebuild Plan

**Status:** draft for approval · **Date:** 2026-12-01 · **Code changed:** none in this document.
**Vision:** a buyer answers a few plain-language questions, sees a small set of laptops they can recognise (photo), afford (local price + budget fit), and understand (why this one, what it gives up).

---

## 1. Problem statement

Buyers cannot translate "what I do" into laptop specs. Listicles are affiliate-driven and jargon-heavy. The current site already has the right loop (quiz → server ranking → results), but it under-delivers on the three things that make the loop trustworthy:

1. **Recognition** — results carry no product images; the image helper exists but is never called.
2. **Affordability** — prices render as `1099 USD`, not `$1,099`, and results never say whether a pick fits the budget.
3. **Understanding** — the answer options are text-heavy and the result hierarchy buries price/photo under scores.

## 2. Product principles

- **Workload first, specs second.** Ask what they run; translate it; never make them decode a spec sheet.
- **Small, explainable result set.** Top 3 prominent, up to 12 total, each with why/trade-off.
- **Money is visible and honest.** Local currency, budget fit, price freshness, no paid placement.
- **Visual recognition.** Real product photo or an explicit "image unavailable" — never a wrong stock photo.
- **Honest limits.** Show missing data, confidence, relaxed constraints, and what was not matched.
- **One recommendation path.** The server is authoritative; the client never re-scores.

## 3. Current state (verified 2026-12-01)

| Area | State | Evidence |
|---|---|---|
| Recommendation | V3 engine, server-authoritative W/C/V, deterministic order | `src/lib/recommend/v3/engine.ts`, `scoring.ts` |
| Quiz | 4 quick steps + advanced + review, zustand store | `src/components/quiz/V3Quiz.tsx` (757 lines), `src/store/useV3QuizStore.ts` |
| Results | V3 components, no client re-rank | `src/app/results/results-view-v3.tsx`, `src/components/results/*` |
| **Images** | **Helper exists, zero production callers**; DTO has no `imageUrl`; results always fall back | `attachResultImages` in `results-presentation.ts:128`, tests only |
| **Prices** | `formatPriceShort` prints `1099 USD`; localized `formatPrice` exists but unused here; no budget status | `results-presentation.ts:65`, `utils.ts:8` |
| Categories | V3 components, server-rendered | `src/app/category/[useCase]/page.tsx` |
| Settings | **No `/settings` route**; region + theme only in header | `src/components/layout/*` |
| Logo | Lucide `Monitor` + text; manifest has only `favicon.ico` | `header-client.tsx`, `footer.tsx`, `manifest.ts` |
| Design | Dark + light tokens, mono-heavy, ad-hoc 9–11px text | `src/app/globals.css` |
| Data model | `Laptop` 40+ columns; richer spine (`Product`, `LaptopSpec`, `CpuSpec`, …) has **no read path** | `prisma/schema.prisma`; grep for `prisma.product` in app code = 0 |
| Prices units | `LaptopPrice.price` major; `ProductPrice.priceMinor`; `PriceSnapshot.priceCents` | `schema.prisma` |
| Database | Neon `SpecWise` production branch: 56 laptops, 672 prices, 10/10 migrations | read-only query |
| Gates | tsc 0, lint 0/0, 241 unit, 55 engine, DB-free build green | coordinator runs |

## 4. Target experience (the core loop)

```
Landing → "What will you run?" → Quiz (3 quick + optional refine)
        → Results: photo · name · price + budget fit · score · why/trade-off
        → Detail: gallery, full specs with confidence, price offers
        → Compare (2–3) → outbound retailer
```

Secondary paths: browse catalog, category pages, shareable answer link, saved results, settings.

## 5. Architecture decisions

- **Keep** Next.js App Router, the V3 engine, server-authoritative scoring, region cookie, catalog cache, admin import, JSON-LD, share links, compare.
- **One new seam:** a presentation-enrichment step after `runV3` attaches images (and later price context) without touching scoring.
- **One shared money formatter** (`formatPrice`) and one `budgetStatus` helper; no duplicate formatting.
- **Quiz becomes schema-driven**: a typed question bank renders controls; the 757-line component is split.
- **Settings is a route with a typed store**; region remains a cookie because server pages read it.
- **Data model evolves by strangler**: dual-write `Laptop` → `Product`/`Configuration`, parity tests, then flip reads.
- **Design direction:** Editorial Product shell + Instrument mode for spec-dense views (see §8).

## 6. Workstreams and phases

Effort: **S** ≤ 1 day, **M** 2–4 days, **L** 1–2 weeks (relative, not calendar).

### Phase 0 — Decisions and baseline (S)

Tasks:
- Approve design direction (§8) and logo concept.
- Decide whether the homepage keeps 3D (recommended: move to detail page).
- Confirm image policy: Unsplash-only or expand allowlist with licensed sources.
- Record decisions in `docs/specs/decisions.md`.

Acceptance: direction, image policy, and 3D decision recorded; no code.

### Phase 1 — Core loop: images, prices, budget (M) — **start here**

Tasks:
1. `src/app/api/quiz/route.ts`: after `runV3`, build `images = { [id]: imageUrl }` from `rawCatalog` and return `attachResultImages(dto.items, images)`.
2. `src/lib/recommend/v3/types.ts`: add optional `imageUrl?: string | null` to `RankedItemDTO`.
3. `src/lib/results-presentation.ts`: make `formatPriceShort` use the localized `formatPrice`; add `budgetStatus(price, budget)` returning `within | under | at | over | unknown` plus delta.
4. `ResultsHero.tsx` / `OptionCard.tsx`: photo-first layout; price + budget badge; keep why/trade-off; CTA `View details`.
5. `results-view-v3.tsx`: pass `profile.budget` to the hero/option cards; surface `dto.relaxed` budget widening.
6. Catalog backfill: ensure every active laptop has a valid `imageUrl`; report coverage.
7. Tests: unit for `budgetStatus` and price formatting; extend the existing image-firewall test to assert the API shape; no ranking change.

Acceptance:
- Every result with a valid image renders it; invalid/missing keeps the designed fallback.
- Prices localize in US/IN/GB/DE/CA/AU.
- Each result states under/at/over budget; relaxed budgets are called out.
- `tsc`, `lint`, `test:unit`, engine suites, DB-free build green.

Risks: image coverage/licensing; payload growth (12 URLs, negligible).

### Phase 2 — Quiz rebuild (L)

Tasks:
1. Define `Question` schema: `{ id, step, kind, label, help, options, engineEffect }`; move copy out of JSX.
2. Build controls: `ChoiceCards`, `ChipMulti`, `RangeField`, `KindSegment` (reuse existing styles).
3. Split `V3Quiz` into `QuizShell` + step renderers + `ReviewSummary`; keep the zustand store as the single profile.
4. URL step state (`?step=`) with `history.replaceState`; refresh/back works.
5. Live match count: debounced count endpoint or precomputed matrix; `aria-live`.
6. Resume: persist profile + step + timestamp; "Continue where you left off"; export/import JSON.
7. Progressive disclosure: Quick → preview top 3 → "Refine further".
8. Honest microcopy: "why we ask"; only claim ranking effect where the engine reads the input.
9. A11y: focus new step heading, error summary, keyboard shortcuts, reduced motion.

Acceptance: refresh preserves answers; every control keyboard-operable; count updates without layout shift; share link round-trips; profile shape unchanged.

### Phase 3 — Design system, logo, homepage (L)

Tasks:
1. Tokens: type scale (12/14/16/20/24/32/48), 4px spacing, radii, elevation, motion; remove legacy aliases.
2. Primitives: Button, Input, Select, Checkbox, Radio, Chip, Field, Dialog/Sheet, Tabs, Toast, Skeleton, EmptyState.
3. Logo: monogram + wordmark + favicon set (16/32/180/512), OG card; no generic laptop icon.
4. Styleguide route (`/styleguide`, dev-only) rendering tokens + primitives in both themes.
5. Homepage: decision-first hero (workload chips prefill `/quiz`), real proof, 3-step method, 10 category links, trust/limits, CTA.
6. Move 3D to detail as opt-in; homepage uses a static art-directed visual.
7. Motion: one system (150–250ms), reduced-motion; view transitions where safe.

Acceptance: no raw hex outside tokens; one button; contrast AA; 360/768/1280 visual QA both themes; LCP < 2.5s mid mobile.

### Phase 4 — Settings (M)

Tasks:
1. `/settings` route (noindex) with sections: Region & currency, Appearance (theme/motion/density), Units, Matching defaults, Data & privacy (export/clear), About/build.
2. Typed, versioned settings store; region via cookie + server action; cross-tab sync.
3. Link from header (gear), mobile menu, footer.
4. Export downloads JSON; clear removes quiz/results/binding/settings.

Acceptance: settings survive reload; region change updates prices site-wide; export/clear verified; no PII.

### Phase 5 — Laptop model and detail page (L, start in parallel)

Tasks:
1. Target schema: `Product` → `Model` → `Configuration`; specs with `{ value, unit, source, confidence, updatedAt }`.
2. Normalize: CPU/GPU benchmarks + TGP, display (px, nits, gamut %, ΔE, refresh, touch), battery Wh + measured life, ports, repairability.
3. Prices: one unit convention (minor units), `Offer` with retailer/region/stock/validUntil/capturedAt; price history.
4. Migration: dual-write from `Laptop`, backfill, parity tests, then flip reads; keep legacy fallback.
5. Detail page: "who it's for" → photo gallery → highlights → full spec sheet with confidence → price offers with freshness → compare rivals.
6. Engine: consume structured fields; recalibrate weights with pairwise/NDCG eval.

Acceptance: one unit convention; every scored field has provenance; detail renders from new model; migration reversible; golden ranking parity before recalibration.

### Phase 6 — Trust, methodology, SEO (M)

Tasks: dated methodology page, data-source ledger, "why not" explanations, FAQ/ItemList/Breadcrumb schema, category editorial copy, `llms.txt`, OG per route.

Acceptance: every claim traceable; no fabricated ratings; structured data validates.

### Phase 7 — QA and launch (M)

Tasks: seeded E2E of the full loop, mobile viewport, region switch, no-image fallback, a11y pass, Lighthouse, rollback plan.

Acceptance: release checklist signed; no P0/P1 open.

## 7. Data contracts

```ts
// Results (additive, backward compatible)
type RankedItemDTO = {
  // existing fields…
  imageUrl?: string | null;   // server-enriched, never scored
};

type BudgetStatus =
  | { kind: "within"; delta: number }
  | { kind: "at"; delta: 0 }
  | { kind: "over"; delta: number }
  | { kind: "unknown" };

type UserSettings = {
  schemaVersion: 1;
  region: string;
  theme: "light" | "dark" | "system";
  reduceMotion: boolean;
  density: "comfortable" | "compact";
  units: { weight: "kg" | "lb"; size: "in" | "cm" };
};
```

## 8. Design direction

**Premise:** *Editorial product* — a calm buying guide with measurement credibility, not a terminal.

- Paper/ink base, one accent, large type, asymmetric 12-column grid, generous spacing.
- **Instrument mode** for results/detail: mono only for numbers, dense but aligned spec rows.
- Rules: 16px base; no text < 12px; mono only for data; borders only for tables/inputs; one motion system; no gradient/glow decoration.
- Logo concept: a calibrated bracket / W-C-V triad monogram; works at 16px; monochrome + accent.
- Dark and light are equal citizens; system default; no flash.

## 9. Testing strategy

- **Pure units:** `budgetStatus`, price formatting, `attachResultImages`, quiz reducer, settings schema.
- **Engine:** existing golden/invariant suites; add ranking-parity test for the data migration.
- **API:** quiz response includes `imageUrl` and localized prices; no score drift.
- **E2E (seeded):** landing → quiz → results → detail → compare; mobile; region switch; no-image fallback.
- **Visual:** screenshots at 360/768/1280, both themes, for home/quiz/results/detail/settings.
- **A11y:** axe or manual checklist; keyboard-only pass; contrast computed.

## 10. Metrics

Activation (quiz start → submit), completion rate, time to result, result → detail CTR, compare rate, zero-result rate, region switch, return rate, share-link opens. No fabricated benchmarks.

## 11. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Image coverage/licensing | Backfill report; explicit fallback; expand allowlist only with licensed sources |
| Data sourcing for rich specs | Ship Phases 1–4 first; treat Phase 5 as a data project with provenance |
| SEO regression during route changes | Keep slugs/canonicals; redirects; sitemap diff check |
| Migration data loss | Dual-write, parity tests, reversible migration, backup before flip |
| 3D cost on mobile | Move to detail, lazy, poster fallback |
| Scope creep | Phase gates; no new features inside a phase |

## 12. Out of scope

Accounts, payments, user reviews/ratings scraping, real-time retailer stock, native apps, AI chat, affiliate optimisation.

## 13. Open decisions

1. Design direction A/B/C (recommend A + B mode).
2. Keep or move the 3D hero.
3. Image sources and licensing.
4. Monetisation (affiliate disclosure wording) — affects trust copy, not ranking.
5. Admin auth: API key vs SSO.

## 14. Keep / remove

**Keep:** V3 engine and explanations, region cookie, catalog cache, admin import, share links, compare, honesty states, JSON-LD, 308 slug redirects.
**Remove/defer:** legacy token aliases, mono-everywhere, 3D homepage, unused spine until Phase 5, `Lead`/email leftovers, stale docs.

## 15. Handoff

- **Start:** Phase 1 (images + prices + budget) — smallest slice that delivers the vision.
- **Then:** Phase 2 (quiz) and Phase 3 (design system) can run in parallel with Phase 5 discovery.
- **Approval needed:** design direction, image policy, 3D decision.

---

*This plan is a draft. No publication, issue, or external tracker write has been performed.*
