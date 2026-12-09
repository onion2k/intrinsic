import { test, type Page } from "@playwright/test";

// Writes a picture of each chapter at its hold and halfway through its
// transition, to be looked at. Not yet compared with a baseline: there is
// none until the look is agreed.
async function pictures(page: Page, name: string) {
  await page.goto("/?test");
  await page.waitForFunction(() => window.__intrinsic !== undefined);
  await page.evaluate(() => document.fonts.ready);
  const chapters = await page.evaluate(() => window.__intrinsic!.chapters);
  for (const id of chapters) {
    for (const when of ["hold", "mid"] as const) {
      const ok = await page.evaluate(
        ({ id, when }) => {
          const api = window.__intrinsic!;
          // A hold rests on a beat, so the clock is stepped 16 frames to catch the pulse
          // mid-beat, as a reader mostly sees it.
          if (when === "hold") return api.seek(api.holdPosition(id)), api.step(16), true;
          // Halfway through the transition: the last beats of the chapter.
          const next = api.chapters.indexOf(id) + 1;
          if (next >= api.chapters.length) return false;
          const end = api.chapterStart(api.chapters[next]!);
          api.seek(end - 2 * (60 / 112));
          return true;
        },
        { id, when },
      );
      if (!ok) continue;
      await page.screenshot({ path: `test-results/look/${name}-${id}-${when}.png` });
    }
  }
}

test("pictures of each chapter", async ({ page }, info) => {
  await pictures(page, info.project.name);
});

test.describe("at 320 by 640", () => {
  test.use({ viewport: { width: 320, height: 640 } });
  test("pictures of each chapter", async ({ page }, info) => {
    await pictures(page, `narrow-${info.project.name}`);
  });
});
