import { describe, expect, it } from "vitest"
import { EMPTY_FILTERS, filterCatalog } from "../catalog-filters"
import type { CatalogLaptop } from "../types"
const laptop = (id: string, price: number | null, extra: Partial<CatalogLaptop> = {}): CatalogLaptop => ({ id, slug: id, brand: "Example", model: id, variant: null, os: "Windows", cpuBrand: "Intel", cpuFamily: "Core Ultra", cpuCores: 8, gpuType: "integrated", gpuModel: null, ramAmount: 16, storageAmount: 512, storageType: "SSD", displaySize: 14, displayResolution: null, displayRefreshRate: 60, weight: 1.4, batteryLife: 8, imageUrl: null, reviewScore: null, isPopular: false, price, currency: "USD", ...extra })
describe("catalog filtering across the full catalog", () => {
 const items = [laptop("basic", 700), laptop("gaming", 1600, { gpuType: "dedicated", weight: 2.3 }), laptop("unknown", null, { weight: null })]
 it("filters missing prices out of a real budget and keeps zero a valid amount", () => { expect(filterCatalog(items, { ...EMPTY_FILTERS, max: "1000" }).map(l => l.id)).toEqual(["basic"]); expect(filterCatalog(items, { ...EMPTY_FILTERS, max: "0" })).toEqual([]) })
 it("places missing prices last in either price sort direction", () => { expect(filterCatalog(items, { ...EMPTY_FILTERS, sort: "price-asc" }).map(l => l.id)).toEqual(["basic", "gaming", "unknown"]); expect(filterCatalog(items, { ...EMPTY_FILTERS, sort: "price-desc" }).map(l => l.id)).toEqual(["gaming", "basic", "unknown"]) })
 it("combines practical filters and processor search without mutating input", () => { expect(filterCatalog(items, { ...EMPTY_FILTERS, purpose: "portable", q: "ultra" }).map(l => l.id)).toEqual(["basic"]); expect(items.map(l => l.id)).toEqual(["basic", "gaming", "unknown"]) })
})
