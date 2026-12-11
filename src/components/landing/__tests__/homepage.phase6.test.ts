import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { buildWorkloadPrefillPath } from "@/components/landing/lib/prefill"
import { WORKLOAD_IDS } from "@/lib/workloads"
import { parseV3ShareParams } from "@/lib/share"
import {
  FINAL_FORMULA,
  RESULT_ANATOMY_NOTE,
  RESULT_DIMENSIONS,
  RESULT_WEIGHTS,
} from "@/components/landing/result-anatomy"
import { honestLimitsCopy } from "@/components/landing/trust"

describe("workload prefill paths", () => {
  for (const id of WORKLOAD_IDS) {
    it(`builds a /quiz?s=… path decoding to a primary ${id} profile`, () => {
      const path = buildWorkloadPrefillPath(id, "US", "USD")
      expect(path.startsWith("/quiz?s=")).toBe(true)
      const profile = parseV3ShareParams({ s: path.slice("/quiz?s=".length) })
      expect(profile).not.toBeNull()
      expect(profile!.workloads).toHaveLength(1)
      expect(profile!.workloads[0].id).toBe(id)
      expect(profile!.workloads[0].importance).toBe("primary")
    })
  }
})

describe("result anatomy panel", () => {
  it("declares the locked weights W/C/V = 0.65 / 0.20 / 0.15", () => {
    expect(RESULT_WEIGHTS).toEqual({ W: 0.65, C: 0.2, V: 0.15 })
    const sum = Object.values(RESULT_WEIGHTS).reduce((s, w) => s + w, 0)
    expect(sum).toBeCloseTo(1, 10)
  })

  it("explains each dimension without carrying a score value", () => {
    expect(RESULT_DIMENSIONS.map((d) => d.key)).toEqual(["W", "C", "V"])
    for (const dimension of RESULT_DIMENSIONS) {
      expect(Object.keys(dimension).sort()).toEqual(["blurb", "key", "name", "weight"])
      expect(dimension.weight).toBe(RESULT_WEIGHTS[dimension.key])
      expect(dimension.name.length).toBeGreaterThan(0)
      expect(dimension.blurb.length).toBeGreaterThan(0)
    }
  })

  it("states that results carry one strength and one trade-off", () => {
    expect(RESULT_ANATOMY_NOTE).toMatch(/strength/i)
    expect(RESULT_ANATOMY_NOTE).toMatch(/trade-off/i)
    expect(FINAL_FORMULA).toBe("Final = 0.65 W + 0.20 C + 0.15 V")
  })

  it("ships no fabricated sample score", () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const src = readFileSync(join(here, "..", "result-anatomy.tsx"), "utf-8")
    expect(src).not.toMatch(/\b92\b/)
    expect(src).not.toMatch(/SAMPLE_PROOF/)
  })
})

describe("homepage workload starting points", () => {
  it("links all six workloads to their prefilled quiz and keeps one H1", () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const src = readFileSync(join(here, "..", "hero.tsx"), "utf-8")
    expect((src.match(/<h1/g) ?? []).length).toBe(1)
    // Workload entry points now live below the hero, with the same validated
    // primary-workload prefill behavior exercised above.
    const page = readFileSync(join(here, "..", "landing-page.tsx"), "utf-8")
    expect(page).toContain("WORKLOAD_IDS.map")
    expect(page).toContain("buildWorkloadPrefillPath(id, regionCode, currency)")
    expect(src).toContain('href="/laptops"')
    expect(WORKLOAD_IDS).toHaveLength(6)
  })
})

describe("honestLimitsCopy", () => {
  it("notes the growing catalog when empty", () => {
    expect(honestLimitsCopy(0)).toMatch(/growing/i)
  })

  it("reports live counts without the growing note otherwise", () => {
    const copy = honestLimitsCopy(42)
    expect(copy).toMatch(/live/)
    expect(copy).not.toMatch(/growing/i)
  })
})
