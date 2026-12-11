import { beforeEach, describe, expect, it, vi } from "vitest"
const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn(), deleteCookie: vi.fn(),
}))
vi.mock("@/lib/prisma", () => ({ prisma: { laptop: { findUnique: mocks.findUnique, findFirst: mocks.findFirst, findMany: mocks.findMany, count: mocks.count } } }))
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn, revalidateTag: vi.fn(), revalidatePath: vi.fn() }))
vi.mock("@/lib/rate-limit", () => ({ getClientIP: () => "test", checkRateLimit: async () => ({ allowed: true }) }))
vi.mock("@/lib/admin-auth", () => ({ verifyAdminApiKey: () => true }))
vi.mock("next/headers", () => ({ cookies: async () => ({ delete: mocks.deleteCookie }), headers: async () => new Headers() }))
vi.mock("@/lib/db/catalog", () => ({ createLaptop: vi.fn(), updateLaptop: vi.fn(), setLaptopStatus: vi.fn() }))
import { quickToProfile } from "@/lib/recommend/v3/quiz"
import { POST } from "@/app/api/quiz/route"
import { GET as getLaptops } from "@/app/api/laptops/route"
import { GET as getLaptop } from "@/app/api/laptops/[id]/route"
import { getLaptopById, getLaptopBySlug } from "@/lib/catalog-cache"
import { logout } from "@/app/admin/actions"

describe("backend request and publication boundaries", () => {
  beforeEach(() => { vi.clearAllMocks() })
  it.each([null, [], 42, "hello"])("returns 400 for non-object quiz envelope %j", async body => {
    const response = await POST(new Request("https://specwise.test/api/quiz", { method: "POST", body: JSON.stringify(body) }))
    expect(response.status).toBe(400)
    expect(mocks.findMany).not.toHaveBeenCalled()
  })
  it.each(["US", "IN", "GB", "DE", "CA", "AU"])("normalizes lowercase %s before validating and reading its catalog", async code => {
    const currency = ({ US: "USD", IN: "INR", GB: "GBP", DE: "EUR", CA: "CAD", AU: "AUD" } as Record<string, string>)[code]
    const profile = quickToProfile({ workloads: [{ id: "study-office" }], region: code.toLowerCase(), currency, noMax: true })
    mocks.findMany.mockResolvedValueOnce([])
    const response = await POST(new Request("https://specwise.test/api/quiz", { method: "POST", body: JSON.stringify({ schemaVersion: "v3", profile }) }))
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ region: code, currency })
    expect(mocks.findMany.mock.calls[0][0].include.prices.where).toEqual({ region: code })
  })
  it("preserves the public unsupported-region error before catalog reads", async () => {
    const profile = quickToProfile({ workloads: [{ id: "study-office" }], region: "XX", currency: "USD", noMax: true })
    const response = await POST(new Request("https://specwise.test/api/quiz", { method: "POST", body: JSON.stringify({ schemaVersion: "v3", profile }) }))
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: "Unsupported region" })
    expect(mocks.findMany).not.toHaveBeenCalled()
  })
  it("rejects a budget/currency mismatch before loading regional prices", async () => {
    const profile = quickToProfile({ workloads: [{ id: "study-office" }], region: "in", currency: "USD", budgetMax: 1000 });
    const response = await POST(new Request("https://specwise.test/api/quiz", { method: "POST", body: JSON.stringify({ schemaVersion: "v3", profile }) }));
    expect(response.status).toBe(400);
    expect((await response.json()).issues).toEqual(expect.arrayContaining([expect.stringContaining("Currency must be INR")]));
    expect(mocks.findMany).not.toHaveBeenCalled();
  })
  it("deletes the exact admin cookie scope on logout", async () => {
    await logout()
    expect(mocks.deleteCookie).toHaveBeenCalledWith({ name: "admin_key", path: "/admin" })
  })
  it("applies the same draft exclusion to public id, slug and API reads", async () => {
    mocks.findUnique.mockResolvedValue(null)
    mocks.findFirst.mockResolvedValue(null)
    await getLaptopById("draft-id")
    await getLaptopBySlug("draft-slug")
    const response = await getLaptop(new Request("https://specwise.test/api/laptops/draft-id"), { params: Promise.resolve({ id: "draft-id" }) })
    expect(response.status).toBe(404)
    for (const [query] of mocks.findUnique.mock.calls) expect(query.where).toEqual({ id: "draft-id", status: { not: "draft" } })
    expect(mocks.findFirst.mock.calls[0][0].where).toEqual({ slug: "draft-slug", status: { not: "draft" } })
  })
  it("normalizes accepted regions and preserves absent prices as null", async () => {
    mocks.count.mockResolvedValue(1)
    mocks.findMany.mockResolvedValue([{ id: "laptop", prices: [] }])
    const response = await getLaptops(new Request("https://specwise.test/api/laptops?region=in"))
    expect(response.status).toBe(200)
    expect(mocks.findMany.mock.calls[0][0].include.prices.where).toEqual({ region: "IN" })
    expect((await response.json()).laptops[0].price).toBeNull()
  })
})
