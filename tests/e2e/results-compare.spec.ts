import { test, expect } from "@playwright/test"
import { collectConsoleErrors, shouldHaveNoConsoleErrors, seedV3Results } from "./helpers"

/**
 * Results (v3 DTO) + compare pages. Results hydrates the v3 DTO from
 * localStorage; compare hydrates its own legacy pool the same way, so seeding
 * BEFORE load asserts both the rendered content and zero console errors.
 */

test.describe("results page", () => {
  test("renders the top match and runners-up from seeded v3 DTO", async ({ page }) => {
    const errors = collectConsoleErrors(page)
    seedV3Results(page, 3)

    await page.goto("/results")
    await expect(page.getByRole("heading", { level: 1, name: "A shortlist that makes sense." })).toBeVisible()
    await expect(page.getByText("Best match · #1 of 3")).toBeVisible()
    await expect(page.getByRole("heading", { name: "Also worth a look" })).toBeVisible()
    await expect(page.getByRole("link", { name: "Compare your top 3 matches" })).toHaveAttribute("href", "/compare?ids=v3-seed-0,v3-seed-1,v3-seed-2")
    await expect(page.getByRole("heading", { name: "SeedBrand SeedModel 1" })).toBeVisible()
    await expect(page.getByRole("heading", { name: "SeedBrand SeedModel 2" })).toBeVisible()

    shouldHaveNoConsoleErrors(errors)
  })

  test("with no stored results it explains the state and links to the match", async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto("/results")
    await expect(
      page.getByRole("heading", { level: 1, name: "Nothing to match yet" })
    ).toBeVisible()
    await expect(page.getByRole("link", { name: "Start the match" })).toBeVisible()
    shouldHaveNoConsoleErrors(errors)
  })

  test("constraint conflicts offer editing without presenting an ineligible winner", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("specwise-v3-results", JSON.stringify({
      schemaVersion: "v3", scoringVersion: "v3.1", weightsVersion: "v3.1", region: "US", currency: "USD",
      relaxed: true, exhausted: true, awaitingUser: true, relaxationLedger: [], items: [], contradictions: [],
      notes: ["No laptop meets your required operating system."],
    })))
    await page.goto("/results")
    await expect(page.getByRole("heading", { name: "Let’s adjust your must-haves" })).toBeVisible()
    await expect(page.getByRole("link", { name: "Edit my requirements" })).toHaveAttribute("href", "/quiz")
    await expect(page.getByText("No laptop meets your required operating system.")).toBeVisible()
    await expect(page.getByText(/Best match/)).toHaveCount(0)
  })

  test("additional results remain available through progressive disclosure", async ({ page }) => {
    seedV3Results(page, 5)
    await page.goto("/results")
    const fourth = page.getByRole("heading", { name: "SeedBrand SeedModel 3" })
    await expect(fourth).not.toBeVisible()
    await page.getByText("Explore 2 more matches").click()
    await expect(fourth).toBeVisible()
  })

  test("legacy exhausted snapshots never present their fallback products as eligible matches", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("specwise-v3-results", JSON.stringify({
      schemaVersion: "v3", scoringVersion: "v3.1", weightsVersion: "v3.1", region: "US", currency: "USD",
      relaxed: true, exhausted: true, awaitingUser: false, relaxationLedger: [], contradictions: [], notes: [],
      items: [{ laptopId: "legacy-fallback", brand: "Legacy", model: "Ineligible laptop", variant: null,
        price: 1000, currency: "USD", priceStale: false, priceMissing: false, scores: { overall: 90, W: 0.9, C: 1, V: 0.5 },
        confidence: "high", confidenceFactors: [], dataCompleteness: 1, strengths: [], compromises: [], missedPreferred: [], whyAbove: null, capabilities: {}, specs: {} }],
    })))
    await page.goto("/results")
    await expect(page.getByRole("heading", { name: "Let’s adjust your must-haves" })).toBeVisible()
    await expect(page.getByText(/Best match/)).toHaveCount(0)
    await expect(page.getByRole("link", { name: "Explore this laptop" })).toHaveCount(0)
  })
})

test.describe("compare page", () => {
  test("empty state renders when no ids are selected", async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto("/compare")
    await expect(page.getByRole("heading", { level: 1, name: "Compare laptops" })).toBeVisible()
    await expect(page.getByRole("heading", { level: 2, name: "A clearer choice starts here" })).toBeVisible()
    await expect(page.getByRole("searchbox", { name: "Choose your comparison" })).toBeVisible()
    await expect(page.getByRole("link", { name: "Start the match" })).toBeVisible()
    await expect(page.getByRole("link", { name: "Browse the catalog" }).first()).toBeVisible()
    shouldHaveNoConsoleErrors(errors)
  })

  test("comparison search adds a selected product through the URL", async ({ page }) => {
    await page.route("**/api/laptops/search?**", route => route.fulfill({ json: { laptops: [{ id: "fixture-laptop", brand: "TestBrand", model: "Travel 14" }] } }))
    await page.goto("/compare")
    await page.getByRole("searchbox", { name: "Choose your comparison" }).fill("Travel")
    await expect(page.getByRole("link", { name: "TestBrand Travel 14" })).toHaveAttribute("href", "/compare?ids=fixture-laptop")
  })

  test("unknown ids render an honest not-listed state", async ({ page }) => {
    const errors = collectConsoleErrors(page)
    // Clearly-fake ids never resolve from the catalog, with or without a DB.
    await page.goto("/compare?ids=no-such-laptop-aaa,no-such-laptop-bbb")
    await expect(page.getByRole("heading", { level: 1, name: "Compare laptops" })).toBeVisible()
    await expect(page.getByText("Not listed: no-such-laptop-aaa, no-such-laptop-bbb")).toBeVisible()
    shouldHaveNoConsoleErrors(errors)
  })

  test("hydrates cleanly (regression: old hydration mismatch on first client render)", async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto("/compare")
    await expect(page.getByRole("heading", { level: 1, name: "Compare laptops" })).toBeVisible()
    await page.waitForTimeout(500) // let any hydration work finish
    shouldHaveNoConsoleErrors(errors)
  })
})
