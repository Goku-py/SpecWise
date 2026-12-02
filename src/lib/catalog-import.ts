/**
 * Pure catalog-import pipeline: parse → validate → dedupe → quality gates →
 * chunk. No Prisma / Next import, so it is unit-testable and reusable by the
 * `db:import` CLI (scripts/import-catalog.ts) and any future endpoint.
 *
 * Quality policy: never invent data. Items missing an image or price are still
 * imported by default (warnings), and are only dropped when the caller opts
 * into `requireImage` / `requirePrice`.
 */
import { z } from "zod"
import { LaptopFormSchema, ImportPriceSchema, formatZodError } from "./laptop-fields"
import { getRegion } from "./regions"
import { deterministicLaptopId } from "./slug"
import type { LaptopFormValues, ImportPriceValues } from "./laptop-fields"
import type { ImportLaptopItem, PriceWrite } from "./db/catalog"

/** Same per-item contract as POST /api/admin/import. */
const MAX_PRICES_PER_LAPTOP = 50

const CatalogItemSchema = z.object({
  ...LaptopFormSchema.shape,
  prices: z.array(ImportPriceSchema).max(MAX_PRICES_PER_LAPTOP).optional(),
})

export interface CatalogWarning {
  index: number
  reason: "missing-image" | "missing-price" | "price-without-url" | "duplicate-id"
}

export interface CatalogError {
  index: number
  error: string
}

export interface CatalogValidationResult {
  valid: ImportLaptopItem[]
  errors: CatalogError[]
  warnings: CatalogWarning[]
}

export interface QualityGateOptions {
  requireImage?: boolean
  requirePrice?: boolean
}

export interface QualityGateResult {
  valid: ImportLaptopItem[]
  /** `index` is the position in the input `valid` array (post-validation). */
  rejected: { index: number; reason: string }[]
}

const EXPECTED_SHAPE = 'a JSON array or { "laptops": [...] }'

type PriceWriteData = Omit<PriceWrite, "laptopId">

/** Whole currency units, currency defaulted from the region (same as the API route). */
function toPriceWrite(p: ImportPriceValues): PriceWriteData {
  return {
    region: p.region,
    retailer: p.retailer,
    price: p.price,
    currency: p.currency ?? getRegion(p.region).currency,
    url: p.url ?? null,
    affiliateUrl: p.affiliateUrl ?? null,
  }
}

/**
 * Parses a catalog file body. Accepts a bare JSON array or `{ "laptops": [...] }`.
 * Rejects CSV and any other shape with an error that names the expected shape.
 */
export function parseCatalogFile(text: string, filename?: string): unknown[] {
  const name = filename ?? "input"
  if (filename && filename.toLowerCase().endsWith(".csv")) {
    throw new Error(
      `CSV is not supported (${name}). Expected ${EXPECTED_SHAPE} — export the sheet as JSON.`
    )
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ""))
  } catch {
    throw new Error(`Invalid JSON in ${name}. Expected ${EXPECTED_SHAPE}.`)
  }

  if (Array.isArray(parsed)) return parsed
  if (parsed && typeof parsed === "object" && Array.isArray((parsed as { laptops?: unknown }).laptops)) {
    return (parsed as { laptops: unknown[] }).laptops
  }
  throw new Error(`Unsupported catalog shape in ${name}. Expected ${EXPECTED_SHAPE}.`)
}

/**
 * Validates each raw item, collecting per-index errors instead of failing the
 * file. Warnings flag gaps (no image, no price, price without a link) and
 * intra-file duplicates. Duplicates are deduped by the deterministic id used by
 * the writer, keeping the LAST occurrence (later entries override earlier ones).
 */
export function validateCatalogItems(raw: unknown[]): CatalogValidationResult {
  const errors: CatalogError[] = []
  const warnings: CatalogWarning[] = []
  const validWithIndex: { index: number; item: ImportLaptopItem }[] = []

  raw.forEach((entry, index) => {
    const parsed = CatalogItemSchema.safeParse(entry)
    if (!parsed.success) {
      errors.push({ index, error: formatZodError(parsed.error) })
      return
    }

    const { prices: rawPrices, ...data } = parsed.data
    const prices = (rawPrices ?? []).map(toPriceWrite)

    if (!data.imageUrl) warnings.push({ index, reason: "missing-image" })
    if (prices.length === 0) warnings.push({ index, reason: "missing-price" })
    // A price with neither a product URL nor an affiliate URL is not actionable.
    else if (prices.some(p => !p.url && !p.affiliateUrl)) {
      warnings.push({ index, reason: "price-without-url" })
    }

    validWithIndex.push({ index, item: { data: data as LaptopFormValues, prices } })
  })

  // delete-then-set so a re-seen id moves to its LAST occurrence position
  // (Map.set alone keeps the first insertion slot).
  const byId = new Map<string, { index: number; item: ImportLaptopItem }>()
  for (const entry of validWithIndex) {
    const id = deterministicLaptopId(entry.item.data.brand, entry.item.data.model, entry.item.data.variant)
    const prior = byId.get(id)
    if (prior) warnings.push({ index: prior.index, reason: "duplicate-id" })
    byId.delete(id)
    byId.set(id, entry)
  }

  return { valid: [...byId.values()].map(v => v.item), errors, warnings }
}

/** Splits items into consecutive chunks; throws on a non-positive/odd size. */
export function chunk<T>(items: T[], size: number): T[][] {
  if (!Number.isInteger(size) || size < 1) {
    throw new RangeError(`chunk size must be a positive integer, got ${size}`)
  }
  const chunks: T[][] = []
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size))
  return chunks
}

/** Drops items that fail the opted-in quality gates (image / price present). */
export function applyQualityGates(
  valid: ImportLaptopItem[],
  opts: QualityGateOptions = {}
): QualityGateResult {
  const kept: ImportLaptopItem[] = []
  const rejected: { index: number; reason: string }[] = []

  valid.forEach((item, index) => {
    if (opts.requireImage && !item.data.imageUrl) {
      rejected.push({ index, reason: "missing-image" })
      return
    }
    if (opts.requirePrice && (item.prices?.length ?? 0) === 0) {
      rejected.push({ index, reason: "missing-price" })
      return
    }
    kept.push(item)
  })

  return { valid: kept, rejected }
}
