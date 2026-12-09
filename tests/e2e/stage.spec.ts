import { expect, test, type Page } from "@playwright/test";
import { frame, press, swipe, wheel } from "./input";

const state = (page: Page) => page.evaluate(() => window.__intrinsic!.state());
const settle = (page: Page) => page.evaluate(() => window.__intrinsic!.step(150));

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

test("a transition shows both scenes", async ({ page }) => {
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
  expect(s.during.aberration).toBeGreaterThan(0.25);
  expect(s.after.aberration).toBe(1);
});

// Criterion 7: the first two chapters are pure black and white, on every
// beat and just after it. Lattice is stepped to its transition, where its
// aberration begins to rise towards orbit's.
test("arrival and lattice stay black and white through every beat", async ({ page }) => {
  await open(page);
  const samples = await page.evaluate(() => {
    const api = window.__intrinsic!;
    const spb = (api.chapterStart("lattice") - api.chapterStart("arrival")) / 16;
    const out: { id: string; beat: number; off: number; chroma: number }[] = [];
    for (const [id, beats] of [["arrival", 16], ["lattice", 12]] as const) {
      for (let beat = 0; beat < beats; beat++) {
        for (const off of [0, 0.05]) {
          api.seek(api.chapterStart(id) + beat * spb + off);
          out.push({ id, beat, off, chroma: api.measure()!.chroma });
        }
      }
    }
    // Then the clock alone, with the playhead resting on each hold: 18 beats' worth, a beat at a time.
    for (const id of ["arrival", "lattice"]) {
      api.seek(api.holdPosition(id));
      for (let beat = 0; beat < 18; beat++) {
        api.step(Math.round(spb * 60));
        out.push({ id: `${id} (clock)`, beat, off: 0, chroma: api.measure()!.chroma });
      }
    }
    return out;
  });
  expect(samples.length).toBeGreaterThanOrEqual(64);
  for (const s of samples) expect(s.chroma, `${s.id} beat ${s.beat} +${s.off}`).toBeLessThanOrEqual(0.02);
});

// Criterion 8: at turn, on a beat of the ambient clock (the playhead rests
// on a hold), colour sits at edges, not across fields.
test("turn splits colour at edges on the beat", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const api = window.__intrinsic!;
    api.seek(api.holdPosition("turn"));
    for (let i = 0; i < 100 && !(api.state().beatPhase < 0.04); i++) api.step();
    return { beatPhase: api.state().beatPhase, ...api.measure()! };
  });
  expect(r.beatPhase).toBeLessThan(0.04);
  expect(r.chroma).toBeGreaterThan(0.2);
  expect(r.chromaticShare).toBeLessThan(0.2);
});

// With the clock stepped off the beat, the kick falls away at turn.
test("the kick follows the clock, not the playhead", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const api = window.__intrinsic!;
    api.seek(api.holdPosition("turn"));
    const phase0 = api.state().beatPhase;
    api.step(16);
    return { phase0, phase1: api.state().beatPhase };
  });
  expect(r.phase1).not.toBeCloseTo(r.phase0, 1);
});

// Criterion 9: at each hold the words change the picture, and the halo
// leaves the text block mostly paper.
test("at every hold the words are drawn, and the block is mostly paper", async ({ page }) => {
  await open(page);
  const chapters = await page.evaluate(() => window.__intrinsic!.chapters);
  for (const id of chapters) {
    const r = await page.evaluate((id) => {
      const api = window.__intrinsic!;
      api.seek(api.holdPosition(id));
      const rect = api.wordsRect(id);
      const on = api.measureRect(rect)!;
      api.setGlyphs(false);
      const off = api.measureRect(rect)!;
      api.setGlyphs(true);
      return { rect, on, off };
    }, id);
    expect(r.rect.width, `${id} rect width`).toBeGreaterThan(40);
    expect(r.rect.height, `${id} rect height`).toBeGreaterThan(20);
    // Not the means: the halo takes about as much ink as the glyphs add. Only
    // the glyphs differ between these frames (the halo and the bend stay), so
    // the share of sampled points that flip says whether the glyphs were drawn.
    // Measured 2026-12-09: 0.023 to 0.121 across chapters, desk and phone, the
    // short texts lowest; exactly 0 everywhere with the glyph flip removed. So
    // 0.01 (3 of 256 points) sits between the two.
    const changed = r.on.values.filter((v: number, i: number) => Math.abs(v - r.off.values[i]!) > 0.5).length / r.on.values.length;
    expect(changed, `${id} share of points changed by the glyphs`).toBeGreaterThan(0.01);
    expect(r.on.mean, `${id} ink inside the text block`).toBeLessThan(0.35);
  }
});

// The words are laid out inside the stage, never under the rail: at 320px
// the rail once covered the end of each line.
test("every chapter's words sit clear of the rail", async ({ page }) => {
  await open(page);
  for (const size of [page.viewportSize()!, { width: 320, height: 640 }]) {
    await page.setViewportSize(size);
    const r = await page.evaluate(async () => {
      await new Promise((done) => requestAnimationFrame(done));
      const api = window.__intrinsic!;
      api.rebuildWords();
      const rail = document.querySelector(".rail")!.getBoundingClientRect();
      return { railLeft: rail.left, rects: api.chapters.map((id) => ({ id, rect: api.wordsRect(id) })) };
    });
    for (const { id, rect } of r.rects) {
      expect(rect.x + rect.width, `${id} at ${size.width}px, right edge against the rail`).toBeLessThanOrEqual(r.railLeft);
    }
  }
});

// Criterion 10: the words come from the page, said once.
test("changing a section's heading changes the picture", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const api = window.__intrinsic!;
    api.seek(api.holdPosition("lattice"));
    const rect = api.wordsRect("lattice");
    const before = api.measureRect(rect)!;
    document.querySelector('[data-chapter="lattice"] h2')!.textContent = "MMMM WWWW MMMM";
    api.rebuildWords();
    const after = api.measureRect(rect)!;
    return { before, after };
  });
  expect([r.after.mean, r.after.spread]).not.toEqual([r.before.mean, r.before.spread]);
});

test("the page's sections and the timeline's chapters are the same list", async ({ page }) => {
  await open(page);
  const sections = await page.locator("[data-chapter]").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.chapter));
  const chapters = await page.evaluate(() => window.__intrinsic!.chapters);
  expect(sections).toEqual(chapters);
});

// Input, criteria 1 to 6. The page is paused and stepped, never waited on:
// real wheel and key events go in, the director is stepped to the end of
// the travel (TRAVEL is 144 fixed steps; 150 is past it), and the state is
// read back. After an event, one frame is awaited so the page has handled it.
test("criterion 1: wheel and keys never scroll the document", async ({ page }) => {
  await open(page);
  await wheel(page, 100);
  await settle(page);
  await press(page, "ArrowDown");
  await press(page, "PageDown");
  await press(page, "Space");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  // Not trivially: the film moved.
  expect((await state(page)).hold).not.toBe("arrival");
});

test("criterion 2: one wheel gesture moves one chapter, and the rest is ignored", async ({ page }) => {
  await open(page);
  await wheel(page, 30);
  expect((await state(page)).hold, "30 px is under the threshold").toBe("arrival");
  await wheel(page, 100);
  expect(await state(page)).toMatchObject({ hold: "lattice", travelling: true });
  await wheel(page, 100);
  expect((await state(page)).hold, "locked out while travelling").toBe("lattice");
  await settle(page);
  await wheel(page, 100);
  expect((await state(page)).hold, "inside the quiet window after the last wheel event").toBe("lattice");
  // The one wait in this file: the quiet window is wall-clock (performance.now()), so it cannot be stepped.
  await page.waitForTimeout(250);
  await wheel(page, 100);
  expect((await state(page)).hold).toBe("orbit");
  await settle(page);
  await page.waitForTimeout(250);
  await wheel(page, -100);
  expect((await state(page)).hold, "a wheel up goes back").toBe("lattice");
});

test("criterion 3: the keys and the swipe move", async ({ page }) => {
  await open(page);
  const expectations: [string, string][] = [
    ["ArrowDown", "lattice"],
    ["PageDown", "orbit"],
    ["Space", "turn"],
    ["Shift+Space", "orbit"],
    ["ArrowUp", "lattice"],
    ["PageUp", "arrival"],
    ["End", "rest"],
    ["Home", "arrival"],
  ];
  for (const [key, hold] of expectations) {
    await press(page, key);
    expect((await state(page)).hold, key).toBe(hold);
    await settle(page);
  }
  await swipe(page, 500, 480);
  expect((await state(page)).hold, "a swipe of 20 px is too short").toBe("arrival");
  await swipe(page, 500, 420);
  expect((await state(page)).hold, "a swipe up goes forward").toBe("lattice");
  await settle(page);
  await swipe(page, 400, 480);
  expect((await state(page)).hold, "a swipe down goes back").toBe("arrival");
});

test("criterion 4: a move takes 2.4 s, eased, and lands exactly", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const api = window.__intrinsic!;
    const from = api.holdPosition("arrival");
    const to = api.holdPosition("lattice");
    api.go(1);
    api.step(1);
    const first = api.state().position;
    api.step(71);
    const half = api.state().position;
    api.step(71);
    const late = api.state();
    api.step(1);
    return { from, to, first, half, late, end: api.state() };
  });
  // Eased in: the first step is far below a linear 1/144 of the way.
  expect((r.first - r.from) / (r.to - r.from)).toBeLessThan(0.001);
  expect((r.half - r.from) / (r.to - r.from)).toBeCloseTo(0.5, 2);
  expect(r.late.travelling, "143 steps is not yet 2.4 s").toBe(true);
  expect(r.end.travelling).toBe(false);
  expect(r.end.position).toBe(r.to);
});

test.describe("criterion 4, with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("a move lands at once", async ({ page }) => {
    await open(page);
    await wheel(page, 100);
    const s = await page.evaluate(() => {
      const api = window.__intrinsic!;
      const at = api.state();
      api.step(60);
      return { at, clock: api.state().clock, to: api.holdPosition("lattice") };
    });
    expect(s.at).toMatchObject({ hold: "lattice", travelling: false, mix: 0, position: s.to });
    expect(s.clock).toBe(0);
  });
});

test("criterion 5: the rail reaches every chapter, and the live region names it", async ({ page }) => {
  await open(page);
  const rail = page.getByRole("navigation", { name: "Chapters" });
  const buttons = rail.getByRole("button");
  await expect(buttons).toHaveCount(5);
  const labels = await buttons.evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  const headings = await page.locator("[data-chapter] :is(h1, h2)").evaluateAll((els) => els.map((e) => e.textContent));
  expect(labels).toEqual(headings);
  for (const b of await buttons.all()) {
    const box = (await b.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  const current = () => rail.locator('[aria-current="step"]').evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  expect(await current()).toEqual(["Intrinsic"]);
  await expect(page.locator(".announce")).toHaveText("Intrinsic, chapter 1 of 5");

  // The keyboard: Tab to the third button and press Enter.
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  await press(page, "Enter");
  expect((await state(page)).hold).toBe("orbit");
  expect(await current(), "the rail follows arrival, not the request").toEqual(["Intrinsic"]);
  await settle(page);
  expect(await current()).toEqual(["Orbit"]);
  await expect(page.locator(".announce")).toHaveText("Orbit, chapter 3 of 5");

  // Space on a focused button presses it: it must not also move the film.
  await press(page, "Space");
  await settle(page);
  expect((await state(page)).hold).toBe("orbit");

  // A click.
  await buttons.nth(3).click();
  await frame(page);
  await settle(page);
  expect((await state(page)).hold).toBe("turn");
  expect(await current()).toEqual(["Turn"]);
  await expect(page.locator(".announce")).toHaveText("Turn, chapter 4 of 5");
});

test("criterion 6: the hash follows arrival, and a hash opens the film there", async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => location.hash)).toBe("#arrival");
  await press(page, "ArrowDown");
  expect(await page.evaluate(() => location.hash), "not until it arrives").toBe("#arrival");
  await settle(page);
  expect(await page.evaluate(() => location.hash)).toBe("#lattice");

  // A hash changed from outside moves the film; an unknown one is ignored.
  await page.evaluate(() => new Promise<void>((r) => {
    addEventListener("hashchange", () => r(), { once: true });
    location.hash = "#orbit";
  }));
  await settle(page);
  expect((await state(page)).hold).toBe("orbit");
  await page.evaluate(() => new Promise<void>((r) => {
    addEventListener("hashchange", () => r(), { once: true });
    location.hash = "#nowhere";
  }));
  await frame(page);
  expect((await state(page)).hold).toBe("orbit");

  // Another document each time: a goto that changes only the hash is a hashchange, not a load.
  await page.goto("about:blank");
  await page.goto("/?test#turn");
  await page.waitForFunction(() => window.__intrinsic !== undefined);
  expect(await state(page)).toMatchObject({ hold: "turn", travelling: false });
  expect((await state(page)).position).toBe(await page.evaluate(() => window.__intrinsic!.holdPosition("turn")));
  await expect(page.locator(".announce")).toHaveText("Turn, chapter 4 of 5");

  for (const bad of ["#nowhere", "#__proto__", "#%E0%A4%A"]) {
    await page.goto("about:blank");
    await page.goto(`/?test${bad}`);
    await page.waitForFunction(() => window.__intrinsic !== undefined);
    expect((await state(page)).hold, bad).toBe("arrival");
  }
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
    for (const card of await page.locator(".card").all()) await expect(card).toBeVisible();
    await expect(page.locator(".rail")).toHaveCount(0);
    // Criterion 11: the document scrolls natively.
    expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)).toBe(true);
    await page.mouse.move(100, 100);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  });
});
