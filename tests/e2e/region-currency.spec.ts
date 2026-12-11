import { test, expect, type Page } from "@playwright/test"
import { collectConsoleErrors, shouldHaveNoConsoleErrors } from "./helpers"

// Requires a migrated QA catalog containing priced products in US and IN.
async function firstPricedDetailUrl(page: Page): Promise<string> {
  await page.goto("/laptops?priced=true")
  const link = page.locator('main article a[href^="/laptops/"]:not([href*="qa-test"])').first()
  await expect(link).toBeVisible()
  return (await link.getAttribute("href"))!
}
function picker(page: Page) { return page.getByRole("banner").getByRole("button", { name: "Select region", exact: true }) }
function offers(page: Page) { return page.getByRole("region", { name: "Prices & availability" }).getByRole("listitem") }
async function expectCurrency(page: Page, symbol: string, excluded: string) {
  const rows = offers(page)
  await expect(rows.first()).toBeVisible()
  for (const row of await rows.all()) {
    await expect(row).toContainText(symbol)
    await expect(row).not.toContainText(excluded)
  }
}

test.describe("regional detail pricing", () => {
  test("an IN cookie scopes every listed offer to INR", async ({ page, baseURL }) => {
    const errors = collectConsoleErrors(page)
    await page.context().addCookies([{ name: "region", value: "IN", url: baseURL! }])
    await page.goto(await firstPricedDetailUrl(page))
    await expect(picker(page)).toContainText("IN")
    await expectCurrency(page, "₹", "$")
    shouldHaveNoConsoleErrors(errors)
  })

  test("a US cookie scopes every listed offer to USD", async ({ page, baseURL }) => {
    const errors = collectConsoleErrors(page)
    await page.context().addCookies([{ name: "region", value: "US", url: baseURL! }])
    await page.goto(await firstPricedDetailUrl(page))
    await expect(picker(page)).toContainText("US")
    await expectCurrency(page, "$", "₹")
    shouldHaveNoConsoleErrors(errors)
  })

  test("header selection updates offer rows without leaving the product", async ({ page, baseURL }) => {
    const errors = collectConsoleErrors(page)
    await page.context().addCookies([{ name: "region", value: "US", url: baseURL! }])
    await page.goto(await firstPricedDetailUrl(page))
    const detailURL = page.url()
    await expectCurrency(page, "$", "₹")
    await picker(page).click()
    await page.getByRole("option", { name: /India/ }).click()
    await expect(picker(page)).toContainText("IN")
    await expectCurrency(page, "₹", "$")
    expect(page.url()).toBe(detailURL)
    await picker(page).click()
    await page.getByRole("option", { name: /United States/ }).click()
    await expect(picker(page)).toContainText("US")
    await expectCurrency(page, "$", "₹")
    shouldHaveNoConsoleErrors(errors)
  })
})

test("mobile navigation closes on Escape with focus restored, then follows Explore", async ({ page }) => {
  const errors = collectConsoleErrors(page)
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto("/quiz")
  const open = page.getByRole("button", { name: "Open menu", exact: true })
  await open.click()
  const menu = page.getByRole("navigation", { name: "Mobile navigation" })
  await expect(menu).toBeVisible()
  for (const label of ["Find my laptop", "Explore", "Compare", "How it works"]) await expect(menu.getByRole("link", { name: new RegExp(`^${label}`) })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(menu).toBeHidden()
  await expect(open).toBeFocused()
  await open.click()
  await menu.getByRole("link", { name: /^Explore/ }).click()
  await page.waitForURL(url => url.pathname === "/laptops")
  await expect(menu).toBeHidden()
  shouldHaveNoConsoleErrors(errors)
})
