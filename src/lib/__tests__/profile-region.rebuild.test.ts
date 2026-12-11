import { describe, expect, it } from "vitest"
import { REGIONS } from "@/lib/regions"
import { CanonicalProfileSchema } from "@/lib/recommend/v3/validate"
import { quickToProfile } from "@/lib/recommend/v3/quiz"
import { parseV3ShareParams, buildV3SharePath } from "@/lib/share"
import { validateQuizDraft } from "@/lib/quiz-flow"
const profile = () => quickToProfile({ workloads: [{ id: "study-office" }], region: "US", currency: "USD", noMax: true })
describe("canonical region and currency consistency", () => {
  it.each(REGIONS)("accepts valid $code saved/share/draft profiles unchanged", region => {
    const value = { ...profile(), region: region.code, currency: region.currency, budget: { ...profile().budget, currency: region.currency } }
    expect(CanonicalProfileSchema.safeParse(value).success).toBe(true)
    const path = new URL(buildV3SharePath(value), "https://specwise.test")
    expect(parseV3ShareParams({ s: path.searchParams.get("s")! })).toEqual(value)
    expect(validateQuizDraft({ version: 1, profile: value, current: "budget", answers: {} })?.profile).toEqual(value)
  })
  it.each([
    { region: "XX", currency: "USD", budget: { ...profile().budget, currency: "USD" } },
    { region: "in", currency: "INR", budget: { ...profile().budget, currency: "INR" } },
    { region: "IN", currency: "USD", budget: { ...profile().budget, currency: "USD" } },
    { region: "IN", currency: "INR", budget: { ...profile().budget, currency: "USD" } },
    { region: "US", currency: "XX", budget: { ...profile().budget, currency: "XX" } },
  ])("rejects unsupported or inconsistent data at saved/share/draft boundaries", override => {
    const value = { ...profile(), ...override }
    expect(CanonicalProfileSchema.safeParse(value).success).toBe(false)
    const path = new URL(buildV3SharePath(value), "https://specwise.test")
    expect(parseV3ShareParams({ s: path.searchParams.get("s")! })).toBeNull()
    expect(validateQuizDraft({ version: 1, profile: value, current: "budget", answers: {} })).toBeNull()
  })
  it("still accepts a valid unfinished draft without choosing a workload", () => {
    expect(validateQuizDraft({ version: 1, profile: { ...profile(), workloads: [] }, current: "purpose", answers: {} })).not.toBeNull()
  })
})
