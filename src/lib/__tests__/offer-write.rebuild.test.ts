import { beforeEach, describe, expect, it, vi } from "vitest"
const writes = vi.hoisted(() => ({ upsert: vi.fn() }))
vi.mock("@/lib/prisma", () => ({ prisma: { laptopPrice: { upsert: writes.upsert } } }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/catalog-cache", () => ({ invalidateCatalogCache: vi.fn() }))
import { upsertLaptopPrice } from "@/lib/db/catalog"
const offer = { laptopId: "laptop", region: "US", retailer: "Amazon", currency: "USD", price: 1000 }
describe("offer write state", () => {
  beforeEach(() => { writes.upsert.mockReset(); writes.upsert.mockResolvedValue({}) })
  it("stores explicit stock and expiry, including clearing expiry", async () => {
    await upsertLaptopPrice({ ...offer, inStock: false, validUntil: null }, { revalidate: false })
    expect(writes.upsert.mock.calls[0][0].update).toMatchObject({ inStock: false, validUntil: null })
    expect(writes.upsert.mock.calls[0][0].create).toMatchObject({ inStock: false, validUntil: null })
  })
  it("preserves existing stock/expiry when a legacy caller omits them", async () => {
    await upsertLaptopPrice(offer, { revalidate: false })
    expect(writes.upsert.mock.calls[0][0].update).not.toHaveProperty("inStock")
    expect(writes.upsert.mock.calls[0][0].update).not.toHaveProperty("validUntil")
  })
})
