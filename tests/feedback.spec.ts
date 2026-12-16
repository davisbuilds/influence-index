import { expect, test, type Page } from "@playwright/test";

async function delayComparisons(page: Page, milliseconds: number) {
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => { release = resolve; });
  await page.route(/\/compare\?/, async (route) => {
    await Promise.race([released, new Promise((resolve) => setTimeout(resolve, milliseconds))]);
    await route.continue();
  });
  return release;
}

test("a slow comparison marks the current one as stale until the new profile arrives", async ({ page }) => {
  await page.goto("/compare?left=paul-graham&right=steve-jobs");
  const grid = page.locator(".compare-content");
  await expect(grid).toHaveCSS("opacity", "1");
  const release = await delayComparisons(page, 10_000);

  await page.getByRole("combobox", { name: "Profile B", exact: true }).selectOption("sam-walton");
  await expect(page.getByRole("status")).toHaveText("Loading comparison…");
  await expect(page.getByRole("status")).toHaveCSS("opacity", "1");
  expect(await page.getByRole("status").evaluate((element) => element.closest('[aria-busy="true"]'))).toBeNull();
  await expect(grid).toHaveAttribute("aria-busy", "true");
  await expect(grid).toHaveCSS("transition-delay", /^0\.1\d*s$/);
  await expect.poll(async () => Number(await grid.evaluate((element) => getComputedStyle(element).opacity))).toBeLessThan(0.6);
  await expect(page.getByRole("heading", { name: "Steve Jobs", level: 2 })).toBeVisible();

  release();
  await expect(page.getByRole("heading", { name: "Sam Walton", level: 2 })).toBeVisible();
  await expect(grid).not.toHaveAttribute("aria-busy", "true");
  await expect(grid).toHaveCSS("opacity", "1");
  await expect(page.getByRole("status")).toHaveText("");
});

test("reduced motion dims a slow comparison after the same delay without fading", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/compare?left=paul-graham&right=steve-jobs");
  const grid = page.locator(".compare-content");
  const release = await delayComparisons(page, 10_000);
  await page.getByRole("combobox", { name: "Profile B", exact: true }).selectOption("sam-walton");
  await expect(grid).toHaveAttribute("aria-busy", "true");
  await expect(grid).toHaveCSS("transition-duration", "0s");
  await expect(grid).toHaveCSS("transition-delay", /^0\.1\d*s$/);
  await expect.poll(async () => Number(await grid.evaluate((element) => getComputedStyle(element).opacity))).toBeLessThan(0.6);
  release();
  await expect(page.getByRole("heading", { name: "Sam Walton", level: 2 })).toBeVisible();
});
