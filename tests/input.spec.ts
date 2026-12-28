import { expect, test } from "@playwright/test";

test("directory search ignores punctuation, apostrophe style, and spacing", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("searchbox", { name: "Search profiles" });
  const cards = page.locator("#directory .person-card");
  for (const query of ["Paul Graham,", "graham-paul", "  PAUL   graham. "]) {
    await search.fill(query);
    await expect(cards, query).toHaveCount(1);
    await expect(cards.first()).toContainText("Paul Graham");
  }
  await search.fill("wright-brothers");
  await expect(cards.first()).toContainText("Wright");
  await search.fill("thorp’s");
  const curly = await cards.count();
  expect(curly).toBeGreaterThan(0);
  await search.fill("thorp's");
  await expect(cards).toHaveCount(curly);
});

test("directory search matches the start of words, not letters inside them", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("searchbox", { name: "Search profiles" });
  const cards = page.locator("#directory .person-card");
  await search.fill("AI");
  await expect(cards.filter({ hasText: "Sam Altman" })).toHaveCount(1);
  await expect(cards.filter({ hasText: "Socrates" })).toHaveCount(0);
  await search.fill("herac");
  await expect(cards).toHaveCount(1);
  for (const query of ["JP Morgan", "J.P. Morgan", "J P Morgan"]) {
    await search.fill(query);
    await expect(cards, query).toHaveCount(1);
  }
});

test("an empty directory result names the search and field that produced it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Search profiles" }).fill("zzqx");
  await page.getByRole("button", { name: /^Philosophy / }).click();
  await expect(page.getByRole("heading", { name: "No profiles found" })).toBeVisible();
  await expect(page.locator("#directory .empty p")).toHaveText("Nothing matches “zzqx” in Philosophy. Try a broader search or choose another field.");
});

test("comparison links tolerate slug case and spacing and settle on the canonical URL", async ({ page }) => {
  await page.goto("/compare?left=Paul-Graham&right=%20STEVE-JOBS%20");
  await expect(page).toHaveURL(/\/compare\?left=paul-graham&right=steve-jobs$/);
  await expect(page.getByRole("combobox", { name: "Profile A", exact: true })).toHaveValue("paul-graham");
  await expect(page.getByRole("combobox", { name: "Profile B", exact: true })).toHaveValue("steve-jobs");
  await expect(page.locator(".compare-notice")).toHaveCount(0);
});

test("an unknown comparison profile says what was not found and what is shown instead", async ({ page }) => {
  await page.goto("/compare?left=stev-jobs&right=paul-graham");
  await expect(page.getByRole("combobox", { name: "Profile A", exact: true })).toHaveValue("sol-price");
  await expect(page.locator(".compare-notice")).toHaveText("Profile A “stev-jobs” is not in the archive, so Sol Price is shown instead.");
  await page.goto("/compare?left=paul-graham&right=steve-jobs&right=sam-walton");
  await expect(page.locator(".compare-notice")).toHaveText("Profile B was given more than once, so Sam Walton is shown instead.");
});
