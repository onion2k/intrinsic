import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?test");
  await page.waitForFunction(() => window.__intrinsic !== undefined);
  return errors;
};

test("every chapter draws a figure, not a blank", async ({ page }) => {
  const errors = await open(page);
  expect((await page.evaluate(() => window.__intrinsic!.state())).renderer).toBe("webgl2");
  const chapters = await page.evaluate(() => window.__intrinsic!.chapters);
  for (const id of chapters) {
    const result = await page.evaluate((id) => {
      const api = window.__intrinsic!;
      api.seek(api.chapterStart(id) + 2);
      return { state: api.state(), measure: api.measure() };
    }, id);
    expect(result.state.chapter).toBe(id);
    // A figure in black and white spreads brightness widely. A blank frame
    // spreads only by its grain, about 0.01, so 0.1 is far from either.
    expect(result.measure!.spread, `spread in ${id}`).toBeGreaterThan(0.1);
  }
  expect(errors).toEqual([]);
});

test("a transition shows both scenes, and colour arrives at the turn", async ({ page }) => {
  await open(page);
  const s = await page.evaluate(() => {
    const api = window.__intrinsic!;
    api.seek(api.chapterStart("turn") - 0.6);
    const during = api.state();
    api.seek(api.chapterStart("turn") + 1);
    return { during, after: api.state() };
  });
  expect(s.during.chapter).toBe("orbit");
  expect(s.during.next).toBe("turn");
  expect(s.during.mix).toBeGreaterThan(0);
  expect(s.during.colour).toBeGreaterThan(0);
  expect(s.after.colour).toBe(1);
});

test("the page's sections and the timeline's chapters are the same list", async ({ page }) => {
  await open(page);
  const sections = await page.locator("[data-chapter]").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.chapter));
  const chapters = await page.evaluate(() => window.__intrinsic!.chapters);
  expect(sections).toEqual(chapters);
});

test("scrolling to a chapter brings its scene", async ({ page }) => {
  await open(page);
  await page.locator('[data-chapter="orbit"]').evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + 10));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(r)));
  const state = await page.evaluate(() => {
    window.__intrinsic!.step(600);
    return window.__intrinsic!.state();
  });
  expect(state.chapter).toBe("orbit");
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("the clock stands still and the picture rests", async ({ page }) => {
    await open(page);
    const s = await page.evaluate(() => {
      window.__intrinsic!.step(120);
      return window.__intrinsic!.state();
    });
    expect(s.reducedMotion).toBe(true);
    expect(s.clock).toBe(0);
    expect(s.mix).toBe(0);
  });
});

test.describe("without script", () => {
  test.use({ javaScriptEnabled: false });
  test("the words are all there and the stage is not", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#stage")).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator(".card")).toHaveCount(5);
  });
});
