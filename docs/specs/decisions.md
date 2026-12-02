# SpecWise v4 — Decisions (Phase 0)

**Date:** 2026-12-01 · **Status:** provisional, approved by "proceed with phase-wise execution".

| # | Decision | Choice | Notes |
|---|---|---|---|
| D1 | Design direction | **Editorial Product** shell + **Instrument mode** for results/detail | Warm paper/ink, large type, one accent, photo-led; mono only for numbers |
| D2 | 3D hero | Keep for now; move to `/laptops/[id]` in Phase 3 | Not a Phase 1 blocker |
| D3 | Image sources | Unsplash-only allowlist for now | **Blocker:** 0/56 active laptops have `imageUrl`; photos need a source/key |
| D4 | Phase order | 1 → 2 → 3 → 4, with Phase 5 discovery in parallel | No implementation of a later phase before the current gate passes |
| D5 | Data migration | Strangler: new tables + dual-write + parity + flip | No destructive migration; reversible |
| D6 | Money | New model stores minor units; UI formats with `Intl` | Legacy `LaptopPrice.price` stays major until Phase 5 |

## Verified constraints

- Production Neon branch: 56 active laptops, 672 prices, 10 migrations recorded.
- `Laptop.imageUrl` is NULL for all 56 active rows → result images will render the designed fallback until assets are supplied.
- The spine (`Product`, `LaptopSpec`, `CpuSpec`, …) exists in `schema.prisma` but has **no migration**; `Product` is absent from the database. Legacy `AdminUser`/`UseCase` tables exist. Phase 5 must add a real migration and reconcile drift.
- `attachResultImages()` exists with tests but has no production caller; `RankedItemDTO` has no `imageUrl`.
- `formatPriceShort()` does not use the existing localized `formatPrice()`.
