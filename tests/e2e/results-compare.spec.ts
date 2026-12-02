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
    await expect(page.getByRole("heading", { level: 1, name: "The short list." })).toBeVisible()
    await expect(page.getByText("Best match · #1 of 3")).toBeVisible()
    await expect(page.getByText("Runners-up")).toBeVisible()

    shouldHaveNoConsoleErrors(errors)
  })

  test("with no stored results it explains the state and links to the match", async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto("/results")
    await expect(
      page.getByRole("heading", { level: 2, name: "Nothing to match yet" })
    ).toBeVisible()
    await expect(page.getByRole("link", { name: "Start the match" })).toBeVisible()
    shouldHaveNoConsoleErrors(errors)
  })
})

test.describe("compare page", () => {
  test("empty state renders when no ids are selected", async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto("/compare")
    await expect(page.getByRole("heading", { level: 1, name: "Compare laptops" })).toBeVisible()
    await expect(page.getByRole("heading", { level: 2, name: "Nothing on the bench yet" })).toBeVisible()
    await expect(page.getByRole("link", { name: "Start the match" })).toBeVisible()
    await expect(page.getByRole("link", { name: "Browse the catalog" }).first()).toBeVisible()
    shouldHaveNoConsoleErrors(errors)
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