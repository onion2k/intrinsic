import { test, type Page } from "@playwright/test";
import { timeline } from "../../src/content/timeline";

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
          // Halfway through the hand-off out of the chapter, at the clock the hold had.
          const next = api.chapters.indexOf(id) + 1;
          if (next >= api.chapters.length) return false;
          api.seek(api.holdPosition(id) + 0.5);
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
  // Twenty-six chapters, two pictures each, on SwiftShader at a phone's slower pace: past 30 s.
  test.setTimeout(120000);
  await pictures(page, info.project.name);
});

test.describe("at 320 by 640", () => {
  test.use({ viewport: { width: 320, height: 640 } });
  test("pictures of each chapter", async ({ page }, info) => {
    await pictures(page, `narrow-${info.project.name}`);
  });
});

// Each hand-off at five points through it, one picture each and one sheet
// per hand-off, to be looked at. Named by the scenes' ids, as the hand-off's
// own file is (src/scenes/handoffs/<from>-<to>.glsl), after the project.
const HANDOFF_T = [0.1, 0.3, 0.5, 0.7, 0.9];

test("pictures of each hand-off", async ({ page, context }, info) => {
  // Twenty-five hand-offs at five points each: on the phone, past the two minutes twenty took.
  test.setTimeout(300000);
  await page.goto("/?test");
  await page.waitForFunction(() => window.__intrinsic !== undefined);
  await page.evaluate(() => document.fonts.ready);
  const chapters = await page.evaluate(() => window.__intrinsic!.chapters);
  const scenes = await page.evaluate(() => window.__intrinsic!.scenes);
  const sheetPage = await context.newPage();
  for (let i = 0; i + 1 < chapters.length; i++) {
    const from = chapters[i]!;
    const name = `${scenes[i]}-${scenes[i + 1]}`;
    for (const t of HANDOFF_T) {
      // Stepped a few frames off the whole beat first, so the beat's pulse is mid-fall, as a reader mostly sees it.
      await page.evaluate(({ from, t }) => {
        const api = window.__intrinsic!;
        api.seek(api.holdPosition(from));
        api.step(16);
        api.seekHandoff(from, t);
      }, { from, t });
      await page.screenshot({ path: `test-results/look/${info.project.name}-handoff-${name}-${t}.png` });
    }
    // The sheet: the five pictures side by side, composed in the page from the canvas.
    const sheet = await page.evaluate(({ from, ts }) => {
      const api = window.__intrinsic!;
      const canvas = document.querySelector<HTMLCanvasElement>("#stage")!;
      api.seek(api.holdPosition(from));
      api.step(16);
      const cellW = canvas.width > canvas.height ? 400 : 260;
      const cellH = Math.round((cellW * canvas.height) / canvas.width);
      const label = 22;
      const out = document.createElement("canvas");
      out.width = cellW * ts.length;
      out.height = cellH + label;
      const ctx = out.getContext("2d")!;
      ctx.fillStyle = "#888";
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.font = "14px sans-serif";
      ctx.textBaseline = "middle";
      ts.forEach((t, k) => {
        api.seekHandoff(from, t);
        api.measure(); // draws, and the canvas still holds it in this task
        ctx.drawImage(canvas, k * cellW, label, cellW, cellH);
        ctx.fillStyle = "#000";
        ctx.fillText(`t = ${t}`, k * cellW + 6, label / 2);
      });
      return { url: out.toDataURL("image/png"), width: out.width, height: out.height };
    }, { from, ts: HANDOFF_T });
    await sheetPage.setViewportSize({ width: sheet.width, height: sheet.height });
    await sheetPage.setContent(`<body style="margin:0"><img src="${sheet.url}" style="display:block"></body>`);
    await sheetPage.screenshot({ path: `test-results/look/${info.project.name}-sheet-${name}.png` });
  }
});

// The five holds side by side in chapter order, to be looked at: are neighbours close, and is each
// worth stopping on? Composed in the page from the canvas, through the test API.
test("sheet of the holds", async ({ page, context }, info) => {
  await page.goto("/?test");
  await page.waitForFunction(() => window.__intrinsic !== undefined);
  await page.evaluate(() => document.fonts.ready);
  const sheet = await page.evaluate(() => {
    const api = window.__intrinsic!;
    const canvas = document.querySelector<HTMLCanvasElement>("#stage")!;
    const ids = api.chapters;
    const cellW = canvas.width > canvas.height ? 400 : 200;
    const cellH = Math.round((cellW * canvas.height) / canvas.width);
    const label = 22;
    // Seven to a row: a strip of every chapter grew too wide to capture at 21.
    const across = 7;
    const rows = Math.ceil(ids.length / across);
    const out = document.createElement("canvas");
    out.width = cellW * Math.min(ids.length, across);
    out.height = (cellH + label) * rows;
    const ctx = out.getContext("2d")!;
    ctx.fillStyle = "#888";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.font = "14px sans-serif";
    ctx.textBaseline = "middle";
    ids.forEach((id, k) => {
      api.seek(api.holdPosition(id));
      api.step(16);
      api.measure();
      const x = (k % across) * cellW, y = Math.floor(k / across) * (cellH + label);
      ctx.drawImage(canvas, x, y + label, cellW, cellH);
      ctx.fillStyle = "#000";
      ctx.fillText(id, x + 6, y + label / 2);
    });
    return { url: out.toDataURL("image/png"), width: out.width, height: out.height };
  });
  const sheetPage = await context.newPage();
  await sheetPage.setViewportSize({ width: sheet.width, height: sheet.height });
  await sheetPage.setContent(`<body style="margin:0"><img src="${sheet.url}" style="display:block"></body>`);
  await sheetPage.screenshot({ path: `test-results/look/sheet-holds-${info.project.name}.png` });
});

// Each hand-off as a film, to be looked at: a real move (go(1), then step(1) until the
// film rests) from each hold, a PNG every second step (30 a second), with half a second of the
// hold either side. Stills could not show a warp or a seam, and a film can. The frames go in
// test-results/look/film-<project>-<from>-<to>/NNNN.png, named by the scenes' ids as the
// sheets are; scripts/films.sh joins them into mp4s, so this run needs no ffmpeg.
test.describe("hand-off films", () => {
  for (let i = 0; i + 1 < timeline.chapters.length; i++) {
    test(`hand-off film ${i}`, async ({ page }, info) => {
      test.setTimeout(900000);
      await page.goto("/?test");
      await page.waitForFunction(() => window.__intrinsic !== undefined);
      await page.evaluate(() => document.fonts.ready);
      const { from, scenes } = await page.evaluate((i) => ({ from: window.__intrinsic!.chapters[i]!, scenes: window.__intrinsic!.scenes }), i);
      const dir = `test-results/look/film-${info.project.name}-${scenes[i]}-${scenes[i + 1]}`;
      let n = 0;
      const shoot = () => page.screenshot({ path: `${dir}/${String(n++).padStart(4, "0")}.png` });
      await page.evaluate((from) => {
        const api = window.__intrinsic!;
        api.seek(api.holdPosition(from));
        api.step(16);
      }, from);
      // Half a second of the hold, then the move, every second step, then half a second of the next hold.
      for (let k = 0; k < 15; k++) {
        await shoot();
        await page.evaluate(() => window.__intrinsic!.step(2));
      }
      await page.evaluate(() => window.__intrinsic!.go(1));
      for (let guard = 0; guard < 1000; guard++) {
        await shoot();
        const travelling = await page.evaluate(() => (window.__intrinsic!.step(2), window.__intrinsic!.state().travelling));
        if (!travelling) break;
      }
      for (let k = 0; k < 15; k++) {
        await shoot();
        await page.evaluate(() => window.__intrinsic!.step(2));
      }
    });
  }
});
