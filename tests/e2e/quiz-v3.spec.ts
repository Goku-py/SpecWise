import { test, expect, type Page } from "@playwright/test";
import type { CanonicalProfile } from "../../src/lib/recommend/v3/types";
import { buildV3SharePath } from "../../src/lib/share";
import { quickToProfile } from "../../src/lib/recommend/v3/quiz";
import { collectConsoleErrors, shouldHaveNoConsoleErrors } from "./helpers";

// API responses are fixtures: these interaction tests never mutate the DB or
// depend on retailer availability. Real engine contracts have unit/API tests.
function resultFixture(profile: CanonicalProfile) {
  return {
    schemaVersion: "v3", scoringVersion: "v3.1", weightsVersion: "v3.1",
    region: profile.region, currency: profile.currency, relaxed: false,
    exhausted: false, awaitingUser: false, relaxationLedger: [], contradictions: [], notes: [],
    items: Array.from({ length: 3 }, (_, i) => ({
      laptopId: `guided-fixture-${i}`, brand: "Fixture", model: `Everyday ${i + 1}`, variant: null,
      price: 800 + i * 50, currency: profile.currency, priceStale: false, priceMissing: false,
      scores: { overall: 90 - i, W: 0.85, C: 1, V: 0.6 }, confidence: "high",
      confidenceFactors: [], dataCompleteness: 1,
      strengths: [{ dim: "ram", evidence: "16 GB RAM" }], compromises: ["build"],
      missedPreferred: [], whyAbove: null, capabilities: { ram: 0.8 },
      specs: { ramGB: 16, storageGB: 512, os: "windows", weightKg: 1.5, refreshHz: 60 },
    })),
  };
}
async function next(page: Page, name = "Continue") {
  await page.getByRole("button", { name, exact: true }).click();
}
async function start(page: Page, purpose = "Study, work & everyday life") {
  await page.goto("/quiz");
  await expect(page.getByRole("heading", { name: "Where are you shopping?" })).toBeVisible();
  await page.getByRole("button", { name: "United States USD", exact: true }).click();
  await next(page);
  await page.getByRole("button", { name: new RegExp(`^${purpose.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`) }).click();
  await next(page);
  await page.getByRole("button", { name: "I'm still deciding Keep the budget open for now.", exact: true }).click();
  await next(page);
  await next(page, "Nothing else");
}
async function toExpertChoice(page: Page, gaming = false) {
  if (gaming) {
    await page.getByRole("button", { name: "A bit of both / not sure Keep the recommendation balanced.", exact: true }).click();
    await next(page);
  }
  await next(page, "Keep it balanced");
  await next(page); // open OS selection defaults to unknown, never to "No"
  await expect(page.getByRole("heading", { name: "Want to add any exact specifications?" })).toBeVisible();
}
async function toReview(page: Page) {
  await page.getByRole("button", { name: /^I'm ready for my shortlist\b/ }).click();
  await next(page, "Review my answers");
  await expect(page.getByRole("heading", { name: "Your next laptop, in a few words." })).toBeVisible();
}

test.describe("guided adaptive quiz", () => {
  test("everyday answers submit the canonical profile and open results", async ({ page }) => {
    const errors = collectConsoleErrors(page);
    let posted: CanonicalProfile | undefined;
    await page.route("**/api/quiz", async (route) => {
      const body = route.request().postDataJSON();
      expect(body.schemaVersion).toBe("v3");
      posted = body.profile;
      await route.fulfill({ json: resultFixture(body.profile) });
    });
    await start(page);
    await expect(page.getByRole("heading", { name: "What would make it feel right?" })).toBeVisible();
    await page.getByRole("button", { name: /^Easy to carry every day/ }).click();
    await page.getByRole("button", { name: /^More time away from a charger/ }).click();
    await next(page);
    await page.getByRole("button", { name: "Windows I need a Windows laptop.", exact: true }).click();
    await next(page);
    await toReview(page);
    await page.getByRole("button", { name: "Find my matches", exact: true }).click();
    await expect(page).toHaveURL(/\/results/);
    await expect(page.getByRole("heading", { name: "A shortlist that makes sense." })).toBeVisible();
    expect(posted?.workloads).toEqual([{ id: "study-office", importance: "primary", subprofile: null }]);
    expect(posted?.priorities).toEqual(["carry", "battery"]);
    expect(posted?.requirements).toEqual(expect.arrayContaining([expect.objectContaining({ id: "os", kind: "hard", min: "windows" })]));
    shouldHaveNoConsoleErrors(errors);
  });

  test("draft survives refresh and browser back restores the relevant question", async ({ page }) => {
    await start(page, "Gaming");
    await page.getByRole("button", { name: /^Story, worlds & rich visuals/ }).click();
    await next(page);
    await page.getByRole("button", { name: /^Easy to carry every day/ }).click();
    await page.reload();
    await expect(page.getByText("Your unfinished quiz is ready to continue.")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Easy to carry every day/ })).toHaveAttribute("aria-pressed", "true");
    await page.goBack();
    await expect(page.getByRole("heading", { name: "What kind of games do you play?" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Story, worlds & rich visuals/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { name: "What kind of games do you play?" })).toBeFocused();
  });

  test("optional VRAM strength switches from required back to preferred", async ({ page }) => {
    let posted: CanonicalProfile | undefined;
    await page.route("**/api/quiz", async (route) => {
      posted = route.request().postDataJSON().profile;
      await route.fulfill({ json: resultFixture(posted!) });
    });
    await start(page, "Gaming");
    await toExpertChoice(page, true);
    await page.getByRole("button", { name: /^I know my specifications/ }).click();
    await next(page);
    await next(page); // memory unknown
    await next(page); // storage unknown
    await next(page); // GPU unknown
    await page.getByRole("button", { name: "8 GB VRAM", exact: true }).click();
    await page.getByRole("button", { name: /^Required Filter/ }).click();
    await page.getByRole("button", { name: /^Would be nice Flag/ }).click();
    await expect(page.getByRole("button", { name: /^Would be nice Flag/ })).toHaveAttribute("aria-pressed", "true");
    await next(page); // refresh
    await next(page); // condition
    await next(page); // review
    await page.getByRole("button", { name: "Find my matches", exact: true }).click();
    await expect(page).toHaveURL(/\/results/);
    expect(posted?.requirements.filter((r) => r.id === "vram")).toEqual([expect.objectContaining({ kind: "target", target: 8, userMust: false })]);
  });

  test("region edits require a new local budget and invalid numbers cannot advance", async ({ page }) => {
    await start(page);
    await toExpertChoice(page);
    await toReview(page);
    await page.getByRole("button", { name: "Edit shopping in", exact: true }).click();
    await page.getByRole("button", { name: "India INR", exact: true }).click();
    await expect(page.getByText(/Please confirm a new budget/)).toBeVisible();
    await next(page);
    await next(page);
    await expect(page.getByRole("button", { name: /^₹40,000/ })).toBeVisible();
    await next(page);
    await expect(page.getByRole("region", { name: "Guided laptop quiz" }).getByRole("alert")).toContainText("Choose a budget");
    await page.getByRole("button", { name: "Enter my own budget", exact: true }).click();
    await page.getByLabel("Maximum budget (INR)").fill("-1");
    await next(page);
    await expect(page.getByRole("heading", { name: "What's your comfortable maximum?" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Guided laptop quiz" }).getByRole("alert").first()).toContainText("between 0 and 10,000,000");
    await page.getByLabel("Maximum budget (INR)").fill("65000");
    await next(page);
    await expect(page.getByRole("heading", { name: "Anything else you'll use it for?" })).toBeVisible();
  });

  test("valid shared profiles remain editable and persist subsequent changes", async ({ page }) => {
    const profile = quickToProfile({ workloads: [{ id: "dev", importance: "primary" }], region: "IN", currency: "INR", budgetMax: 80000, ramGB: 32, ramMust: true });
    await page.goto(buildV3SharePath(profile));
    await next(page);
    await expect(page.getByRole("button", { name: /^Coding & development/ })).toHaveAttribute("aria-pressed", "true");
    await next(page);
    await page.getByRole("button", { name: "Enter my own budget", exact: true }).click();
    await page.getByLabel("Maximum budget (INR)").fill("95000");
    await page.reload();
    await expect(page.getByLabel("Maximum budget (INR)")).toHaveValue("95000");
    const draft = await page.evaluate(() => JSON.parse(localStorage.getItem("specwise-guided-draft")!).data);
    expect(draft.profile.requirements).toEqual(expect.arrayContaining([expect.objectContaining({ id: "ram", kind: "hard", target: 32 })]));
  });

  test("failed requests keep answers available and allow retry", async ({ page }) => {
    let fail = true;
    await page.route("**/api/quiz", async (route) => {
      if (fail) await route.fulfill({ status: 503, json: { error: "The catalog is temporarily unavailable. Please try again." } });
      else await route.fulfill({ json: resultFixture(route.request().postDataJSON().profile) });
    });
    await start(page);
    await toExpertChoice(page);
    await toReview(page);
    await page.getByRole("button", { name: "Find my matches", exact: true }).click();
    await expect(page.getByRole("region", { name: "Guided laptop quiz" }).getByRole("alert")).toContainText("temporarily unavailable");
    fail = false;
    await page.getByRole("button", { name: "Find my matches", exact: true }).click();
    await expect(page).toHaveURL(/\/results/);
  });

  test("layouts fit mobile and desktop, both themes and reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const theme of ["light", "dark"]) {
      for (const width of [360, 768, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto("/quiz");
        await page.evaluate((value) => { document.documentElement.dataset.theme = value; document.documentElement.classList.toggle("dark", value === "dark"); }, theme);
        await expect(page.getByRole("heading", { name: "Where are you shopping?" })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        await page.screenshot({ path: test.info().outputPath(`quiz-${theme}-${width}.png`), fullPage: true });
      }
    }
  });
});
