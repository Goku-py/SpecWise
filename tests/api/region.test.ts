import { describe, expect, it } from "vitest"
import { apiBase, bearerHeaders, getJson, uniqueIp, xffHeader } from "./helpers"
import { getRegion, normalizeRegion } from "@/lib/regions"
import type { CanonicalProfile } from "@/lib/recommend/v3/types"

function v3body(region: string) {
  const currency = getRegion(normalizeRegion(region) ?? "US").currency
  const profile: CanonicalProfile = {
    schemaVersion: "v3",
    region,
    currency,
    workloads: [{ id: "study-office", importance: "primary", subprofile: null }],
    budget: { min: null, max: null, noMax: true, currency },
    priorities: [],
    requirements: [],
  };
  return { schemaVersion: "v3", profile };
}

/**
 * Phase 3 region boundary: supported regions pass, anything else is 400 —
 * never a silent fallback to another region's data.
 */
describe("region allowlist (API boundary)", () => {
  it("quiz: unsupported region → 400", async () => {
    const ip = uniqueIp()
    const res = await getJson<{ error: string }>(`${apiBase}/api/quiz`, {
      method: "POST",
      headers: { "content-type": "application/json", ...xffHeader(ip) },
      body: JSON.stringify(v3body("XX")),
    })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe("Unsupported region")
  })

  it("quiz: supported regions accepted (incl. lowercase normalization)", async () => {
    for (const region of ["US", "IN", "us", "in"]) {
      const ip = uniqueIp()
      const res = await getJson<{ items: unknown[]; total: number; region: string; currency: string }>(`${apiBase}/api/quiz`, {
        method: "POST",
        headers: { "content-type": "application/json", ...xffHeader(ip) },
        body: JSON.stringify(v3body(region)),
      })
      expect(res.status, `region ${region}`).toBe(200)
      expect(res.body.total).toBeGreaterThan(0)
      expect(res.body.region).toBe(region.toUpperCase())
      expect(res.body.currency).toBe(getRegion(region.toUpperCase()).currency)
    }
  })

  it("quiz: an actual regional currency mismatch remains 400", async () => {
    const body = v3body("in")
    body.profile.currency = "USD"
    body.profile.budget.currency = "USD"
    const res = await getJson<{ error: string; issues: string[] }>(`${apiBase}/api/quiz`, {
      method: "POST",
      headers: { "content-type": "application/json", ...xffHeader(uniqueIp()) },
      body: JSON.stringify(body),
    })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe("Invalid v3 profile")
    expect(res.body.issues).toEqual(expect.arrayContaining([expect.stringContaining("Currency must be INR")]))
  })

  it("admin laptops: unsupported region → 400, supported → 200", async () => {
    const bad = await getJson<{ error: string }>(`${apiBase}/api/laptops?region=XX`, {
      headers: bearerHeaders(uniqueIp()),
    })
    expect(bad.status).toBe(400)
    expect(bad.body.error).toBe("Unsupported region")

    const good = await getJson<{ laptops: unknown[] }>(`${apiBase}/api/laptops?region=IN`, {
      headers: bearerHeaders(uniqueIp()),
    })
    expect(good.status).toBe(200)
  })

  it("search: unsupported region → 400, supported → 200", async () => {
    const bad = await getJson<{ error: string }>(`${apiBase}/api/laptops/search?q=mac&region=XX`, {
      headers: xffHeader(uniqueIp()),
    })
    expect(bad.status).toBe(400)

    const good = await getJson<{ laptops: unknown[] }>(`${apiBase}/api/laptops/search?q=mac&region=GB`, {
      headers: xffHeader(uniqueIp()),
    })
    expect(good.status).toBe(200)
  })
})

describe("region cache isolation (behavioral)", () => {
  it("same quiz body in US vs IN returns region-consistent currencies", async () => {
    const fetchFor = async (region: string) => {
      const res = await getJson<{ items: Array<{ currency: string; price: number | null }> }>(
        `${apiBase}/api/quiz`,
        {
          method: "POST",
          headers: { "content-type": "application/json", ...xffHeader(uniqueIp()) },
          body: JSON.stringify(v3body(region)),
        }
      )
      expect(res.status).toBe(200)
      return res.body.items
    }
    const us = await fetchFor("US")
    const inn = await fetchFor("IN")
    expect(us.length).toBeGreaterThan(0)
    expect(inn.length).toBeGreaterThan(0)
    // No cross-region collision: priced results carry their request region's
    // currency (priceMissing rows carry null price and are excluded), and at
    // least one price differs between regions.
    const pricedIn = inn.filter(r => (r.price ?? 0) > 0)
    expect(pricedIn.length).toBeGreaterThan(0)
    expect(us.filter(r => (r.price ?? 0) > 0).every(r => r.currency === "USD")).toBe(true)
    expect(pricedIn.every(r => r.currency === "INR")).toBe(true)
    expect(us.some((r, i) => inn[i] && r.price !== inn[i].price)).toBe(true)
  })
})
