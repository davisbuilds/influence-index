import { expect, test, type Page } from "@playwright/test";

const routes = ["/", "/people/paul-graham", "/compare", "/timeline", "/themes", "/themes/designing-for-participants", "/about"];

async function undersizedControls(page: Page) {
  return page.evaluate(() => [...document.querySelectorAll<HTMLElement>("a, button, select, input, summary")]
    .filter((element) => element.offsetParent !== null && !element.closest("p, figcaption, blockquote, .skip"))
    .map((element) => {
      const target = element.closest("label.search") ?? element;
      const { width, height } = target.getBoundingClientRect();
      const name = (element.getAttribute("aria-label") ?? element.textContent ?? element.tagName).trim().slice(0, 40);
      return { control: `${element.tagName.toLowerCase()} "${name}"`, width: Math.round(width), height: Math.round(height) };
    })
    .filter(({ width, height }) => width < 44 || height < 44));
}

test.describe("on a touch screen", () => {
  test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });

  test("standalone controls give at least a 44px touch target", async ({ page }) => {
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    for (const route of routes) {
      await page.goto(route);
      if (route.startsWith("/people/")) await page.getByText(/^Sources \d+$/).click();
      expect(await undersizedControls(page), `undersized controls at ${route}`).toEqual([]);
    }
  });

  test("larger targets keep archive pages within a narrow viewport", async ({ page }) => {
    for (const route of routes) {
      await page.goto(route);
      const size = await page.evaluate(() => ({
        content: document.documentElement.scrollWidth,
        viewport: document.documentElement.clientWidth,
      }));
      expect(size.content, `horizontal overflow at ${route}`).toBeLessThanOrEqual(size.viewport);
    }
  });
});

test("a fine pointer keeps the compact desktop controls", async ({ page }) => {
  await page.goto("/");
  expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(false);
  const filter = await page.getByRole("button", { name: /^Capital / }).boundingBox();
  expect(filter!.height).toBeLessThan(44);
});
