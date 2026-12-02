/**
 * Pure catalog-import pipeline tests: parsing, schema error collection,
 * quality warnings, duplicate dedupe, gates and chunking. No DB involved.
 */
import { describe, expect, it } from "vitest"
import {
  applyQualityGates,
  chunk,
  parseCatalogFile,
  validateCatalogItems,
} from "@/lib/catalog-import"

const GOOD_IMAGE = "https://images.unsplash.com/photo-1617294864710-ff63b9ea49b6?w=400"
const GOOD_PRICE = { region: "US", retailer: "Amazon", price: 999, url: "https://example.com/p/1" }

function base(over: Record<string, unknown> = {}) {
  return {
    brand: "Acme",
    model: "Ultra 14",
    os: "Windows 11",
    cpuBrand: "Intel",
    cpuFamily: "Core i7-1360P",
    ramAmount: 16,
    storageAmount: 512,
    storageType: "SSD",
    displaySize: 14,
    imageUrl: GOOD_IMAGE,
    prices: [GOOD_PRICE],
    ...over,
  }
}

describe("parseCatalogFile", () => {
  it("accepts a bare JSON array", () => {
    expect(parseCatalogFile('[{"brand":"A"}]')).toEqual([{ brand: "A" }])
  })

  it("accepts the { laptops: [...] } envelope (and a BOM)", () => {
    expect(parseCatalogFile('\uFEFF{"laptops":[{"brand":"A"}]}')).toEqual([{ brand: "A" }])
  })

  it("rejects CSV by filename with an error naming the expected shape", () => {
    expect(() => parseCatalogFile("brand,model\nAcme,Ultra", "laptops.csv")).toThrow(/JSON array|"laptops"/)
  })

  it("rejects non-JSON and unknown shapes", () => {
    expect(() => parseCatalogFile("brand,model\nAcme,Ultra", "laptops.txt")).toThrow(/Invalid JSON/)
    expect(() => parseCatalogFile('{"items":[]}', "x.json")).toThrow(/Unsupported catalog shape/)
  })
})

describe("validateCatalogItems", () => {
  it("collects per-index schema errors without failing valid items", () => {
    const result = validateCatalogItems([base(), { brand: "Acme" }, { model: "NoBrand" }, "nope"])
    expect(result.valid).toHaveLength(1)
    expect(result.errors.map(e => e.index)).toEqual([1, 2, 3])
  })

  it("warns (does not fail) on missing image and missing price", () => {
    const result = validateCatalogItems([base({ imageUrl: null, prices: [] })])
    expect(result.errors).toHaveLength(0)
    expect(result.valid).toHaveLength(1)
    expect(result.warnings).toEqual([
      { index: 0, reason: "missing-image" },
      { index: 0, reason: "missing-price" },
    ])
  })

  it("warns on a price with no product/affiliate URL and defaults currency by region", () => {
    const result = validateCatalogItems([
      base({ prices: [{ region: "IN", retailer: "Flipkart", price: 89999 }] }),
    ])
    expect(result.errors).toHaveLength(0)
    expect(result.warnings).toEqual([{ index: 0, reason: "price-without-url" }])
    expect(result.valid[0].prices).toEqual([
      { region: "IN", retailer: "Flipkart", price: 89999, currency: "INR", url: null, affiliateUrl: null },
    ])
  })

  it("dedupes by deterministic id, keeps the last occurrence, warns duplicate-id", () => {
    const result = validateCatalogItems([
      base({ notes: "first" }),
      base({ brand: "Other" }), // different id, survives
      base({ notes: "second" }),
    ])
    expect(result.valid).toHaveLength(2)
    expect(result.valid.map(i => i.data.brand)).toEqual(["Other", "Acme"])
    expect(result.valid[1].data.notes).toBe("second")
    expect(result.warnings).toEqual([{ index: 0, reason: "duplicate-id" }])
  })
})

describe("applyQualityGates", () => {
  const { valid } = validateCatalogItems([
    base(),
    base({ model: "No Image", imageUrl: null }),
    base({ model: "No Price", prices: [] }),
  ])

  it("keeps everything when no gate is requested", () => {
    expect(applyQualityGates(valid).valid).toHaveLength(3)
    expect(applyQualityGates(valid).rejected).toEqual([])
  })

  it("rejects items missing an image or a price, reporting input indexes", () => {
    const gated = applyQualityGates(valid, { requireImage: true, requirePrice: true })
    expect(gated.rejected).toEqual([
      { index: 1, reason: "missing-image" },
      { index: 2, reason: "missing-price" },
    ])
    expect(gated.valid).toHaveLength(1)
    expect(gated.valid[0].data.model).toBe("Ultra 14")
  })
})

describe("chunk", () => {
  it("splits into consecutive chunks and handles an empty list", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
    expect(chunk([], 3)).toEqual([])
    expect(chunk([1], 10)).toEqual([[1]])
  })

  it("guards against a non-positive or non-integer size", () => {
    expect(() => chunk([1], 0)).toThrow(RangeError)
    expect(() => chunk([1], -5)).toThrow(RangeError)
    expect(() => chunk([1], 1.5)).toThrow(RangeError)
  })
})
