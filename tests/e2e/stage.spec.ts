import { expect, test, type Page } from "@playwright/test";
import { timeline } from "../../src/content/timeline";
import { travelSteps } from "../../src/timeline/director";
import { SCRUB_WHEEL_PX } from "../../src/timeline/gesture";
import { driftBetween } from "../../src/gl/words";
import { frame, press, swipe, wheel } from "./input";

// Steps to move one chapter, and to land the longest move there is (Home or
// End, a jump of every chapter): from the director, never written down here.
const LAST = timeline.chapters.length - 1;
const ONE_MOVE = travelSteps(timeline, 0, 1);
const LONGEST_MOVE = Math.max(ONE_MOVE, travelSteps(timeline, 0, LAST));

// The plan's first criterion 2 threshold, P, kept as the record of why it was
// replaced (see M1 below, 2026-12-10, on the user's decision): P was the most a hand-off may change between two
// frames (1/60 s of film), as the share of the 16x16 sampled points whose
// brightness flips by more than 0.5. Measured 2026-12-09 on the parent
// commit's mask transitions, desk project, stepping the director's travel
// one step at a time (144 steps) and each hold's ambient motion for 144
// steps. Largest jump between consecutive frames while the travel is in a
// transition (mix > 0, 14 pairs; the 95th percentile of the whole 144-step
// travel in brackets, whose own max is 0.266, 0.195, 0.543, 0.566):
//   arrival>lattice (iris)    0.266 (0.211)
//   lattice>orbit (stripes)   0.188 (0.133)
//   orbit>turn (tiles)        0.543 (0.465)
//   turn>rest (iris)          0.566 (0.488)
// A hold's own ambient motion, 144 steps at rest:
//   arrival 0.0195 (0.0039)   lattice 0.0117 (0.0078)   orbit 0.0117 (0.0078)
//   turn 0.1055 (0.0820)      rest 0.0156 (0.0039)
// So P sits between the largest hold (turn, 0.1055) and the smallest
// transition (lattice>orbit, 0.1875): 0.15.
export const P = 0.15;
// P could not hold: the same measure of the new hand-offs through a real move
// (go(1), step(1)) read 0.25 to 0.82 a frame, and the plain scenes alone, outside
// any hand-off, read up to 0.49, because the move runs the film at about 3.5x.

const state = (page: Page) => page.evaluate(() => window.__intrinsic!.state());
// Past the longest move, so the film has landed. State only: a test reads its pictures with
// measure(), which draws, and a drawn step waits for its frame, which under load can outlast
// the wheel's 200 ms quiet window that criterion 2 times on the wall clock.
const settle = (page: Page) => page.evaluate((n) => window.__intrinsic!.step(n, false), LONGEST_MOVE + 2);

const open = async (page: Page, url = "/?test") => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url);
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
      api.seek(api.holdPosition(id));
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
    api.seek(api.holdPosition("turn") - 0.4);
    const during = api.state();
    api.seek(api.holdPosition("turn"));
    return { during, after: api.state() };
  });
  expect(s.during.chapter).toBe("slice");
  expect(s.during.next).toBe("turn");
  expect(s.during.mix).toBeCloseTo(0.6);
  expect(s.during.aberration).toBeGreaterThan(0.25);
  expect(s.after.aberration).toBe(0.6); // turn's own amount, set in src/content/timeline.ts
});

// Revision criterion 1, through the picture: a scene runs on the ambient
// clock alone, so at the same clock a chapter's own scene is the same picture
// wherever the playhead is. (Before, its time was the clock plus the
// position, and a move ran every scene at about 3.5 times its pace.)
test("a scene's picture depends on the clock, not on the position", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const api = window.__intrinsic!;
    api.step(40);
    const out: { id: string; differ: number }[] = [];
    for (const id of api.chapters) {
      const at = api.holdPosition(id);
      api.seekScene(id, at);
      const here = api.measure()!.values;
      api.seekScene(id, at + 0.5);
      const away = api.measure()!.values;
      out.push({ id, differ: here.filter((v, i) => Math.abs(v - away[i]!) > 0.5).length / here.length });
    }
    return out;
  });
  for (const p of r) expect(p.differ, `${p.id} at another position, same clock (all: ${JSON.stringify(r)})`).toBe(0);
});

// Revision criterion 2, through the page: one move from a hold is one
// hand-off. Every frame of go(1), stepped to rest, draws the chapter, or its
// hand-off into the next, or the next alone; t only rises; it lands exactly.
test("a move of one chapter is exactly one hand-off", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const api = window.__intrinsic!;
    const out: Record<string, { chapters: string[]; mixes: number[]; end: { position: number; chapter: string; next: string | null; travelling: boolean }; steps: number }> = {};
    for (let i = 0; i + 1 < api.chapters.length; i++) {
      const from = api.chapters[i]!;
      api.seek(api.holdPosition(from));
      api.go(1);
      const chapters: string[] = [], mixes: number[] = [];
      let steps = 0;
      while (api.state().travelling && steps < 2000) {
        // State only: about 1,030 pictures nobody reads would cost about 23 s.
        api.step(1, false);
        steps++;
        const s = api.state();
        chapters.push(`${s.chapter}>${s.next ?? ""}`);
        mixes.push(s.mix);
      }
      const e = api.state();
      out[from] = { chapters, mixes, end: { position: e.position, chapter: e.chapter, next: e.next, travelling: e.travelling }, steps };
    }
    return out;
  });
  const ids = timeline.chapters.map((c) => c.id);
  for (let i = 0; i + 1 < ids.length; i++) {
    const m = r[ids[i]!]!;
    const allowed = [`${ids[i]}>${ids[i + 1]}`, `${ids[i]}>`, `${ids[i + 1]}>`];
    expect(m.chapters.filter((c) => !allowed.includes(c)), `${ids[i]}: a frame other than the chapter, its hand-off or the next`).toEqual([]);
    expect(m.steps, `${ids[i]}: steps in a move of one chapter`).toBe(travelSteps(timeline, i, i + 1));
    const handed = m.mixes.slice(0, -1);
    for (let k = 1; k < handed.length; k++) expect(handed[k]!, `${ids[i]}: t only rises`).toBeGreaterThanOrEqual(handed[k - 1]!);
    expect(handed.at(-1)!, `${ids[i]}: t reaches the end`).toBeGreaterThan(0.99);
    expect(m.end, `${ids[i]}: lands on the next`).toEqual({ position: i + 1, chapter: ids[i + 1], next: null, travelling: false });
  }
});

// A step is done when its picture is. Drawing a test steps and never reads was left queued
// on the GPU and outlived the test: about 23 s of it after this file's 1,030-step move, which
// held up the next test's page load past its 30 s limit under the full check (2026-12-10).
// So, after 100 steps, reading the frame takes no longer than three reads at rest; with the
// drawing left queued it takes about 100 frames' worth.
test("a step leaves no drawing queued", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const api = window.__intrinsic!;
    const read = () => {
      const t = performance.now();
      api.measure();
      return performance.now() - t;
    };
    read();
    const rest = Math.max(read(), read(), read());
    for (let i = 0; i < 100; i++) api.step(1);
    const after = read();
    for (let i = 0; i < 100; i++) api.step(1, false);
    return { rest, after, afterStateOnly: read() };
  });
  expect(r.after, `a read after 100 steps took ${r.after.toFixed(0)} ms, at rest ${r.rest.toFixed(0)} ms`).toBeLessThanOrEqual(3 * r.rest);
  expect(r.afterStateOnly, `a read after 100 state-only steps took ${r.afterStateOnly.toFixed(0)} ms, at rest ${r.rest.toFixed(0)} ms`).toBeLessThanOrEqual(3 * r.rest);
});

// Hand-offs, criterion 1: no seam where a hand-off begins or ends. At t = 0 the hand-off's own program draws
// what the scene program draws at the hold (the same clock: the pulse is the clock's,
// so a hold and its hand-off's start beat together), and at t = 1 what the next chapter's scene program draws
// at its hold. Under 1% of the 256 sampled points may differ by more than 0.5.
test("hand-offs criterion 1: each begins and ends on its chapters' own pictures", async ({ page }) => {
  test.setTimeout(180000); // 25 pairs, four pictures each: over 30 s in the full check, beside the pop checks
  await open(page);
  const r = await page.evaluate(() => {
    const api = window.__intrinsic!;
    const share = (a: readonly number[], b: readonly number[]) => a.filter((v, i) => Math.abs(v - b[i]!) > 0.5).length / a.length;
    const out: { pair: string; start: number; end: number; startNext: string | null; endNext: string | null }[] = [];
    api.step(5);
    for (let i = 0; i + 1 < api.chapters.length; i++) {
      const from = api.chapters[i]!, to = api.chapters[i + 1]!;
      api.seekHandoff(from, 0);
      const handoffStart = api.measure()!.values;
      api.seek(api.holdPosition(from));
      const startNext = api.state().next;
      const sceneStart = api.measure()!.values;
      api.seekHandoff(from, 1);
      const handoffEnd = api.measure()!.values;
      api.seek(api.holdPosition(to));
      const endNext = api.state().next;
      const sceneEnd = api.measure()!.values;
      out.push({ pair: `${from}>${to}`, start: share(handoffStart, sceneStart), end: share(handoffEnd, sceneEnd), startNext, endNext });
    }
    return out;
  });
  expect(r).toHaveLength(timeline.chapters.length - 1);
  for (const p of r) {
    expect(p.startNext, `${p.pair}: the scene alone at its hold`).toBeNull();
    expect(p.endNext, `${p.pair}: the next scene alone at its hold`).toBeNull();
    expect(p.start, `${p.pair} at t = 0`).toBeLessThan(0.01);
    expect(p.end, `${p.pair} at t = 1`).toBeLessThan(0.01);
  }
});

// Hand-offs, criterion 2 (the 1x form): no pop inside a hand-off. The film is
// stepped one director step at a time through each hand-off, the position
// moving a whole move's worth in as many steps as a move takes (the ambient
// clock moving 1/60 s a step, as in a move at its own pace), and at each pair of frames
// the hand-off's jump (the share of the 16x16 points whose brightness flips by
// more than 0.5) less the larger jump of the plain from-scene and the plain
// to-scene between the same two moments (the film's own motion: `measureScene`)
// is the excess. It never exceeds M1. This replaces the plan's first form (P,
// above), which measured a real move at about 3.5x film speed, where the
// scenes' own jumps already top 0.15 and swamp a cut.
// Calibrated 2026-12-10 on the polished code, desk (the picture is deterministic, so the wobble
// is 0): the polished hand-offs' most over the 130 pairs of each: arrival>lattice 0.027,
// lattice>orbit 0.074, orbit>turn 0.172, turn>rest 0.246. The mutation, a hard cut at t = 0.5
// in all four, gives most 0.441, 0.457, 0.305, 0.500. M1 sits above the first set and below the
// smallest of the second.
// Again 2026-12-11, for the 26-chapter film, on coverage (the scene target's red, so colour
// cannot hide a pop), desk and phone: the polished most is 0.266 (shift>weave, desk), then
// vortex>prism 0.262 and floor>whirl 0.246; a hard cut at t = 0.5 in all 25 gives at least 0.30
// (turn>kaleido, phone), but for shade>skin, whose two pictures are so close that its cut is
// 0.16 on either: that pair is held by its M, below, as before. Three moves read as cuts at
// first and were slowed or redrawn, not given room: shift>weave 0.328, weave>floor 0.320 and
// floor>whirl 0.301 (the arcs' measure streamed ten bands inward, however slow the move).
export const M1 = 0.28;
test("hand-offs criterion 2: stepped at film speed, no hand-off pops beyond the scenes' own motion", async ({ page }) => {
  test.setTimeout(6000000); // 25 moves' steps, each drawn three times and read back on SwiftShader: about 15 min on desk alone, over 45 in the full check, where three such tests share the machine
  await open(page);
  const r = await page.evaluate((moves) => {
    const api = window.__intrinsic!;
    const share = (a: readonly number[], b: readonly number[]) => a.filter((v, i) => Math.abs(v - b[i]!) > 0.5).length / a.length;
    const out: { pair: string; worst: number; at: number }[] = [];
    for (let i = 0; i + 1 < api.chapters.length; i++) {
      const from = api.chapters[i]!, to = api.chapters[i + 1]!;
      const n = moves[i]!;
      const snap = () => ({ h: api.measure()!.values, a: api.measureScene(from)!.values, b: api.measureScene(to)!.values });
      api.seek(api.holdPosition(from));
      api.beginMove(); // as go(1) would: the move's clock starts here
      let prev = snap();
      let worst = -1, at = 0;
      for (let k = 1; k <= n; k++) {
        api.seek(api.holdPosition(from) + k / n);
        api.step(1); // the clock goes on 1/60 s, the position stays
        const cur = snap();
        const excess = share(prev.h, cur.h) - Math.max(share(prev.a, cur.a), share(prev.b, cur.b));
        if (excess > worst) (worst = excess), (at = k / n);
        prev = cur;
      }
      out.push({ pair: `${from}>${to}`, worst, at });
    }
    return out;
  }, timeline.chapters.slice(0, -1).map((_, i) => travelSteps(timeline, i, i + 1)));
  for (const p of r) {
    expect(p.worst, `${p.pair}: the largest excess jump, at t = ${p.at.toFixed(2)} (all: ${JSON.stringify(r)})`).toBeLessThanOrEqual(M1);
  }
});

// Hand-offs, criterion 2 (the real-move form): the same excess, through a real move. From the
// hold, go(1) and step(1) until the film rests, and at each step the hand-off's jump between
// frames (the share of the 16x16 points whose brightness flips by more than 0.5) less the larger
// jump of the plain from-scene and the plain to-scene at the same two moments (`measureScene`,
// which does not disturb the move). The excess is what the hand-off adds to the scenes' own
// motion, and it never exceeds that hand-off's M.
// Calibrated 2026-12-10, desk, on the polished chains: three runs gave the same figures (the
// picture is deterministic, so the wobble is 0), the largest excess over each hand-off's 258
// steps, at t in brackets: arrival>lattice 0.055 (0.23), lattice>orbit 0.074 (0.38), orbit>turn
// 0.211 (0.36), turn>rest 0.395 (0.55). The mutation, a hard cut at t = 0.5 in all four, gives
// 0.441, 0.461, 0.320 and 0.488. One M cannot separate the two sets (turn>rest's 0.395 is above
// orbit>turn's cut, 0.320), but each hand-off is far from its own cut, so each has its own M,
// midway between the two: wider than the wobble, narrower than a cut.
// Held on desk only: on phone the same cut in orbit>turn gives only 0.195, under its M, so the
// check would not catch it there. Phone is held by M1, the same excess at film speed.
// The second act, calibrated the same way, 2026-12-10, desk, at the test's own clocks (each move
// is a fixed count of steps, so each hand-off is reached at the same clock every run), polished
// then cut at t = 0.5 in all nine: turn>drift 0.184, 0.230; drift>coil 0.016, 0.047 (two close
// pictures: even a cut is small); coil>spiral 0.012, 0.312; spiral>prism 0.273, 0.445;
// prism>echo 0.004, 0.332; echo>rest 0.094, 0.492. The first three again: 0.055, 0.441;
// 0.074, 0.461; 0.234, 0.320. turn>rest is gone with the second act. On the way the wrap was
// found to roughen as the clock ran (the bands' flow, mixed in by polar), and was fixed in the
// figure: real moves at clocks to 346 s stay bounded. turn's and spiral's moves are twelve beats:
// in eight, turn>drift read as much as its cut.
// The torus, 2026-12-10, the same way, at the test's clocks (polished, then cut): orbit>shade
// 0.051, 0.113; shade>skin 0.078, 0.102 (a cut there swaps dots on a flat screen for the same
// dots on the torus, which the 16x16 points barely see); skin>slice 0.059, 0.453; slice>turn
// 0.176, 0.477. orbit>turn is gone with it. In the same runs the rest, moved to later clocks:
// turn>drift 0.191, 0.305; drift>coil 0.016, 0.051; coil>spiral 0.004, 0.359; spiral>prism
// 0.270, 0.441; prism>echo 0.000, 0.383; echo>rest 0.109, 0.430: each still between.
// The overnight film, 2026-12-11, desk, twenty-one chapters, at the test's clocks, polished then
// cut at t = 0.5 in all twenty, each M midway: arrival>lattice 0.043, 0.496; lattice>floor 0.223,
// 0.496; floor>whirl 0.215, 0.371; whirl>dazzle 0.152, 0.320; dazzle>orbit 0.004, 0.438;
// orbit>shade 0.039, 0.395; shade>skin 0.016, 0.102; skin>slice 0.070, 0.508; slice>turn 0.145,
// 0.457; turn>kaleido 0.043, 0.336; kaleido>drift 0.254, 0.395; drift>coil 0.020, 0.516;
// coil>lagoon 0.004, 0.309; lagoon>spiral 0.004, 0.371; spiral>vortex 0.004, 0.309; vortex>prism
// 0.191, 0.371; prism>bloom 0.039, 0.422; bloom>echo 0.078, 0.395; echo>tide 0.004, 0.262;
// tide>rest 0.082, 0.465.
// First measured, floor>whirl, whirl>dazzle and vortex>prism read as much as their cuts: no seam,
// but the whole plane winding or unwinding fast enough to flip a third of the points each frame.
// floor's and whirl's moves became 14 beats and vortex's 16, and whirl>dazzle and vortex>prism
// were re-sliced, before these figures.
// Calibrated again 2026-12-11 for the 26-chapter film, desk, on coverage, each pair's polished
// most and its hard cut at t = 0.5 (in that order, in the comment), its M midway. The frame
// that lands is left out: it opens the window, a cut on purpose, held by the window's test.
export const M: Record<string, number> = {
  "arrival>lattice": 0.262, // 0.035, 0.488
  "lattice>shift": 0.252, // 0.074, 0.430
  "shift>weave": 0.373, // 0.250, 0.496
  "weave>floor": 0.350, // 0.266, 0.434
  "floor>whirl": 0.340, // 0.289, 0.391
  "whirl>dazzle": 0.398, // 0.219, 0.578
  "dazzle>crossing": 0.268, // 0.019, 0.516
  "crossing>conveyor": 0.324, // 0.207, 0.441
  "conveyor>orbit": 0.242, // 0.094, 0.391
  "orbit>shade": 0.238, // 0.066, 0.410
  "shade>skin": 0.092, // 0.023, 0.160
  "skin>slice": 0.309, // 0.078, 0.539
  "slice>turn": 0.312, // 0.141, 0.484
  "turn>kaleido": 0.221, // 0.090, 0.352
  "kaleido>drift": 0.334, // 0.254, 0.414
  "drift>coil": 0.363, // 0.082, 0.644
  "coil>lagoon": 0.254, // 0.027, 0.480
  "lagoon>spiral": 0.258, // 0.047, 0.469
  "spiral>vortex": 0.312, // 0.168, 0.457
  "vortex>prism": 0.373, // 0.309, 0.438
  "prism>bloom": 0.322, // 0.121, 0.523
  "bloom>echo": 0.303, // 0.129, 0.477
  "echo>tide": 0.205, // 0.062, 0.348
  "tide>moire": 0.246, // 0.019, 0.473
  "moire>rest": 0.258, // 0.074, 0.441
};
test("hand-offs criterion 2: through a real move, no hand-off pops beyond the scenes' own motion", async ({ page }, info) => {
  test.skip(info.project.name !== "desk", "calibrated on desk; phone is held by M1");
  test.setTimeout(6000000); // 25 moves, each step drawn three times and read back on SwiftShader: about 14 min on desk alone, over 45 in the full check
  await open(page);
  const moves = timeline.chapters.slice(0, -1).map((_, i) => travelSteps(timeline, i, i + 1));
  const r = await page.evaluate(() => {
    const api = window.__intrinsic!;
    const share = (a: readonly number[], b: readonly number[]) => a.filter((v, i) => Math.abs(v - b[i]!) > 0.5).length / a.length;
    const out: { pair: string; worst: number; at: number; steps: number }[] = [];
    for (let i = 0; i + 1 < api.chapters.length; i++) {
      const from = api.chapters[i]!, to = api.chapters[i + 1]!;
      const snap = () => ({ h: api.measure()!.values, a: api.measureScene(from)!.values, b: api.measureScene(to)!.values });
      api.seek(api.holdPosition(from));
      api.go(1);
      let prev = snap();
      let worst = -1, at = 0, steps = 0;
      while (api.state().travelling && steps < 2000) {
        api.step(1);
        steps++;
        const cur = snap();
        // The landing frame opens the window (the heading's letters), a cut on purpose, held by
        // the window's own test: what is measured here is the hand-off, so that frame is not.
        if (api.state().window > 0) break;
        const excess = share(prev.h, cur.h) - Math.max(share(prev.a, cur.a), share(prev.b, cur.b));
        if (excess > worst) (worst = excess), (at = api.state().mix);
        prev = cur;
      }
      out.push({ pair: `${from}>${to}`, worst, at, steps });
    }
    return out;
  });
  for (const p of r) {
    expect(p.steps, `${p.pair}: a real move`).toBe(moves[r.indexOf(p)]);
    expect(p.worst, `${p.pair}: the largest excess jump, at t = ${p.at.toFixed(2)} (all: ${JSON.stringify(r)})`).toBeLessThanOrEqual(M[p.pair]!);
  }
});

// Hand-offs, criterion 5: the letters melt. Halfway through, the glyphs the hand-off draws (what
// turning them off changes where the words are) differ from chapter A's glyphs and from chapter
// B's, each drawn alone at the same position and clock. The words are measured where they are
// half way: each block carried half its drift (A's forward, B's back, driftBetween), each on its
// own 16x16 grid. The glyphs are some 1% to 12% of the points of a text block, so 1% of the
// points (6 of 512) must differ from each, as at criterion 9 of the holds. Before the words
// moved this was one box round both blocks; with the blocks in different corners that box was
// most of the screen, and its points barely touched a letter (2026-12-11).
test("hand-offs criterion 5: mid hand-off the glyphs are neither chapter's own", async ({ page }) => {
  test.setTimeout(120000); // 20 pairs, two blocks each, three pictures each: 26 s alone, over 30 s in the full check
  await open(page);
  const layout = await page.evaluate(() => {
    const api = window.__intrinsic!;
    const stage = document.querySelector<HTMLCanvasElement>("#stage")!;
    return { w: stage.clientWidth, h: stage.clientHeight, rects: api.chapters.map((id) => api.wordsRect(id)) };
  });
  const pairs = layout.rects.slice(0, -1).map((ra, i) => {
    const rb = layout.rects[i + 1]!;
    const [dx, dy] = driftBetween(ra, rb, layout.w, layout.h);
    // Half the drift, in CSS pixels down the screen (the drift is in the picture's units, y up).
    const sx = 0.5 * dx * layout.w, sy = -0.5 * dy * layout.h;
    return [{ ...ra, x: ra.x + sx, y: ra.y + sy }, { ...rb, x: rb.x - sx, y: rb.y - sy }];
  });
  const r = await page.evaluate((pairs) => {
    const api = window.__intrinsic!;
    api.step(5);
    type R = { x: number; y: number; width: number; height: number };
    const glyphsAt = (draw: () => void, rects: R[]) => {
      draw();
      const on = rects.flatMap((rect) => api.measureRect(rect)!.values);
      api.setGlyphs(false);
      const off = rects.flatMap((rect) => api.measureRect(rect)!.values);
      api.setGlyphs(true);
      return on.map((v, i) => Math.abs(v - off[i]!) > 0.5);
    };
    const out: { pair: string; fromA: number; fromB: number }[] = [];
    for (let i = 0; i + 1 < api.chapters.length; i++) {
      const from = api.chapters[i]!, to = api.chapters[i + 1]!;
      const rects = pairs[i]!;
      api.seekHandoff(from, 0.5);
      const position = api.state().position;
      const mid = glyphsAt(() => api.seekHandoff(from, 0.5), rects);
      const a = glyphsAt(() => api.seekScene(from, position), rects);
      const b = glyphsAt(() => api.seekScene(to, position), rects);
      const diff = (p: boolean[], q: boolean[]) => p.filter((v, k) => v !== q[k]).length / p.length;
      out.push({ pair: `${from}>${to}`, fromA: diff(mid, a), fromB: diff(mid, b) });
    }
    return out;
  }, pairs);
  for (const p of r) {
    expect(p.fromA, `${p.pair}: glyphs differing from the first chapter's (all: ${JSON.stringify(r)})`).toBeGreaterThan(0.01);
    expect(p.fromB, `${p.pair}: glyphs differing from the second chapter's (all: ${JSON.stringify(r)})`).toBeGreaterThan(0.01);
  }
});

// Criterion 7: the first two chapters are pure black and white, on every
// beat of the clock, and through the hand-off between them. A beat is the
// clock's alone: the playhead no longer adds to it.
test("arrival and lattice stay black and white through every beat", async ({ page }) => {
  test.setTimeout(120000); // 78 pictures read back: over 30 s in the full check, beside the pop checks
  await open(page);
  const samples = await page.evaluate(() => {
    const api = window.__intrinsic!;
    const spb = 60 / 112;
    const out: { id: string; beat: number; off: number; chroma: number }[] = [];
    // The clock alone, with the playhead resting on each hold: 18 beats' worth, a beat at a time.
    for (const id of ["arrival", "lattice"]) {
      api.seek(api.holdPosition(id));
      for (let beat = 0; beat < 18; beat++) {
        api.step(Math.round(spb * 60));
        out.push({ id: `${id} (clock)`, beat, off: 0, chroma: api.measure({ output: true })!.chroma });
      }
    }
    // Then through their hand-off, at twenty-one points, on and just after a beat of the clock.
    for (let k = 0; k <= 20; k++) {
      for (const off of [0, 3]) {
        api.seekHandoff("arrival", k / 20);
        api.step(off);
        api.seekHandoff("arrival", k / 20);
        out.push({ id: "arrival>lattice", beat: k, off, chroma: api.measure({ output: true })!.chroma });
      }
    }
    return out;
  });
  expect(samples.length).toBeGreaterThanOrEqual(64);
  for (const s of samples) expect(s.chroma, `${s.id} beat ${s.beat} +${s.off}`).toBeLessThanOrEqual(0.02);
});

// Criterion 8: at turn, on a beat of the ambient clock (the playhead rests
// on a hold), colour sits at edges, not across fields. Colour comes only from
// the red, green and blue copies of one paper-and-ink picture pulled apart, so
// it shows only within the split's reach of an edge: on the beat at turn about
// 4 px at the screen's sides (0.6 x (0.002 + 0.007) x half the frame). So each
// point of the 16x16 grid with colour (a channel gap over 0.1) has an edge
// within 6 px: the 12 px square about it is not one flat field (its brightest and darkest
// points over 0.1 apart; a flat field is the grain's 0.016). A tint across a field has none there.
// The square's spread (over 0.1) stood for this until 2026-12-11, when turn's new seed (its place
// in the list moved) put a coloured point among its smallest dots, which cover only part of a
// pixel and read grey: spread 0.08, range 0.38, an edge all the same. The range was held over 0.25
// until turn moved again (the 26-chapter film): its faintest coloured point, among those dots, is
// 0.234 and the next 0.264, while every flat square is 0.016; 0.1 sits between, and a tint put
// across the fields on purpose still fails it. The share of points with colour is not
// held: it is how many edges the picture has, and turn's dots have many (24%
// of points, measured 2026-12-10, over the old limit of 20% set with the bodies).
test("turn splits colour at edges on the beat", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const api = window.__intrinsic!;
    api.seek(api.holdPosition("turn"));
    for (let i = 0; i < 100 && !(api.state().beatPhase < 0.04); i++) api.step();
    const m = api.measure({ output: true })!;
    const canvas = document.querySelector("canvas")!;
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    const flat: { x: number; y: number; range: number }[] = [];
    let coloured = 0;
    for (let i = 0; i < m.values.length; i++) {
      const c = m.rgb.slice(3 * i, 3 * i + 3);
      if (Math.max(...c) - Math.min(...c) <= 0.1) continue;
      coloured++;
      // The grid's point in the canvas's CSS pixels from its top left (the grid runs from the bottom).
      const x = ((i % 16) + 0.5) / 16 * cw;
      const y = ch - (Math.floor(i / 16) + 0.5) / 16 * ch;
      const near = api.measureRect({ x: x - 6, y: y - 6, width: 12, height: 12 }, { output: true })!;
      const range = Math.max(...near.values) - Math.min(...near.values);
      if (range <= 0.1) flat.push({ x: Math.round(x), y: Math.round(y), range });
    }
    return { beatPhase: api.state().beatPhase, chroma: m.chroma, coloured, flat };
  });
  expect(r.beatPhase).toBeLessThan(0.04);
  expect(r.chroma).toBeGreaterThan(0.2);
  expect(r.coloured, "points with colour").toBeGreaterThan(0);
  expect(r.flat, `coloured points with no edge within 6 px (of ${r.coloured})`).toEqual([]);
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
// The words are drawn inside the picture, on a paper halo, and nothing else: the figure runs
// straight under them. Below the block, or above it where it sits low (beside it on a phone is off the screen), past the
// halo's reach (its padding and blur are three em, under 64 px at both widths), the picture
// with the words is the
// picture without them, point for point, in every chapter. A push round the words bent the
// figure out to 12% of the short side beyond the halo, and was taken out as clutter.
test("the figure is not bent round the words", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const api = window.__intrinsic!;
    const shortSide = Math.min(innerWidth, innerHeight);
    const stageHeight = document.querySelector<HTMLCanvasElement>("#stage")!.clientHeight;
    return api.chapters.map((id) => {
      const w = api.wordsRect(id);
      const band = 0.1 * shortSide;
      const below = w.y + w.height + 64;
      const beside = { x: w.x, y: below + band <= stageHeight ? below : w.y - 64 - band, width: w.width, height: band };
      api.seek(api.holdPosition(id));
      const on = api.measureRect(beside)!.values;
      api.setWords(false);
      const off = api.measureRect(beside)!.values;
      api.setWords(true);
      return { id, differ: on.filter((v, i) => Math.abs(v - off[i]!) > 0.1).length / on.length };
    });
  });
  for (const c of r) expect(c.differ, `${c.id}: points below the words that the words change (all: ${JSON.stringify(r)})`).toBe(0);
});

// Each chapter's words sit in the place its section names, so the words move from chapter to
// chapter: at a desk's width, left and right in their halves and top, middle and bottom in their
// thirds; on a phone, top, middle and bottom alone (one column). Neighbours are in different places.
test("every chapter's words sit in their own place", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const api = window.__intrinsic!;
    const stage = document.querySelector<HTMLCanvasElement>("#stage")!;
    return {
      w: stage.clientWidth,
      h: stage.clientHeight,
      blocks: api.chapters.map((id) => ({
        id,
        place: document.querySelector<HTMLElement>(`[data-chapter="${id}"]`)!.dataset.place ?? "",
        rect: api.wordsRect(id),
      })),
    };
  });
  const wide = r.w >= 700;
  r.blocks.forEach(({ id, place, rect }, i) => {
    const cx = rect.x + rect.width / 2, cy = rect.y + rect.height / 2;
    const third = place.startsWith("top") ? 0 : place.startsWith("middle") ? 1 : 2;
    expect(Math.floor((3 * cy) / r.h), `${id} (${place}): its third, top to bottom`).toBe(third);
    if (wide) expect(cx > r.w / 2, `${id} (${place}): its half`).toBe(place.endsWith("right"));
    if (i > 0) expect(place, `${id}: a place of its own, not its neighbour's`).not.toBe(r.blocks[i - 1]!.place);
  });
});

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
// the travel (the director's travelSteps, never a written number), and the state is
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
  expect((await state(page)).hold).toBe("shift");
  await settle(page);
  await page.waitForTimeout(250);
  await wheel(page, -100);
  expect((await state(page)).hold, "a wheel up goes back").toBe("lattice");
});

test("criterion 3: the keys and the swipe move", async ({ page }) => {
  await open(page);
  const expectations: [string, string][] = [
    ["ArrowDown", "lattice"],
    ["PageDown", "shift"],
    ["Space", "weave"],
    ["Shift+Space", "shift"],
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

test("criterion 4: a move takes its hand-off's beats, eased, and lands exactly", async ({ page }) => {
  await open(page);
  const half = Math.floor(ONE_MOVE / 2);
  const r = await page.evaluate((half) => {
    const api = window.__intrinsic!;
    const from = api.holdPosition("arrival");
    const to = api.holdPosition("lattice");
    api.go(1);
    api.step(1);
    const first = api.state().position;
    api.step(half - 1);
    const mid = api.state().position;
    api.step(half - 1);
    const late = api.state();
    api.step(1);
    return { from, to, first, mid, late, end: api.state() };
  }, half);
  // Eased in: the first step is far below a linear 1/ONE_MOVE of the way.
  expect((r.first - r.from) / (r.to - r.from)).toBeLessThan(0.001);
  expect((r.mid - r.from) / (r.to - r.from)).toBeCloseTo(0.5, 2);
  expect(r.late.travelling, "a step short of the move").toBe(true);
  expect(r.end.travelling).toBe(false);
  expect(r.end.position).toBe(r.to);
});

// The move's length is the hand-off's beats: eight at 112 bpm, 4.3 s, the
// whole of the hand-off with nothing else in it.
test("a move is 4.3 s long, and a jump is quicker for each chapter it passes", async ({ page }) => {
  await open(page);
  expect(ONE_MOVE / 60).toBeGreaterThan(4);
  expect(ONE_MOVE / 60).toBeLessThan(4.6);
  expect(travelSteps(timeline, 0, LAST) / LAST, "steps for each chapter of a jump").toBeLessThan(ONE_MOVE);
  const s = await page.evaluate((n) => {
    const api = window.__intrinsic!;
    api.goTo(api.chapters.at(-1)!);
    api.step(n - 1);
    const before = api.state().travelling;
    api.step(1);
    return { before, after: api.state() };
  }, travelSteps(timeline, 0, LAST));
  expect(s.before, "a step short of the jump").toBe(true);
  expect(s.after).toMatchObject({ travelling: false, hold: timeline.chapters.at(-1)!.id });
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
  await expect(buttons).toHaveCount(timeline.chapters.length);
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
  await expect(page.locator(".announce")).toHaveText(`Intrinsic, chapter 1 of ${timeline.chapters.length}`);

  // The keyboard: Tab to the third button and press Enter.
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  await press(page, "Enter");
  expect((await state(page)).hold).toBe("shift");
  expect(await current(), "the rail follows arrival, not the request").toEqual(["Intrinsic"]);
  await settle(page);
  expect(await current()).toEqual(["Shift"]);
  await expect(page.locator(".announce")).toHaveText(`Shift, chapter 3 of ${timeline.chapters.length}`);

  // Space on a focused button presses it: it must not also move the film.
  await press(page, "Space");
  await settle(page);
  expect((await state(page)).hold).toBe("shift");

  // A click.
  const turnAt = timeline.chapters.findIndex((c) => c.id === "turn");
  await buttons.nth(turnAt).click();
  await frame(page);
  await settle(page);
  expect((await state(page)).hold).toBe("turn");
  expect(await current()).toEqual(["Turn"]);
  await expect(page.locator(".announce")).toHaveText(`Turn, chapter ${turnAt + 1} of ${timeline.chapters.length}`);

  // The last tick: the ending, the far end of the film.
  await buttons.last().click();
  await frame(page);
  await settle(page);
  expect((await state(page)).hold).toBe("rest");
  await expect(page.locator(".announce")).toHaveText(`Rest, chapter ${timeline.chapters.length} of ${timeline.chapters.length}`);
});

// Ten ticks of 44 px (the smallest target WCAG AAA allows) are 440 px: more than a short window
// holds. There the ticks keep their size and the rail scrolls, centred only when they fit, so
// neither end is cut off where it cannot be reached.
test("on a short window the rail scrolls, and every tick keeps its size and is reached", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 360 });
  await open(page);
  const rail = page.getByRole("navigation", { name: "Chapters" });
  const buttons = rail.getByRole("button");
  const fit = await rail.evaluate((r) => ({ scroll: r.scrollHeight, client: r.clientHeight, top: r.getBoundingClientRect().top, first: r.querySelector("button")!.getBoundingClientRect().top }));
  expect(fit.scroll, "the ticks are taller than the window").toBeGreaterThan(fit.client);
  expect(fit.first, "the first tick is not cut off the top").toBeGreaterThanOrEqual(fit.top);
  for (const b of await buttons.all()) {
    const box = (await b.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  // The End key, not the rail: the current tick is brought into the rail's view on arrival.
  await press(page, "End");
  await settle(page);
  expect((await state(page)).hold).toBe("rest");
  const seen = await rail.evaluate((r) => {
    const a = r.getBoundingClientRect(), b = r.querySelector('[aria-current="step"]')!.getBoundingClientRect();
    return b.top >= a.top && b.bottom <= a.bottom;
  });
  expect(seen, "the current tick is in view").toBe(true);
  await press(page, "Home");
  await settle(page);
  await buttons.last().click();
  await frame(page);
  await settle(page);
  expect((await state(page)).hold).toBe("rest");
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
  await expect(page.locator(".announce")).toHaveText(`Turn, chapter ${timeline.chapters.findIndex((c) => c.id === "turn") + 1} of ${timeline.chapters.length}`);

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
    await expect(page.locator(".card")).toHaveCount(timeline.chapters.length);
    for (const card of await page.locator(".card").all()) await expect(card).toBeVisible();
    await expect(page.locator(".rail")).toHaveCount(0);
    // Criterion 11: the document scrolls natively.
    expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)).toBe(true);
    await page.mouse.move(100, 100);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  });
});

// Free scrolling (the toggle at the rail's foot, or `?scroll=free`): the wheel
// scrubs the playhead, a chapter for SCRUB_WHEEL_PX of it, a hand-off played as
// far as the reader scrolls, and once the wheel is quiet the film settles on the
// nearest chapter, where the hash follows. The toggle is clicked as a reader does.
test("scrolling freely, the wheel plays a hand-off part way, then the film settles on the nearest chapter", async ({ page }) => {
  await open(page);
  const toggle = page.locator(".scroll-toggle");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  expect((await state(page)).scrollFree).toBe(true);
  await wheel(page, 0.4 * SCRUB_WHEEL_PX);
  let s = await state(page);
  expect(s.position, "0.4 of a chapter on").toBeCloseTo(0.4, 2);
  expect(s).toMatchObject({ travelling: true, chapter: "arrival", next: "lattice" });
  await wheel(page, 0.3 * SCRUB_WHEEL_PX);
  s = await state(page);
  expect(s.position, "scrolling on plays on").toBeCloseTo(0.7, 2);
  expect(s.mix, "the hand-off part way").toBeGreaterThan(0.6);
  await page.evaluate(() => window.__intrinsic!.step(120));
  s = await state(page);
  expect(s).toMatchObject({ travelling: false, hold: "lattice", position: 1 });
  expect(new URL(page.url()).hash).toBe("#lattice");
  await wheel(page, -0.3 * SCRUB_WHEEL_PX);
  s = await state(page);
  expect(s.position, "and back").toBeCloseTo(0.7, 2);
  await page.evaluate(() => window.__intrinsic!.step(120));
  expect((await state(page)).hold, "settles forward again: 0.7 is nearer lattice").toBe("lattice");
  await toggle.click();
  await wheel(page, 0.4 * SCRUB_WHEEL_PX);
  expect((await state(page)).hold, "by chapters again, a wheel moves a whole chapter").toBe("shift");
});

test("scrolling freely, a swipe scrubs as far as the finger goes", async ({ page }) => {
  await open(page, "/?test&scroll=free");
  expect((await state(page)).scrollFree).toBe(true);
  const h = await page.evaluate(() => innerHeight);
  await swipe(page, 0.8 * h, 0.3 * h);
  const s = await state(page);
  expect(s.position, "half a screen up is half a chapter on").toBeCloseTo(0.5, 2);
  expect(s.travelling).toBe(true);
  await page.evaluate(() => window.__intrinsic!.step(120));
  expect((await state(page)).travelling).toBe(false);
});

// The window: arriving at a chapter by a move, its heading fills the screen and the picture is
// seen only through the letters, so most of the screen is paper; two seconds on it has closed,
// and the picture is the chapter's own hold. The share of inked points through the letters is
// above nothing (the picture is there) and under half the plain hold's (the rest is paper).
test("on arrival the picture is seen through the heading's letters, then the hold is whole", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const api = window.__intrinsic!;
    api.seek(api.holdPosition("floor"));
    api.go(1);
    for (let i = 0; i < 3000 && api.state().travelling; i++) api.step(1, false);
    api.step(1);
    const inked = (values: readonly number[]) => values.filter((v) => v > 0.5).length / values.length;
    const opened = { window: api.state().window, inked: inked(api.measure()!.values), plain: inked(api.measureScene("whirl")!.values) };
    api.step(120);
    const here = api.measure()!.values;
    const own = api.measureScene("whirl")!.values;
    return { opened, closed: { window: api.state().window, differ: here.filter((v, i) => Math.abs(v - own[i]!) > 0.5).length / here.length } };
  });
  expect(r.opened.window).toBe(1);
  expect(r.opened.inked, `inked through the letters (the plain hold: ${r.opened.plain})`).toBeGreaterThan(0);
  expect(r.opened.inked).toBeLessThan(r.opened.plain / 2);
  expect(r.closed.window).toBe(0);
  expect(r.closed.differ).toBeLessThan(0.01);
});

test("the rail's marker follows the playhead between the ticks", async ({ page }) => {
  await open(page);
  const markerAt = () =>
    page.evaluate(() => {
      const m = document.querySelector<HTMLElement>(".rail-marker")!.getBoundingClientRect();
      const ticks = Array.from(document.querySelectorAll<HTMLElement>(".rail button")).map((b) => {
        const r = b.getBoundingClientRect();
        return r.top + r.height / 2;
      });
      return { y: m.top + m.height / 2, ticks };
    });
  let m = await markerAt();
  expect(Math.abs(m.y - m.ticks[0]!)).toBeLessThan(2);
  await page.evaluate(() => window.__intrinsic!.seek(1.5));
  await frame(page);
  m = await markerAt();
  expect(Math.abs(m.y - (m.ticks[1]! + m.ticks[2]!) / 2), "half way between the second tick and the third").toBeLessThan(2);
});
