import { test } from "@playwright/test";

// Writes a picture of each chapter, and of a transition, to be looked at.
// Not yet compared with a baseline: there is none until the look is agreed.
test("pictures of each chapter", async ({ page }, info) => {
  await page.goto("/?test");
  await page.waitForFunction(() => window.__intrinsic !== undefined);
  const chapters = await page.evaluate(() => window.__intrinsic!.chapters);
  const points = [...chapters.map((id) => ({ id, at: 2 })), { id: "lattice", at: 7.8 }];
  for (const { id, at } of points) {
    await page.evaluate(({ id, at }) => {
      const api = window.__intrinsic!;
      api.seek(api.chapterStart(id) + at);
      document.documentElement.style.scrollBehavior = "auto";
      const section = document.querySelector<HTMLElement>(`[data-chapter="${id}"]`)!;
      window.scrollTo(0, section.getBoundingClientRect().top + window.scrollY);
      api.seek(api.chapterStart(id) + at);
    }, { id, at });
    await page.screenshot({ path: `test-results/look/${info.project.name}-${id}-${at}.png` });
  }
});
