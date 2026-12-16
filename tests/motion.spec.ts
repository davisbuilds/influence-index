import { expect, test, type Page } from "@playwright/test";

type RecordedAnimation = { pseudo: string | null; duration: number; easing: string };

async function recordViewTransitions(page: Page) {
  await page.addInitScript(() => {
    const record = window as unknown as { viewTransitions: RecordedAnimation[][] };
    record.viewTransitions = [];
    const start = document.startViewTransition?.bind(document);
    if (!start) return;
    document.startViewTransition = ((...args: Parameters<typeof start>) => {
      const transition = start(...args);
      transition.ready.then(() => {
        record.viewTransitions.push(document.getAnimations().map((animation) => {
          const effect = animation.effect as KeyframeEffect;
          const timing = effect.getComputedTiming();
          return { pseudo: effect.pseudoElement, duration: Number(timing.duration), easing: String(effect.getKeyframes()[0]?.easing) };
        }));
      }, () => undefined);
      return transition;
    }) as typeof document.startViewTransition;
  });
}

async function openProfileFromDirectory(page: Page) {
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Search profiles" }).fill("paul graham");
  await page.locator("#directory .person-card").first().click();
  await expect(page.getByRole("heading", { name: "Paul Graham", level: 1 })).toBeVisible();
  return page.evaluate(() => (window as unknown as { viewTransitions: RecordedAnimation[][] }).viewTransitions.flat());
}

const portraitGroup = "::view-transition-group(portrait-paul-graham)";

test("a directory portrait morphs into the profile portrait with an ease-out curve", async ({ page }) => {
  await recordViewTransitions(page);
  const animations = await openProfileFromDirectory(page);
  const morph = animations.find(({ pseudo }) => pseudo === portraitGroup);
  expect(morph, `expected ${portraitGroup} among ${JSON.stringify(animations.map(({ pseudo }) => pseudo))}`).toBeDefined();
  expect(morph!.duration).toBeGreaterThanOrEqual(300);
  expect(morph!.duration).toBeLessThanOrEqual(450);
  expect(morph!.easing).toBe("cubic-bezier(0.2, 0.8, 0.2, 1)");
});

test("moving between profiles morphs only the chosen portrait without ghosting the others", async ({ page }) => {
  await recordViewTransitions(page);
  await page.goto("/people/paul-graham");
  const target = page.locator(".related .person-card").first();
  const slug = (await target.getAttribute("href"))!.split("/").at(-1)!;
  await target.click();
  await expect(page).toHaveURL(new RegExp(`/people/${slug}$`));
  await expect(page.locator(".profile-window")).toBeVisible();
  const animations = await page.evaluate(() => (window as unknown as { viewTransitions: RecordedAnimation[][] }).viewTransitions.flat());
  expect(animations.some(({ pseudo, duration }) => pseudo === `::view-transition-group(portrait-${slug})` && duration > 0)).toBe(true);
  const lingering = animations.filter(({ pseudo, duration }) => duration > 0 &&
    /^::view-transition-(old|new)\(portrait-/.test(pseudo ?? "") && !pseudo!.includes(`(portrait-${slug})`));
  expect(lingering).toEqual([]);
});

test("reduced motion removes the portrait morph and entrance movement", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await recordViewTransitions(page);
  const animations = await openProfileFromDirectory(page);
  expect(animations.filter(({ duration }) => duration > 0)).toEqual([]);
  await expect(page.locator(".profile-window")).toHaveCSS("animation-name", "none");
});

test("profile sources reveal through a top-anchored mask, not a fade", async ({ page }) => {
  await page.goto("/people/paul-graham");
  await page.getByText(/^Sources \d+$/).click();
  const sources = page.locator(".profile-sources .sources");
  await expect(sources).toBeVisible();
  await expect(sources).toHaveCSS("animation-name", "influence-mask-reveal");
  const frames = await sources.evaluate((element) => element.getAnimations().flatMap((animation) => (
    (animation.effect as KeyframeEffect).getKeyframes().map((frame) => ({ clip: String(frame.clipPath), opacity: frame.opacity }))
  )));
  expect(frames[0]?.clip).toMatch(/^inset\(0px 0px 100%( 0px)?\)$/);
  expect(frames.every(({ opacity }) => opacity === undefined)).toBe(true);
  await expect(sources).toHaveCSS("clip-path", "none", { timeout: 2_000 });
});

test("reduced motion shows profile sources without a reveal animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/people/paul-graham");
  await page.getByText(/^Sources \d+$/).click();
  const sources = page.locator(".profile-sources .sources");
  await expect(sources).toBeVisible();
  await expect(sources).toHaveCSS("animation-name", "none");
});
