# Laptop model v4 — schema and migration plan (Phase 5 discovery)

**Status:** discovery only — no code, no SQL executed, no DB writes. · **Date:** 2026-12-01
**Scope:** data model, migration path, engine impact, data sourcing, acceptance. Belongs to Phase 5 of
`docs/specs/specwise-v4-rebuild.md` (§6 Phase 5, §7 data contracts).
**Decision register:** D5 (strangler migration), D6 (minor units in the new model) in
`docs/specs/decisions.md`. Budget: no new provider, no purchase, no production change.

Read order for the implementer: §2 (evidence) → §4.1–4.2 (model decision) → §5.1 (migration) →
§5.5 (parity gates) → §8 (acceptance). §10 lists everything that is genuinely unresolved.

---

## 1. What this document is not

It does not change weights, scoring versions, routes, or the `ScorableLaptop` contract. It does not
propose dropping a live table. Anything destructive is listed in §11 with an explicit approval gate.

---

## 2. Evidence base (verified in this repo)

| Claim | Evidence |
|---|---|
| `Laptop` has 48 columns | `prisma/schema.prisma:20-76` |
| `LaptopPrice.price` is **major** units | `schema.prisma:106-109`, `prisma/scripts/backfill-spine.ts:47-53`, price generation at `prisma/seed.ts:70-80` |
| `ProductPrice.priceMinor` / `PriceSnapshot.priceCents` are **minor** units | `schema.prisma:178`, `schema.prisma:343-362` |
| The spine is declared but never migrated | grep of `prisma/migrations/**/*.sql` for `Product`/`LaptopSpec` = 0 matches; 10 migration dirs on disk |
| No app code reads the spine | grep `prisma.(product|laptopSpec|cpuSpec|gpuSpec|…)` in `src/` = 0 matches; only `prisma/scripts/backfill-spine.ts:540-617` |
| The spine has a backfill script but no reader | `prisma/scripts/backfill-spine.ts` (697 lines, `--dry-run`/`--mock`) |
| `migrate status` and `db:validate` compare **names**, not schema | `scripts/db-validate.mjs:42-46` |
| `Retailer` rows exist but price rows store **display names**, not `code` | `prisma/seed.ts:44-50` (codes `amazon`, `best-buy`, …) vs `src/lib/regions.ts:11-17` (`["Amazon","Best Buy"]`) and `prisma/seed.ts:74` |
| Port requirement tokens | `src/components/quiz/V3Quiz.tsx:54` → `usb-c, usb-a, hdmi, sd-card, ethernet, displayport, headphone`; matched by exact lowercase set membership at `src/lib/recommend/v3/engine.ts:63-67` |
| Engine capability heuristics | `src/lib/recommend/v3/capabilities.ts` (anchors :27-33, caps :35-141, thermals :148-151) |
| Price enters scoring in major units | `src/lib/catalog-cache.ts:145-167`, `src/lib/recommend/v3/engine.ts:226-230` |
| Seed data shape (56 rows) | `data/laptops.json`; stats below |
| Auth does not use `AdminUser` | `src/lib/admin-auth.ts:3-21` (`ADMIN_API_KEY` only); `src/app/admin/actions.ts` cookie password |

### 2.1 Field coverage in the 56 seed rows (`data/laptops.json`, measured locally)

| Field | Non-null | Note |
|---|---|---|
| `cpuBenchmark` | **0/56** | engine scores CPU by cores only |
| `cpuGeneration` | **0/56** | |
| `gpuVRAM` | 22/56 | exactly the 22 `dedicated` rows; all 34 integrated null |
| `displayColorGamut` | 8/56 | free text: `P3`, `100% DCI-P3`, `120% DCI-P3` |
| `displayBrightness` | 56/56 | vendor peak nits: 200–1000 |
| `displayTouch` | **0/56** | never set |
| `isTouchscreen` | 56/56 | includes `true` for MacBook Air — data error, see §9 R6 |
| `batteryCapacity` (Wh) | **1/56** | one value `52.6`, but the column is `Int?` (`schema.prisma:46`) — see §5.3 pre-check P3 |
| `batteryLife` | 56/56 | vendor hours, 4–16 |
| `weight` / `buildMaterial` / `webcamQuality` / `wireless` | 56/56 | |
| `securityFeatures` | 28/56 | only `fingerprint`, `face`, `tpm` |
| `imageUrl` | **0/56** | |
| Panels | `LED, IPS, MiniLED, OLED, TN, AMOLED` | `panelScore()` substring rules map `LED`→0.4, `AMOLED`→1.0 |
| Refresh | `60,120,144,165,240` | anchors clamp above 144 at `capabilities.ts:32` |
| Brands / distinct `brand+model` / rows in multi-row families | 10 / **47** / 16 rows in 7 families | model layer is real but thin |
| Prices | 672 = 56 × 12 | 2 retailers × 6 regions, **FX-derived with a fake ±4% retailer variance** (`prisma/seed.ts:70-80`), `url` null on all |

Consequence: today's ranking is computed from *claimed vendor numbers plus one synthetic price vector*.
Every v4 "measured" field is currently **zero-coverage**. That is the central risk of this phase (§9 R1).

---

## 3. Current drift

### 3.1 Schema vs database

| Object | `schema.prisma` | Database | Reality |
|---|---|---|---|
| `Laptop`, `LaptopPrice`, `SlugRedirect`, `Brand`, `Retailer`, `PriceSnapshot`, `RateLimit` | yes | yes | live source of truth |
| `Product`, `ProductPrice`, `SpinePriceSnapshot`, `SpineSlugRedirect` | yes | **no** | declared, unmigrated, unread |
| `LaptopSpec`, `LaptopPort`, `LaptopWireless`, `LaptopSecurity` | yes | **no** | same |
| `CpuSpec`, `GpuSpec`, `RamSpec`, `PsuSpec`, `MotherboardSpec` | yes | **no** | desktop-component speculation, 0 readers |
| Enums `Category`, `GpuType`, `RamDimmType`, `PsuModularity`, `EfficiencyRating`, `MoboFormFactor`, `WireStandard`, `PortKind`, `SecurityFeature`, `DatasourceKind` | yes | **no** | created by the missing migration |
| `Lead` | yes | **no** | no migration, no reader; a dev DB may have one (`20260922000000_phase3_data_foundation/migration.sql:4` mentions a "Lead unique index") |
| `AdminUser` | **no** | yes | created by `20260707071011_init`; `password` renamed to `passwordHash` by `20260707120000_phase1_security`; **unused by any code** |
| `UseCase` | **no** | yes | created by init; its children `LaptopUseCase`/`UseCaseWeight` were dropped in `20260707140000_remove_dead_usecase_models`; **unused** |
| `Laptop_brand_model_trgm_idx` (GIN, `pg_trgm`) | **no** | yes | hand-created via `CREATE INDEX CONCURRENTLY` (`20260707150000_add_search_indexes`), invisible to the datamodel |

### 3.2 Why `migrate status` can be green while `Product` is absent

1. `prisma migrate status` compares **on-disk migration directory names** with `_prisma_migrations`
   rows. It never introspects the live schema. All 10 directories are recorded, so status reports
   "Database schema is up to date".
2. The 10 migrations contain no `CREATE TABLE "Product"` (verified). The spine was added to
   `schema.prisma` directly, so the declared models and the applied history disagree with no pending
   migration to signal it.
3. `scripts/db-validate.mjs:44-46` repeats the same name-only comparison, so the repo's own gate shares
   the blind spot.
4. The generated client compiles against the datamodel regardless of the database. A missing table is
   only an error at **query time** (`P2021`), and nothing queries the spine, so `tsc`, `lint`, unit
   tests, and the DB-free build all pass.
5. Prisma's drift baseline is a shadow database built **from the migration history**, not from the live
   database. DB-only objects (`AdminUser`, `UseCase`, the trgm index, a stray `Lead`) therefore never
   surface as drift and are never proposed for deletion — which is exactly why they have survived.

### 3.3 Existing drift that must not be "fixed" by accident

- Running `prisma db pull` would inject `AdminUser`/`UseCase` into `schema.prisma` and make dead tables
  permanent. Do not run it.
- Running `prisma migrate dev` against the production URL would diff migration-history→datamodel and
  generate the missing spine DDL into a new migration — which this plan intentionally controls (§5.1).
- The trgm index is not in the datamodel; a future `migrate diff` will show it as "extra" and could
  drop it, silently losing the ILIKE search index. Any drift-diff must be reviewed against this list.

---

## 4. Target domain model

### 4.1 Decision D-M1 — two table levels, not three

`docs/specs/specwise-v4-rebuild.md:138` names `Product → Model → Configuration`. The recommendation here
is **`Brand → Product (model family) → Configuration (purchasable SKU)`**.

Rationale:

- The existing `Product` shape (`schema.prisma:292-330`: `brandId`, `brandLabel`, `name`, `variant`,
  `slug`, `imageUrl`, `reviewScore`, `isPopular`, `status`) **is** a model row, not a product-category
  row. There is no attribute that a third level would own: category is already an enum, brand is
  already a table, image/review/SEO identity is model-level, and spec/offer facts are SKU-level.
- A literal third table adds a join and a redundant invariant ("every Model has exactly one Product")
  that cannot be expressed without a CHECK and buys nothing at 56 rows.
- A three-level hierarchy only pays off when a model has *many* SKUs across generations. Today 47
  models cover 56 rows (16 rows in 7 multi-SKU families), so the second level already earns its keep;
  a third does not.

This is load-bearing for the parent spec, so it is listed as open question **Q1** for the lead to
ratify. Everything in §4.2–§5 assumes the two-level model; the fallback (insert a `Model` table between)
is a rename plus one FK, not a redesign, because specs and offers hang off `Configuration` either way.

### 4.2 Shape

```
Brand ──< Product (model family: name, generation, formFactor, slug, hero image, review)
             │
             ├──< ProductImage        (hero / gallery / press, with licence metadata)
             └──< Configuration      (the rankable, comparable, priceable SKU)
                    ├──1:1 structural spec columns (cpu/gpu/ram/storage/display/battery/chassis)
                    ├──< ConfigurationPort / ConfigurationWireless / ConfigurationSecurity
                    ├──< Measurement     (scored numbers + provenance: benchmarks, thermals, optics, runtime, repairability)
                    ├──< Offer           (current price per region+retailer, minor units)
                    └──< OfferSnapshot   (price history, retention-bounded)
```

Deleted in this model: `LaptopSpec`, `SpinePriceSnapshot`, `SpineSlugRedirect`, `CpuSpec`, `GpuSpec`,
`RamSpec`, `PsuSpec`, `MotherboardSpec` (see §11), and the legacy duplicate columns listed in §4.6.

### 4.3 `Product` — model family

| Field | Type | Notes |
|---|---|---|
| `id` | `String @id` | default cuid |
| `category` | `Category` | keep enum; only `LAPTOP` is used today |
| `brandId` | `String` FK → `Brand` `onDelete: Restrict` | 10 brands exist |
| `brandLabel` | `String` | denormalized display label, drop later |
| `name` | `String` | family name ("MacBook Air", "XPS 13", …) |
| `generation` | `String?` | "M4", "Gen 13", "9350" — replaces the ambiguous `Product.variant` |
| `formFactor` | `FormFactor` | `CLAMSHELL, CONVERTIBLE, DETACHABLE, GAMING, WORKSTATION, CHROMEBOOK` |
| `slug` | `String @unique` | family URL identity |
| `status` | `Status` | `draft/active/archived` (existing enum) |
| `isPopular` | `Boolean` | |
| `heroImageUrl` | `String?` | convenience; `ProductImage` is the gallery of record |
| `reviewScore` / `reviewCount` | `Float?` / `Int?` | keep score; **do not** invent a count (JSON-LD rule) |
| `notes` | `String?` | editorial |
| `dataSource` | `DataSource` | new enum (§4.4) |
| `sourceUpdatedAt` | `DateTime?` | when the source last changed |
| `createdAt` / `updatedAt` | `DateTime` | |

`legacyLaptopId` **moves to `Configuration`** (one legacy row = one configuration, never a model).
`@@index([status, createdAt(sort: Desc)])`, `@@index([brandId, status])`, `@@index([category, status])`.

### 4.4 `Configuration` — the SKU (1:1 with today's `Laptop` row)

Identity and state

| Field | Type | Notes |
|---|---|---|
| `id` | `String @id` | |
| `productId` | `String` FK → `Product` `onDelete: Cascade` | |
| `slug` | `String? @unique` | **default configuration may be null** (routes to the model) — §10 Q2 |
| `variant` | `String?` | legacy `Laptop.variant` verbatim ("13-inch 24GB", "9350 QHD+") |
| `modelYear` | `Int?` | |
| `condition` | `Condition` | `NEW, REFURBISHED, OPEN_BOX` — replaces `isRefurbished` |
| `status` | `Status` | per-SKU retirement without archiving the family |
| `legacyLaptopId` | `String? @unique` | idempotent backfill key |
| `dataSource` | `DataSource` | |
| `sourceUpdatedAt` | `DateTime?` | |
| `createdAt` / `updatedAt` | `DateTime` | |

Structural specs (filterable, hard-requirement inputs)

| Group | Fields |
|---|---|
| OS | `os String` (kept as string; an enum would break the OS hard-requirement comparison at `engine.ts:33`) |
| CPU | `cpuBrand String`, `cpuFamily String`, `cpuGeneration String?`, `cpuCores Int?`, `cpuThreads Int?`, `cpuTdpW Int?`, `cpuMaxW Int?`, `cpuIgpuModel String?` |
| GPU | `gpuType GpuType` (`INTEGRATED/DEDICATED/HYBRID`), `gpuModel String?`, `gpuVramGb Int?`, `gpuVramType String?`, `gpuBusWidthBit Int?`, `gpuTgpMinW Int?`, `gpuTgpMaxW Int?` |
| RAM | `ramGb Int`, `ramType RamDimmType?`, `ramSpeedMhz Int?`, `ramSlots Int?`, `ramMaxGb Int?`, `ramUpgradeable Boolean` |
| Storage | `storageGb Int`, `storageType String`, `storageInterface String?` (`NVME_PCIE4`, `NVME_PCIE5`, `UFS_3_1`, `EMMC`), `storageSlots Int?`, `storageExpandable Boolean` |
| Display | `displaySizeIn Float`, `displayWidthPx Int?`, `displayHeightPx Int?`, `displayRefreshHz Int`, `displayPanelType PanelType?`, `displayTouch Boolean`, `displayHdr String?`, `displayGlossy Boolean?` |
| Battery/chassis | `batteryWh Float?`, `weightKg Float?`, `widthMm Int?`, `heightMm Int?`, `depthMm Int?`, `buildMaterial ChassisMaterial?`, `keyboardBacklit Boolean`, `keyboardTravelMm Float?` |
| Webcam | `webcamResolution WebcamResolution?` (`HD_720, FHD_1080, QHD_1440, FIVE_MP`), `webcamIr Boolean`, `webcamShutter Boolean` |
| Legacy-visible labels | `displayResolutionLabel String?` (vendor string for display only; never parsed for logic) |

`PanelType` enum: `IPS, OLED, MINI_LED, TN, VA, LCD, AMOLED` — replaces `panelScore()`'s
`String.includes()` (`capabilities.ts:94-101`) where `"LED"` currently scores as unknown (0.4).
`ChassisMaterial` enum: `ALUMINUM, MAGNESIUM, CARBON_FIBER, TITANIUM, PLASTIC, GLASS` — replaces
`buildCap()`'s regex (`capabilities.ts:136-141`).

Child tables (normalized ports as the requirement engine needs them)

| Table | Key | Fields |
|---|---|---|
| `ConfigurationPort` | `@@id([configurationId, kind, label])` | `kind PortKind`, `count Int` (CHECK ≥ 1), `label String @default("")` |
| `ConfigurationWireless` | `@@id([configurationId, wire])` | `wire WireStandard` |
| `ConfigurationSecurity` | `@@id([configurationId, feature, label])` | `feature SecurityFeature`, `label String @default("")` |

`PortKind` needs additions before data entry: `USB_C_DP_ALT`, `USB_C_DATA_ONLY`, `OCULINK`,
`NANO_SIM`(no), `ETHERNET_2_5G`, and a split of `SD_CARD` into `SD_FULL`/`MICRO_SD`. `WireStandard` is
missing `WIFI_5` and `WIFI_6E_160`; `SecurityFeature` is missing `SECURE_ENCLAVE`, `FIDO2`,
`PRIVACY_SHUTTER`, `WINDOWS_HELLO`. Enum additions are additive and belong in the same migration (§5.1)
— omitting them now means a second migration later for data that cannot be represented.

Indexes on `Configuration`: `@@index([productId, status])`, `@@index([status, createdAt(sort: Desc)])`.
No facet indexes yet (§4.8).

### 4.5 `Measurement` — scored numbers with provenance

This is the single mechanism that satisfies "provenance `{ source, confidence, updatedAt, sourceUrl }` on
scored values" without adding ~40 `*Source` columns or an unconstrained JSONB bag.

| Field | Type | Notes |
|---|---|---|
| `id` | `String @id` | |
| `configurationId` | `String` FK Cascade | |
| `kind` | `MeasurementKind` (PG enum) | fixed set; each kind fixes its unit (§4.5.2) |
| `value` | `Float` | |
| `source` | `MeasurementSource` | `IN_HOUSE, THIRD_PARTY, RETAILER, VENDOR, DERIVED` |
| `providerKey` | `String @default("")` | `notebookcheck`, `dell-psref`, `ifixit`, … |
| `method` | `String @default("")` | test name/protocol ("Cinebench R23 multi, plugged, performance mode") |
| `confidence` | `Float` | CHECK `>= 0 AND <= 1` |
| `sourceUrl` | `String?` | |
| `measuredAt` | `DateTime?` | the source's own date |
| `capturedAt` | `DateTime @default(now())` | when we ingested it |
| `updatedAt` | `DateTime @updatedAt` | |
| `notes` | `String?` | |

`@@unique([configurationId, kind, source, providerKey])` — one current value per provider per metric.
`@@index([kind, value])` — supports the percentile queries used to recalibrate anchor tables (§6.4).
Re-tests by the same provider overwrite; that is an accepted limitation (§9 R7).

#### 4.5.1 Why not typed columns or JSONB provenance

- **Typed columns + `*Source`/`*Confidence` per field** ≈ 60 extra columns on `Configuration`, and a
  rename of a spec column silently orphans its provenance.
- **`provenance Json`** on `Configuration` is fewer columns but unqueryable ("which laptops have
  measured display data?"), has no referential discipline, and drifts from the column set.
- **Fully EAV** (every spec as a row) would remove typed filters that the hard requirements depend on
  (`engine.ts:36-62` filters RAM, storage, refresh, size, battery, weight in memory from typed fields).

The chosen split is: **structural facts = typed columns with row-level `dataSource`** (they come from a
single vendor-sheet class and are used for filtering); **variance-prone measured numbers = `Measurement`
rows** (they come from multiple sources with different methods). That is the smallest design where
claimed-vs-measured is representable and every scored measurement has provenance.

#### 4.5.2 Kind → unit → consumer

| Kind | Unit | Scored by |
|---|---|---|
| `CPU_BENCH_SINGLE` / `CPU_BENCH_MULTI` | score | `cpuCap` replacement |
| `GPU_BENCH` | score | `gpuCap` replacement |
| `CPU_SUSTAINED_W` / `GPU_SUSTAINED_W` | W | thermals modifier |
| `CPU_SUSTAINED_PERF_PCT` / `GPU_SUSTAINED_PERF_PCT` | % | thermals modifier (`±0.03`, `capabilities.ts:4`) |
| `SURFACE_TEMP_C` / `FAN_NOISE_DBA` | °C / dB(A) | explanation + K factors, not a dim |
| `DISPLAY_NITS` | nits | `displayCap` brightness |
| `DISPLAY_CONTRAST` | ratio | optional display sub-signal |
| `DISPLAY_GAMUT_SRGB_PCT` / `DISPLAY_GAMUT_P3_PCT` | % | `gamutScore` replacement |
| `DISPLAY_DELTA_E_AVG` | ΔE | colour-accuracy sub-signal |
| `DISPLAY_PWM_HZ` | Hz | eye-comfort sub-signal / warning |
| `BATTERY_RUNTIME_MIN` | minutes | `batteryCap` replacement (script must be recorded in `method`) |
| `BATTERY_CHARGE_0_80_MIN` | minutes | detail page, not scored |
| `REPAIRABILITY_SCORE` | 0–10 | `build` sub-signal or upgrade story (§6.1) |
| `STORAGE_SEQ_READ_MBPS` / `STORAGE_SEQ_WRITE_MBPS` | MB/s | optional `storage` sub-signal |

Canonical method per kind (documented, enforced in the mapper, not in SQL):
`CPU_BENCH_*=Cinebench R23`, `GPU_BENCH=3DMark Time Spy Graphics`. A row whose `method` is not the
canonical test is stored (never mislabeled) but ignored by scoring until a documented calibration
exists. This prevents mixing Geekbench with Cinebench in one anchor table.

Engine selection rule: highest `source` precedence (`IN_HOUSE > THIRD_PARTY > RETAILER > VENDOR >
DERIVED`), then highest `confidence`, then newest `measuredAt`, then `providerKey` ascending for
determinism. `VENDOR` brightness and `THIRD_PARTY` brightness coexist; the engine prefers the
measurement and the UI can show both.

### 4.6 `Offer` — prices in minor units

Replaces `ProductPrice` and the legacy `LaptopPrice`.

| Field | Type | Notes |
|---|---|---|
| `configurationId` | `String` | PK part |
| `region` | `String` | PK part; 6 regions today |
| `retailerCode` | `String` | PK part; FK → `Retailer.code` `onDelete: Restrict` |
| `currency` | `String` | ISO-4217; CHECK region↔currency (§4.7) |
| `priceMinor` | `Int` | CHECK `>= 0` and `<= 100_000_000_00` (matches `PriceMinorSchema`, `src/lib/validation/product.ts:139-142`) |
| `url` / `affiliateUrl` | `String?` | |
| `inStock` | `Boolean` | default true |
| `validUntil` | `DateTime?` | retailer-provided expiry |
| `observedAt` | `DateTime` | when **we** saw this price (monotonic guard) |
| `sourceUpdatedAt` | `DateTime?` | feed-provided timestamp |
| `updatedAt` | `DateTime @updatedAt` | |

`@@id([configurationId, region, retailerCode])`, `@@index([region, currency, priceMinor])`,
`@@index([configurationId, inStock, validUntil])`, `@@index([retailerCode])`.

`condition` stays on `Configuration` (a refurbished unit is a distinct configuration, and
`engine.ts:74` reads `isRefurbished` from the row, not the offer).

`OfferSnapshot` (history): `id`, `configurationId`, `retailerCode`, `region`, `currency`,
`priceMinor`, `inStock`, `capturedAt`; `@@unique([configurationId, retailerCode, region, capturedAt])`,
`@@index([configurationId, capturedAt])`, `@@index([capturedAt])` (the retention delete needs it).

### 4.7 Constraints (DB-level invariants)

Add as real constraints, not UI validation (role rule 3):

1. `Product.slug` unique; `Configuration.slug` unique; `Configuration.legacyLaptopId` unique.
2. FKs: `Product.brandId` Restrict, `Configuration.productId` Cascade, `Measurement.configurationId`
   Cascade, `Offer.configurationId` Cascade, `Offer.retailerCode` → `Retailer.code` Restrict.
3. `ConfigurationPort.count >= 1`; `Measurement.confidence BETWEEN 0 AND 1`;
   `Offer.priceMinor >= 0`; `batteryWh >= 0`; `weightKg >= 0`; `displayRefreshHz >= 1`;
   `ramGb >= 1`; `storageGb >= 1`; `displaySizeIn > 0`.
4. Region↔currency CHECK mirroring `20260922000000_phase3_data_foundation/migration.sql:31-38`
   on `Offer` and `OfferSnapshot`.
5. Not expressible in SQL (must be tests): "every scored measurement used by the engine has
   provenance" and "exactly one `Configuration` per `legacyLaptopId` after backfill". State them as
   parity-test assertions, not pretend constraints.

### 4.8 Indexes: choose from the queries that exist

At 56 configurations every index is unmeasurable; write cost is zero and read benefit is zero. Ship only:

| Index | Why it exists |
|---|---|
| `Product(slug)` unique | every detail route |
| `Configuration(slug)` unique, `Configuration(legacyLaptopId)` unique | routing + idempotent backfill |
| `Configuration(productId, status)` | model page → its configs |
| `Configuration(status, createdAt desc)` | catalog list (`catalog-cache.ts:10-31` pattern) |
| `Offer` PK + `Offer(region, currency, priceMinor)` | region price read + range sort |
| `Offer(configurationId, inStock, validUntil)` | `pickBestOffer` equivalent |
| `Measurement(kind, value)` | anchor/percentile calibration queries |
| `OfferSnapshot(configurationId, capturedAt)` + `(capturedAt)` | history + retention delete |

**Deferred, with the trigger:** facet indexes (RAM, storage, refresh, weight, GPU, battery) are
deferred until a config count where `EXPLAIN (ANALYZE, BUFFERS)` shows a Seq Scan dominating the quiz
latency budget (evidence threshold: >10k configurations or p95 quiz > 300 ms). Every index added before
that is a write-tax on the price cron and a migration to maintain.

### 4.9 Lifecycle and deletion semantics

- `Product.status=archived` hides the family; `Configuration.status=archived` retires one SKU.
- Offers of an archived configuration are retained (history) and excluded from reads by the
  configuration status filter, never deleted implicitly.
- `Measurement` dies with its configuration (Cascade).
- Deletion is an explicit admin action; `deleteLaptop` is dead code today (`src/lib/db/catalog.ts:429`).

### 4.10 Provenance and PII classification

`Product`/`Configuration`/`Measurement`/`Offer` contain commercial data only — no PII. `Lead` (if a
dev DB has one) contains email + quiz answers and is the only PII table in the schema; see §11.3.

---

## 5. Migration plan

### 5.1 Sequence

| ID | Migration dir (proposed) | Content | Touches live tables? |
|---|---|---|---|
| M11 | `20261202000000_v4_laptop_model` | New enums (`FormFactor`, `Condition`, `PanelType`, `ChassisMaterial`, `WebcamResolution`, `MeasurementKind`, `MeasurementSource`, `DataSource`, `ImageKind`, `ImageSource`), additive values for `PortKind`/`WireStandard`/`SecurityFeature`; `CREATE TABLE` for `Product`, `Configuration`, `ConfigurationPort`, `ConfigurationWireless`, `ConfigurationSecurity`, `Measurement`, `Offer`, `OfferSnapshot`, `ProductImage`; indexes; FKs; CHECKs | **No** |
| — | backfill script | `prisma/scripts/backfill-v4.ts`, reusing `prisma/scripts/backfill-spine.ts` pure transforms | writes new tables only |
| — | dual-write | `src/lib/db/catalog.ts` behind `SPINE_WRITE=1` | writes both |
| — | reads flip | one surface per PR behind a flag | reads switch |
| M13 | later phase, destructive | contract: drop legacy columns/tables | **yes — separate approval** |

M11 is **additive-only by construction**: no `ALTER TABLE "Laptop"`, no `ALTER TYPE`, no DML. That is
what makes rollback a pure `DROP` (§5.6) and lock impact nil (§5.2).

Use `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS` guards as the repo already does
(`20260707073500_…/migration.sql:1-45`, `20260707120000_phase1_security`), because some developer
databases may already have `Product` from a past `db push`. Do **not** use `CREATE INDEX CONCURRENTLY`
inside this migration: it cannot run in a transaction, and the tables are new and empty
(`20260707150000_add_search_indexes` got away with it only because it was applied out-of-band; do not
repeat that pattern).

### 5.2 Lock impact

- `CREATE TABLE` takes no lock on any existing table. FK creation briefly takes `SHARE ROW EXCLUSIVE`
  on the referenced table (`Brand`, `Retailer`) and on the new table; both referenced tables have 10 and
  6 rows. Effect: sub-millisecond, no blocking of the catalog read.
- No column is added to `Laptop`, so no `ACCESS EXCLUSIVE` on the 56-row hot table. This is deliberate:
  the model split does not need to touch the source of truth.
- Backfill happens in a data transaction (§5.3), not in the migration.

### 5.3 Backfill

Reuse, do not rewrite: `src/lib/validation/product.ts` (Zod mirrors) and the exported transforms in
`prisma/scripts/backfill-spine.ts` — `parseDisplayResolution` (:25), `mergeDisplayTouch` (:40),
`majorToPriceMinor` (:47), `mapGpuType` (:55), `mapRamType` (:71), `mapPort` (:91), `mapSecurity` (:126),
`mapWireless` (:140), `dedupePorts` (:153), `dedupeSecurity` (:166).

Mapping table (legacy → target), including the value-level decisions:

| Legacy | Target | Transform |
|---|---|---|
| `Laptop.id` | `Configuration.legacyLaptopId` | verbatim, unique |
| `Laptop.slug` | `Configuration.slug` | verbatim (preserves 56 live URLs) |
| `Laptop.brand` + `Laptop.model` | `Product.name` / `Product.slug` | new family slug; collision check against config slugs (Q2) |
| `Laptop.variant` | `Configuration.variant` | verbatim |
| `Laptop.isRefurbished` | `Configuration.condition` | `true → REFURBISHED`, else `NEW` |
| `Laptop.gpuType` (`"dedicated"`) | `Configuration.gpuType` (`DEDICATED`) | uppercase; adapter must lowercase again for `ScorableLaptop` (§6.3) |
| `Laptop.displayResolution` (`"2560x1664"`) | `displayWidthPx/HeightPx` | `parseDisplayResolution`, null on parse failure (never invent) |
| `Laptop.displayTouch`/`isTouchscreen` | `displayTouch` | OR-merge; both false for all 56 today |
| `Laptop.displayBrightness` | `Measurement(DISPLAY_NITS, source=VENDOR)` | one row per config, `method="vendor spec"` |
| `Laptop.displayColorGamut` | `Measurement(DISPLAY_GAMUT_P3_PCT / _SRGB_PCT)` | only the 8 parseable rows; text `P3` ⇒ P3 family, percentage unknown ⇒ `confidence 0.4` |
| `Laptop.batteryLife` | `Measurement(BATTERY_RUNTIME_MIN, source=VENDOR)` | `hours × 60`, `method="vendor claim"`, `confidence 0.3` (a claim is not a test) |
| `Laptop.batteryCapacity` (Int) | `Configuration.batteryWh` (Float) | value as-is; **verify DB value first** (pre-check P3) |
| `Laptop.ports[]` | `ConfigurationPort` rows | `mapPort` + `dedupePorts`; 7 distinct tokens today |
| `Laptop.wireless` | `ConfigurationWireless` rows | `mapWireless`; `"WiFi 6"` matches the regex today |
| `Laptop.securityFeatures[]` | `ConfigurationSecurity` rows | `mapSecurity`; `face` → `IR_CAM`? **no** — keep `OTHER` + label `face` (§9 R8) |
| `LaptopPrice.price` (major) | `Offer.priceMinor` | `majorToPriceMinor` (×100, rounded) |
| `LaptopPrice.retailer` (`"Amazon"`) | `Offer.retailerCode` (`"amazon"`) | explicit name→code map for the 6 known retailers; unknown ⇒ skip + report |
| `LaptopPrice.inStock`/`validUntil` | `Offer` | verbatim; `observedAt = priceLastUpdated` |
| `LaptopPrice` rows | `OfferSnapshot` | first snapshot with `capturedAt = priceLastUpdated`, so history starts honestly |
| `Laptop.imageUrl` (all null) | `ProductImage` / `Product.heroImageUrl` | no rows; do not invent |

Pre-checks the implementer must run before writing (read-only SQL, on a **branch**, never prod):

- **P1** `SELECT to_regclass('"Product"')` → must be `NULL` (else the migration guard is doing work).
- **P2** `SELECT count(*), count(*) FILTER (WHERE status='active') FROM "Laptop"` → must be 56/56.
- **P3** `SELECT count(*) FROM "Laptop" WHERE "batteryCapacity" IS NOT NULL` and
  `SELECT "batteryCapacity" FROM "Laptop" WHERE "batteryCapacity" IS NOT NULL` → the schema is `Int?`
  but `data/laptops.json` holds `52.6`; confirm what actually landed before assuming a value exists.
- **P4** `SELECT DISTINCT retailer FROM "LaptopPrice"` → must be a subset of the 6 display names.
- **P5** `SELECT count(*) FROM "Laptop" l WHERE NOT EXISTS (SELECT 1 FROM "LaptopPrice" p WHERE p."laptopId"=l.id)` → must be 0.

### 5.4 Dual-write

- One write layer already exists (`src/lib/db/catalog.ts`). Add spine writes there only.
- Wrap legacy + spine writes in a single `prisma.$transaction` so a partial state is never observable.
- Feature flag `SPINE_WRITE=1`; default off. Enabling it in an environment without M11 must be a
  startup error, not a runtime `P2021`.
- Admin creates/updates and the price cron are the only write paths (`catalog.ts:305-495`,
  `src/app/api/cron/update-prices/route.ts`). Both must be covered.
- Reversibility: with the flag off, the spine stops receiving writes; parity is then "new side is stale
  but legacy is correct", which is the safe direction.

### 5.5 Parity gates (all must pass before any read flips)

| Gate | Method | Pass criterion |
|---|---|---|
| **Counts** | `scripts/spine-parity.mjs` (read-only, mirrors `db-validate.mjs` style) | `Product`=47±0, `Configuration`=56, `Offer`=672, `Measurement` counts reported; 0 orphans both directions; 0 `Configuration` without `legacyLaptopId` |
| **Value parity** | same script, per field | for every mapped structural field, `new == transform(legacy)` for 56/56; documented exceptions listed explicitly (gamut text parsing, battery) |
| **Price parity** | same script | every `Offer.priceMinor == LaptopPrice.price*100`; per-region counts 112 each; retailer codes map 1:1; currency sets equal |
| **Ranking parity** | `tests/v3/v4-parity.test.ts`, **DB-free** | build `ScorableLaptop[]` twice (legacy mapper vs new mapper over the same fixture) and compare `runV3` output: identical `items[].laptopId` order for ≥6 profiles (gaming/dev/study-office × US/IN), `|ΔW|,|ΔC|,|ΔV| ≤ 1e-9`, identical `relaxationLedger` |
| **Provenance coverage** | parity script | 100% of `Measurement`-driven capability inputs have a row or an explicit absence report; `source=VENDOR` rows never presented as measured |
| **Idempotency** | run backfill twice | second run: 0 creates, 0 value changes |
| **Dual-write** | admin write → parity script | 0 mismatches after create, update, status toggle, price upsert |

Order of read flips (each behind a flag, each re-running the ranking gate): `/api/quiz` → detail page →
catalog/`/laptops` → compare → admin.

### 5.6 Rollback

- **Before any read flip:** set flags off. The new tables are inert; nothing to undo. Optional cleanup
  is `DROP TABLE` in reverse FK order (`OfferSnapshot`, `Offer`, `Measurement`,
  `ConfigurationSecurity/Port/Wireless`, `ProductImage`, `Configuration`, `Product`) plus `DROP TYPE` for
  the new enums. No legacy data was written. This is the recommended rollback.
- **After a read flip:** flip reads back to legacy (flags), then run the same `spine-parity` script to
  find writes that only exist on the new side and replay them into legacy with a one-way
  `scripts/spine-to-legacy-replay.ts`. Without that replay, admin edits made during the flipped window
  are lost on rollback — that is the real rollback cost and it must be stated in the runbook.
- **Never** roll back by deleting new tables while dual-write is on.

### 5.7 Legacy `AdminUser` / `UseCase` drift — non-destructive handling

1. Do not add them to `schema.prisma`. Do not run `db pull`. Both would legitimize dead tables and make
   a fresh `db:setup` recreate them.
2. Do not touch them in M11 or any migration. They are invisible to Prisma's shadow-DB diff (§3.2), so
   they cannot be dropped accidentally — the risk is that they are forgotten.
3. Make the drift **explicit and monitored**: extend `scripts/db-validate.mjs` to assert
   `Product`/`Configuration`/`Offer` exist (`to_regclass`) and to assert the set of *expected extras*
   (`_prisma_migrations`, `AdminUser`, `UseCase`, and the two hand-made indexes). A new unexpected table
   then fails the gate instead of accumulating silently.
4. Disposal is separate, destructive and approval-gated (§11.2). Until then, the mitigation is
   privilege-based: `REVOKE ALL ON "AdminUser" FROM <app_role>` (proposal only; needs the DB owner to
   confirm the app role is not the table owner).
5. `Lead`: remove the model from `schema.prisma` (zero DB effect — no table was created by history). If
   a dev database has one, drop it there only, and treat any rows as PII.

### 5.8 Migration test matrix

| Environment | Test | Expected |
|---|---|---|
| Shadow DB (Prisma builds from the 10 migrations) | `prisma migrate dev` finds no un-migrated datamodel after M11 | no diff |
| Fresh DB | `npm run db:setup` (migrations + seed) then extend seed with spine write | all tables present, seed idempotent on second run |
| Branch of prod (schema+data) | `prisma migrate deploy`, pre-checks P1–P5, then backfill | 47/56/672, 0 orphans |
| Branch of prod | run backfill twice | 0 changes on 2nd run |
| Branch of prod | ranking parity test against a pre-migration snapshot of `/api/quiz` | identical order/scores |
| Branch of prod | restore drill: create a second branch from the pre-flip point, run `db:validate` + parity | pass; record RPO/RTO |
| Any | rollback: drop new objects, run `db:validate` | legacy checks still pass |

### 5.9 Retention, backup, restore

- `OfferSnapshot` growth: today's cron does 5 laptops/run/day; at full coverage 56 × 12 = 672 rows/day
  ≈ 245k/year. Policy: keep **90 days raw**, then a monthly min/avg/max rollup is a later decision;
  for Phase 5 ship one idempotent delete job:
  `DELETE FROM "OfferSnapshot" WHERE "capturedAt" < now() - interval '90 days'` (chunked, with
  `@@index([capturedAt])`). Consequence: hosted price history is 90 days until a rollup exists — say so
  in the UI rather than implying longer history.
- `Measurement`: current-best only, no TTL, overwritten on re-test (§9 R7).
- `Offer`: retained for archived configurations; no TTL.
- `RateLimit`: the 24h cleanup in `schema.prisma:128-130` is still unimplemented; it is out of scope
  here but should ride along as a cron.
- Backup: Neon branching is the mechanism. Before M11 create a branch
  `pre-v4-laptop-model-YYYYMMDD`; apply the migration to that branch first. Restore = promote/restore
  the branch or point `DATABASE_URL` at it; verify with `db:validate` + parity. RPO = last branch/PITR
  point; RTO = minutes. **Unknown:** the account's PITR window (plan-dependent) — Q7.
- `AdminUser` may contain credential material; any backup carrying it inherits that exposure and is part
  of the §11.2 decision, not a schema decision.

---

## 6. Engine impact

### 6.1 Heuristic → measured field

| Current heuristic | Where | Becomes |
|---|---|---|
| `cpuCap(cores)` anchors 4→16 cores | `capabilities.ts:35-38,27` | `CPU_BENCH_MULTI` (canonical CB23) with `cpuCores` as fallback; anchors re-derived by percentile |
| `gpuCap(type, vram)` | `capabilities.ts:40-48` | `GPU_BENCH` (Time Spy Graphics) + `gpuTgpMaxW`; `gpuType` remains a hard filter |
| `vramCap` VRAM anchors | `capabilities.ts:50-57` | unchanged input (structural `gpuVramGb`), now a typed column |
| `ramCap` GB only | `capabilities.ts:59-63` | GB stays; `ramSpeedMhz`/channels available but **not** proposed as a new signal |
| `storageCap` GB only | `capabilities.ts:65-69` | GB stays; optional `STORAGE_SEQ_*` sub-signal |
| `batteryCap(hours)` claimed | `capabilities.ts:71-74` (confidence 0.6) | `BATTERY_RUNTIME_MIN` (measured, script in `method`); vendor claim as 0.3-confidence fallback |
| `portabilityCap(weight)` | `capabilities.ts:76-92` | unchanged (weight is already structural); charger weight optional later |
| `panelScore` string `.includes` | `capabilities.ts:94-101` | `PanelType` enum (no substring guessing; `LED` stops meaning "unknown") |
| `gamutScore` string | `capabilities.ts:103-109` | `DISPLAY_GAMUT_P3_PCT` / `_SRGB_PCT` numeric |
| `displayCap` refresh/panel/nits/gamut/touch | `capabilities.ts:115-134` | nits from `DISPLAY_NITS` (measured preferred); add `DISPLAY_DELTA_E_AVG` for the colour-accuracy preference; `DISPLAY_PWM_HZ` as a warning, not a score |
| `buildCap` material regex | `capabilities.ts:136-141` | `ChassisMaterial` enum + `REPAIRABILITY_SCORE` sub-signal |
| `thermalsModifier` always `{adjust:0, unknown:true}` | `capabilities.ts:148-151` | `CPU_SUSTAINED_PERF_PCT` → `+0.03 / 0 / −0.03` exactly as the locked comment permits (`capabilities.ts:4`) |
| Ports hard requirement = exact lowercase set membership | `engine.ts:63-67` | `ConfigurationPort` kinds + a `PORT_REQUIREMENT_MAP` from the 7 quiz tokens (`V3Quiz.tsx:54`). Today the `displayport` token never matches (the seed data says `thunderbolt`), and the other six match only because the seed strings happen to be normalized |
| Price stale = `inStock`/`validUntil` only | `catalog-cache.ts:126-141`, `engine.ts:159` | unchanged semantics; add age-of-`observedAt` only through an eval-gated change |

### 6.2 Hard requirements

`engine.ts:24-78` fails closed on null (`weight`, `batteryLife`, `cpuCores`, `gpuVRAM`). Moving to
measurements must keep a fallback chain **legacy claim → measurement** so that a config with vendor
battery data does not suddenly fail `battery ≥ 10h` because no review measured it. Any change to the
fallback order changes eligibility and therefore ranking; treat it as an engine change with its own
golden diff, not as part of the data migration.

### 6.3 Unit and case boundaries (silent-breakage list)

- `ScorableLaptop.gpuType` is lowercase (`"dedicated"`, `src/lib/types.ts:251`) and the hard check is
  `!== "dedicated"` (`engine.ts:42`); the new enum is `DEDICATED`. The adapter must lowercase.
- `ScorableLaptop.price` is **major** units (`catalog-cache.ts:160`), and `fxToUSD` + `ln()` in
  `poolValue` (`scoring.ts:126-146`) assume it. `Offer.priceMinor` must be divided by 100 in the adapter,
  not by rewriting the engine, or every V score changes.
- `ScorableLaptop.ports` is `string[]`; the new model is rows. The adapter must keep the legacy token
  vocabulary until the engine's port matching is replaced in the same PR as the mapping.
- `isTouchscreen` vs `displayTouch` — one truth after the split (`displayTouch`), but
  `targetFit` reads `isTouchscreen` (`scoring.ts:94`). Adapter maps it back until the engine is renamed.

### 6.4 What needs recalibration or evaluation (do **not** change here)

1. **Anchor tables** (`capabilities.ts:27-33`) — all seven are derived from cores/VRAM/GB/refresh/nits,
   not from measured distributions. New anchors must come from percentiles of the `Measurement`
   corpus (`@@index([kind, value])` exists for exactly this query).
2. **Workload weight vectors** `WORKLOAD_VECTORS_V31` (`workloads.ts:20-30`) — priors, “unevaluated”
   by their own comment (`workloads.ts:4`). Nine rows × nine dims.
3. **Dim mix** `ALPHA/BETA/GAMMA` = 0.65/0.20/0.15 (`scoring.ts:12-17`) — measured display/battery/build
   signals change how much W should count against price (V).
4. **`PRIORITY_INCREMENT`** = +0.025/+0.05 (`workloads.ts:86-92`) — tuned against coarse caps.
5. **Confidence tiers** 0.80/0.55 (`scoring.ts:170-174`) — K's distribution shifts when coverage rises.
6. **K's completeness term** (`scoring.ts:149-168`) — currently dim-count only; provenance confidence is
   a candidate third term, but it changes the meaning of K and needs its own eval.
7. **Explanation factors** — the hardcoded `"thermal data unavailable"` (`scoring.ts:163`) must become
   conditional; that is a string change, not a weight change.

Evaluation protocol (required before any weight edit): pairwise preference elicitation per workload
(200–400 blinded pairs, expert raters), NDCG@10 with graded relevance (3/2/1/0), 5-fold split **by
brand** to avoid leakage, plus Kendall τ vs the v3.1 baseline and a hard-constraint satisfaction check.
Freeze the resulting ranking set as a golden fixture; bump `WEIGHTS_VERSION_V3`/`SCORING_VERSION_V3`
(`recommend/v3/types.ts:8-9`) in the same change. No weight in this document is a claim about what the
new numbers should be.

---

## 7. Data sourcing

### 7.1 Source classes and default confidence

| Source | Use | Default confidence | Caveat |
|---|---|---|---|
| `VENDOR` | structural spec sheet facts; “up to” numbers | 0.9 structural, 0.3 for performance claims | marketing maxima, not sustained |
| `RETAILER` | offers, stock, images from affiliate feeds | offers 0.9 (for the timestamp), specs 0.5 | listing text is not a measurement |
| `THIRD_PARTY` | sustained power, temps, noise, display optics, benchmarks | 0.7 | licensing/ToS apply |
| `IN_HOUSE` | colourimeter, scripted battery, benchmark loop | 0.95 | hardware purchase |
| `DERIVED` | computed (perf-per-watt, value index) | inherits parents | never used as evidence |
| — | seed-generated prices | **not a source** | synthetic (see §9 R1) |

### 7.2 Per-field plan

| Field group | Vendor-claimable | Must be measured | Realistic first pass |
|---|---|---|---|
| CPU/GPU model, cores, VRAM, bus, TGP range, RAM type/slots, storage interface, ports, wireless, security, webcam resolution, weight, dimensions, material, panel type, resolution, refresh, touch, battery Wh | yes | — | OEM spec pages + Lenovo PSREF-style structured pages; 56 rows is a manual/scripted import, not a scrape farm |
| CPU/GPU benchmark | no | yes (or licensed dataset) | canonical CB23 / Time Spy values from a licensed dataset or cited reviews; store `method` + `sourceUrl` |
| Sustained power / perf % / surface temp / fan noise | ceiling only | yes | third-party reviews for top-N configs; `NULL` elsewhere and let K show it |
| Display nits, contrast, gamut coverage, ΔE, PWM | peak nits, gamut family | yes | in-house colorimeter on a sample of the top 20; vendor rows stored separately at low confidence |
| Battery runtime, charge time | “up to” hours | yes | scripted runtime (fixed brightness, profile) on samples; vendor claim as fallback |
| Repairability | serviceability text | yes | iFixit score + binary facts (soldered RAM, M.2 slots, battery fasteners) |
| Images | — | — | vendor press kits / Icecat / affiliate feed images; **not** stock photos |
| Prices | — | — | PricesAPI (already wired) + affiliate feeds; real `url` per offer |

### 7.3 Images (0/56 today)

`ProductImage` exists so licensing is recorded per asset instead of implied by a host allowlist.
Constraints to keep: `images.unsplash.com` remains the only `next/image` allowlist entry until
`docs/specs/decisions.md` D3 is superseded (`src/lib/product-image.ts:22-39`). Unsplash can supply a
temporary *category* visual but must never represent a specific model — the identity rule at
`product-image.ts:4-9` is correct and should be preserved. Candidate real sources: OEM press/media
libraries (per-brand terms), Icecat (brand-authorized assets; free tier for open data, paid for full),
retailer affiliate feeds (image use tied to affiliate display). Store `license`, `attribution`,
dimensions, and `isPrimary`; enforce one primary per product with a nullable
`primaryForProductId String? @unique` on `ProductImage` (Prisma cannot express a partial unique index,
and this column enforces "one primary per product" without one).

### 7.4 Benchmarks, thermals, display

- Prefer a **licensed** structured dataset over scraping: Notebookcheck/LaptopMedia publish the exact
  measurements needed but their terms restrict redistribution; Geekbench Browser and 3DMark restrict
  automated extraction. Either license, or store a small number of cited values with `sourceUrl` and
  `method`, and never republish a source's table.
- Keep one canonical test per kind (§4.5.2). Mixing tests inside one anchor table is the fastest way to
  produce a plausible but wrong ranking.
- In-house measurement is the only way to own the “measured” label; scope it to a fixed sample (e.g. 20
  configs) and publish the method page (`specwise-v4-rebuild.md` §6 Phase 6).

### 7.5 Repairability

Store `REPAIRABILITY_SCORE` with `providerKey="ifixit"` and `sourceUrl`; pair it with structured facts
already in the model (`ramUpgradeable`, `storageSlots`, `storageExpandable`, service-manual presence as
a boolean). Do not copy guide text. iFixit scores are facts; their guides are CC BY-NC-SA and must not
be mirrored.

### 7.6 Licensing notes (short)

- Facts (a wattage, a nits reading) are not copyrightable, but the **compilation** can attract EU/UK
  database rights and most sources' ToS forbid bulk extraction. Cite, attribute, and license where the
  volume matters.
- Images are copyrighted: a vendor press-kit licence is not the same as an affiliate-feed licence.
- Benchmark names are trademarks — do not imply vendor endorsement.
- “Measured by SpecWise” requires our own method document and a reproducible protocol; until then label
  `THIRD_PARTY` as “review-measured” with attribution.

### 7.7 Coverage ladder (what Phase 5 can honestly claim)

1. **Structure + vendor facts** for 56/56 configs (achievable in this phase).
2. **Canonical benchmarks** for the 22 dedicated-GPU configs + top CPUs (partial).
3. **Measured optics/thermals** for a 20-config sample (partial, licensed/in-house).
4. **Measured battery** for the same sample.
Acceptance must be phrased per rung, never as “all fields measured”.

---

## 8. Acceptance criteria

| # | Criterion | Verification |
|---|---|---|
| AC1 | M11 applies to a prod branch and to a fresh DB | `prisma migrate deploy` on branch; `npm run db:setup` on fresh |
| AC2 | No live-table DDL in M11 | review + `grep -i 'ALTER TABLE "Laptop"'` on the migration = 0 |
| AC3 | `Product` exists post-migration and `migrate status` now reflects it | `SELECT to_regclass('"Product"')` non-null; extended `db:validate` asserts all new tables |
| AC4 | Row parity | `Product`=47, `Configuration`=56, `Offer`=672, 0 orphans, 0 missing `legacyLaptopId` |
| AC5 | Value parity | per-field diff report = 0 unexplained deltas, exceptions listed (gamut text, battery, touch merge) |
| AC6 | Price parity | `priceMinor = price*100` for all 672; per-region 112; retailer code map complete |
| AC7 | Ranking parity | `tests/v3/v4-parity.test.ts` identical order + scores (≤1e-9) for ≥6 profiles, DB-free |
| AC8 | Provenance | 100% of measurement-driven scored inputs have a row or are reported missing; no `VENDOR` row labelled measured |
| AC9 | Idempotency | second backfill run = 0 creates / 0 changes |
| AC10 | Dual-write parity | after create/update/status/price writes, parity script = 0 mismatches |
| AC11 | Rollback works | drop new objects → `db:validate` legacy checks pass; runbook documents the post-flip replay |
| AC12 | Backup drill | pre-M11 branch created, restored to a second branch, `db:validate` + parity pass; RPO/RTO recorded |
| AC13 | Retention job | delete-old-snapshots script tested on a branch; 90-day boundary verified |
| AC14 | Existing gates | `tsc --noEmit`, `lint`, `test:unit`, engine suites, DB-free build all green |
| AC15 | No secrets/PII added | schema review: new tables contain no PII; `Lead`/`AdminUser` untouched |

Not in Phase 5 acceptance: weight recalibration (§6.4), read flip of every surface, legacy table drops.

---

## 9. Risks

| # | Risk | Likelihood / impact | Mitigation |
|---|---|---|---|
| R1 | **All 672 prices are synthetic** (FX conversion + fake ±4% retailer variance, `url` null) and 0/56 have measured data; a “sophisticated model” could dress synthetic numbers as evidence | high / **P0 trust** | `source` enum forbids labelling derived data as measured; UI shows provenance; Phase 5 acceptance is structure + vendor facts only (§7.7) |
| R2 | Ranking drift from any adapter mistake (gpuType case, ×100 units, ports vocabulary) | high / P1 | AC7 golden parity test is DB-free and mandatory before any flip |
| R3 | Coverage gaps turn measured fields into nulls, and null fails the weight/battery hards closed (`engine.ts:48-59`) → fewer eligible laptops | medium / P1 | claim→measurement fallback chain, retained until eval proves otherwise (§6.2) |
| R4 | Dual-write drift while both sides are written | medium / P1 | one `$transaction`, parity script, flip-one-surface-at-a-time |
| R5 | Model slug collides with configuration slug when `variant` is null (47 of 56 families) | medium / P1 SEO | routing decision Q2; do not ship model routes before it |
| R6 | Seed data errors carried forward (`isTouchscreen=true` on a MacBook Air; `batteryCapacity 52.6` in an `Int` column; `face` mapped to nothing) | medium / P2 | flag, do not silently “fix” in the migration; correct in a separate, reviewed data pass |
| R7 | `Measurement` overwrite loses measurement history | low / P2 | `updatedAt` + provider retained; add `MeasurementHistory` only if an audit requirement appears |
| R8 | `SecurityFeature`/`PortKind`/`WireStandard` are too narrow → data forced into `OTHER` labels | high / P2 | additive enum extensions in M11 (§4.3) |
| R9 | Image licensing (D3 still open, 0/56 images) blocks the detail gallery and results hero | high / P2 | `ProductImage.license`; keep Unsplash as placeholder only; Phase 1 fallback already designed |
| R10 | Benchmark/thermal licensing or ToS violation while sourcing | medium / P2 | license or cite; no bulk extraction; store `method`/`sourceUrl` |
| R11 | Prisma cannot see DB-only tables, so drift keeps accumulating and a future `db pull`/`migrate diff` becomes destructive | medium / P2 | expected-extras allowlist in `db:validate`; never `db pull` on prod |
| R12 | Adding facet indexes early taxes the price cron for no read benefit | low / P3 | explicit deferral with an evidence trigger (§4.8) |

---

## 10. Open questions (load-bearing, unresolved)

1. **Q1 — two levels or three?** Ratify `Product(model) → Configuration(SKU)` (§4.1) against the parent
   spec's literal `Product → Model → Configuration`. Affects every FK below the top.
2. **Q2 — canonical URL shape.** Config slugs are today's 56 live URLs. If the model page owns the URL,
   the 47 families whose slug equals their only config's slug collide (`variant` null). Options:
   (a) model at `/laptops/{modelSlug}`, default config unslugged, other configs nested, 308 for the
   collided old URLs; (b) keep config URLs canonical and add model pages later; (c) namespace
   (`/models/…`). Needs an SEO/product decision; blocks routing, not the tables.
3. **Q3 — image source and budget** (D3). Vendor press kits vs Icecat vs affiliate feeds; determines
   `ProductImage` coverage and whether the gallery ships in Phase 5.
4. **Q4 — benchmark data licensing.** Licensed dataset vs cited single values; determines whether
   `CPU_BENCH_*`/`GPU_BENCH` can ever have full coverage.
5. **Q5 — `AdminUser` disposal.** Drop, archive, or revoke-only? Contains `passwordHash`; destructive and
   security-owned (§11.2).
6. **Q6 — `Retailer` FK.** Enforce `Offer.retailerCode → Retailer.code` (requires a name→code map and
   rejecting unknown sellers from PricesAPI) or keep free strings (current behaviour, silent mismatches)?
   Recommendation: FK, because the `Retailer` table is otherwise dead weight.
7. **Q7 — Neon PITR/backup window** on the current plan (unknown, plan-dependent) — sets the real RPO.
8. **Q8 — Offer-snapshot retention length** (90 days proposed) and whether a rollup table is in scope.
9. **Q9 — model-year/generation semantics** for families spanning years (affects `Product` identity,
   slug stability, and whether a new year is a new Product or a new Configuration).
10. **Q10 — measured-data budget** (colorimeter + sample units) to decide how much of §7.7 rung 3–4 is
    realistic in this phase.

---

## 11. Remove rather than migrate

Nothing below is executed by this plan. Each item is a separate, approval-gated change.

### 11.1 Schema-only removals (zero DB effect)

| Item | Why remove | Evidence |
|---|---|---|
| `Lead` model | no table in history, no reader, would be the only PII store | grep `prisma.lead`/`Lead` in `src/` = 0; no `CREATE TABLE "Lead"` in migrations |
| `CpuSpec`, `GpuSpec`, `RamSpec`, `PsuSpec`, `MotherboardSpec` | desktop-component speculation; 0 rows; 0 readers; duplicates `Configuration` fields | `schema.prisma:475-559`; grep = 0 |
| `Category` values `CPU/GPU/MOTHERBOARD/RAM/PSU` | same speculation; only `LAPTOP` is ever used | `schema.prisma:201-208` |
| `LaptopSpec`, `ProductPrice`, `SpinePriceSnapshot`, `SpineSlugRedirect` | replaced by `Configuration`, `Offer`, `OfferSnapshot`, redirect strategy | `schema.prisma:292-473` |
| `LaptopPrice` price columns semantics | replaced by `Offer.priceMinor`; keeping both conventions is how the ×100 bug happens | `schema.prisma:106-110` |
| Legacy duplicate columns | `displayTouch`+`isTouchscreen`, `displayBrightness` (→ measurement), `displayResolution` (→ px), `batteryCapacity Int` (→ `batteryWh Float`), `ports[]`/`securityFeatures[]`/`wireless` (→ rows), `isRefurbished` (→ `condition`) | `schema.prisma:39-55` |

### 11.2 DB-only dead tables (destructive — approval required)

| Item | Why | Blocking question |
|---|---|---|
| `UseCase` | 0 rows of dependents (children dropped in `20260707140000`), 0 readers, semantically superseded by v3 workloads | Q5-adjacent; simple drop, but destructive |
| `AdminUser` | 0 readers; dead credential store (`passwordHash` after phase1 rename); unnecessary attack surface and backup exposure | Q5 — security owner must decide drop vs revoke |

### 11.3 Not removed, but flagged

- `RateLimit` — operational, keep; its missing TTL (`schema.prisma:128-130`) rides along as a cron.
- `Laptop`, `LaptopPrice`, `SlugRedirect`, `PriceSnapshot` — keep until the contract phase, then drop
  only after ≥1 release of dual-read parity and a fresh backup.

---

## 12. Handoff

**Outcome:** implementation-ready schema + migration plan for the Phase 5 laptop model, with the drift
explained, the engine impact mapped to file:line, and a data-sourcing reality check.

**Next owner:** `backend-lead` to ratify Q1/Q2/Q6, then `database-engineer` (implementation task) to
author M11 + `backfill-v4.ts` + `spine-parity.mjs`; `senior-software-engineer` reviews the migration and
the adapter before any read flip.

**Responsibility checklist (discovery scope, evidence = this document + cited sources):**

| Responsibility | Status | Evidence |
|---|---|---|
| model entities | PASS (design) | §4.2–4.4 |
| define constraints | PASS (design) | §4.7 |
| design indexes | PARTIAL | §4.8 — indexes proposed, facet indexes deliberately deferred; no `EXPLAIN` was run (no SQL execution permitted) |
| write migrations | PARTIAL | §5.1 — DDL specified, not authored/executed |
| analyze queries | PARTIAL | source-level only (`catalog-cache.ts`, `engine.ts`); no plan measurements |
| protect transactions | PARTIAL | §5.4 design, not implemented |
| manage concurrency | PARTIAL | §5.4/§5.5 design; optimistic `updatedAt` guard recommended, not implemented |
| plan retention | PASS (plan) | §5.9 |
| design backup strategy | PASS (plan) | §5.9, Q7 open |
| test migrations | PARTIAL | §5.8 matrix defined, nothing executed |

**Security/privacy notes:** no secret was read or printed; `AdminUser` may contain credentials and is
flagged for security ownership; `Lead` may contain email/answers in some environments.
