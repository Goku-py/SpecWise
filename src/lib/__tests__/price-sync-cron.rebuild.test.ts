import { beforeEach, describe, expect, it, vi } from "vitest"
const state = vi.hoisted(() => ({ query: vi.fn(), execute: vi.fn(), prices: vi.fn(), snapshots: vi.fn(), offers: vi.fn(), write: vi.fn() }))
vi.mock("@/lib/prisma", () => ({ prisma: {
  $transaction: async (fn: (tx: unknown) => unknown) => fn({ $queryRaw: state.query, $executeRaw: state.execute }),
  $executeRaw: state.execute,
  laptopPrice: { findMany: state.prices }, priceSnapshot: { createMany: state.snapshots },
} }))
vi.mock("@/lib/catalog-cache", () => ({ invalidateCatalogCache: vi.fn() }))
vi.mock("@/lib/db/catalog", () => ({ upsertLaptopPrice: state.write }))
vi.mock("@/lib/price-sync", () => ({ fetchOffersForLaptop: state.offers }))
import { GET } from "@/app/api/cron/update-prices/route"
const original = { region: "US", retailer: "Amazon", currency: "USD", price: 1000, inStock: false, url: "https://amazon.com/dp/123", affiliateUrl: "https://amazon.com/dp/123?tag=signed" }
describe("bounded price-sync orchestration", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv("PRICESAPI_API_KEY", "fixture-key")
    vi.stubEnv("CRON_SECRET", "fixture-secret")
    vi.stubEnv("PRICE_SYNC_BATCH", "2")
    vi.stubEnv("PRICE_SYNC_CONCURRENCY", "1")
    vi.stubEnv("PRICE_SYNC_APPLY", "true")
    state.execute.mockResolvedValue(1)
    state.snapshots.mockResolvedValue({ count: 1 })
    state.write.mockResolvedValue({ ok: true })
  })
  it("records failed/unpriced attempts and continues to another product", async () => {
    state.query.mockResolvedValueOnce([{ id: "unpriced", brand: "Test", model: "A", variant: null }]).mockResolvedValueOnce([{ id: "priced", brand: "Test", model: "B", variant: null }])
    state.prices.mockResolvedValueOnce([]).mockResolvedValueOnce([original])
    state.offers.mockResolvedValueOnce({ offers: [], error: "timeout" }).mockResolvedValueOnce({ offers: [{ ...original, price: 900 }], error: null })
    const response = await GET(new Request("https://specwise.test/api/cron/update-prices", { headers: { Authorization: "Bearer fixture-secret" } }))
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ processed: 2, errors: 1, pricesUpdated: 1 })
    // Both attempts are persisted before their provider calls, even when the
    // first product has no price row and its fetch fails.
    expect(state.execute.mock.invocationCallOrder[0]).toBeLessThan(state.offers.mock.invocationCallOrder[0])
    expect(state.execute.mock.invocationCallOrder[1]).toBeLessThan(state.offers.mock.invocationCallOrder[1])
    expect(state.snapshots.mock.calls[0][0].data[0].inStock).toBe(false)
    expect(state.write.mock.calls[0][0]).toMatchObject({ affiliateUrl: original.affiliateUrl, inStock: false, validUntil: expect.any(Date) })
  })
  it("writes integer minor units to historical snapshots despite floating point multiplication", async () => {
    state.query.mockResolvedValueOnce([{ id: "historical", brand: "Test", model: "A", variant: null }]).mockResolvedValueOnce([])
    state.prices.mockResolvedValueOnce([{ ...original, price: 10.03 }])
    state.offers.mockResolvedValueOnce({ offers: [], error: null })
    await GET(new Request("https://specwise.test/api/cron/update-prices", { headers: { Authorization: "Bearer fixture-secret" } }))
    expect(state.snapshots.mock.calls[0][0].data[0].priceCents).toBe(1003)
  })
  it("returns a clear migration/connectivity state instead of fetching when the queue is unavailable", async () => {
    state.query.mockRejectedValueOnce(new Error("table missing"))
    const response = await GET(new Request("https://specwise.test/api/cron/update-prices", { headers: { Authorization: "Bearer fixture-secret" } }))
    expect(response.status).toBe(503)
    expect((await response.json()).error).toContain("migration")
    expect(state.offers).not.toHaveBeenCalled()
  })
})
