import { afterEach, describe, expect, it, vi } from "vitest"
import { ImportPriceSchema } from "@/lib/laptop-fields"
import { fetchOffersForLaptop, productUrlIdentity, verifiedPriceOffer } from "@/lib/price-sync"
const known = [{ region: "US", retailer: "Amazon", url: "https://www.amazon.com/dp/B012345678?tag=specwise" }]
const raw = { seller: "Amazon", currency: "USD", price: 999, url: "https://www.amazon.com/dp/B012345678?utm_source=provider" }
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })
describe("verified provider offers", () => {
  it("matches a pinned product identity while ignoring tracking", () => {
    expect(verifiedPriceOffer(raw, "us", known)).toMatchObject({ price: 999, region: "US", retailer: "Amazon" })
  })
  it.each([
    { ...raw, url: "https://www.amazon.com/dp/B087654321" },
    { ...raw, currency: "CAD" },
    { ...raw, price: NaN },
    { ...raw, price: -1 },
    { ...raw, price: 0.4 },
    { ...raw, seller: "unknown" },
    { ...raw, url: "javascript:alert(1)" },
  ])("rejects a wrong product, region, price or retailer", offer => {
    expect(verifiedPriceOffer(offer, "us", known)).toBeNull()
  })
  it("rounds provider prices to the stored whole-major-unit contract", () => {
    expect(verifiedPriceOffer({ ...raw, price: 999.99 }, "us", known)?.price).toBe(1000)
  })
  it("does not turn unknown stock into available stock", () => {
    expect(verifiedPriceOffer(raw, "us", known)).not.toHaveProperty("inStock")
    expect(verifiedPriceOffer({ ...raw, in_stock: false }, "us", known)?.inStock).toBe(false)
  })
  it("preserves identity query parameters and rejects search URLs", () => {
    expect(productUrlIdentity("https://shop.test/product?id=16")).not.toBe(productUrlIdentity("https://shop.test/product?id=32"))
    expect(productUrlIdentity("https://shop.test/search?q=laptop")).toBeNull()
  })
  it("checks all returned products, never blindly accepts the first", async () => {
    vi.stubEnv("PRICESAPI_API_KEY", "test")
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { products: [
      { offers: [{ ...raw, url: "https://www.amazon.com/dp/B087654321", price: 100 }] },
      { offers: [raw] },
    ] } }), { status: 200 }))
    vi.stubGlobal("fetch", fetcher)
    const result = await fetchOffersForLaptop({ brand: "Test", model: "Laptop", variant: "16GB" }, { verifiedOffers: known })
    expect(result.offers).toHaveLength(1)
    expect(result.offers[0].price).toBe(999)
    expect(result.rejected).toBe(1)
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
  it("does not call the provider without pinned product URLs", async () => {
    vi.stubEnv("PRICESAPI_API_KEY", "test")
    const fetcher = vi.fn()
    vi.stubGlobal("fetch", fetcher)
    expect((await fetchOffersForLaptop({ brand: "Test", model: "Laptop", variant: null })).offers).toEqual([])
    expect(fetcher).not.toHaveBeenCalled()
  })
})


describe("manual offer state validation", () => {
  const input = { region: "US", retailer: "Amazon", price: 1000 };
  it("preserves stock and expiry while rejecting invalid freshness values", () => {
    expect(ImportPriceSchema.parse({ ...input, inStock: false, validUntil: "2026-12-12T10:00:00Z" })).toMatchObject({ inStock: false, validUntil: "2026-12-12T10:00:00Z" });
    expect(ImportPriceSchema.safeParse({ ...input, validUntil: "yesterday" }).success).toBe(false);
    expect(ImportPriceSchema.safeParse({ ...input, inStock: "yes" }).success).toBe(false);
  });
});
