import { expect, test, type Page } from "@playwright/test";
import { timeline } from "../../src/content/timeline";
import { formatAddress } from "../../src/timeline/address";
import { travelSteps } from "../../src/timeline/director";
import { createRandom } from "../../src/timeline/random";
import { frame, press, swipe, wheel } from "./input";

// The fuzzer: seeds 1 to 5, 300 things a reader can do each (the wheel, keys,
// the rail, swipes, the scroll toggle, and time passing), on the desk
// project only (the input is the same on a phone, and this is the slow one).
// The chance is the seed's alone, so a failure names its seed and action and
// plays again exactly: `npx playwright test fuzz.spec.ts -g "seed 3"`.
const SEEDS = [1, 2, 3, 4, 5];
const ACTIONS = 300;
// A step action may be as long as one move (258 steps, 4.3 s), so one can land a move and the reader's
// next input is not always ignored for being mid-travel. It was 1 to 150 when a move took 144.
const MOST_STEPS = travelSteps(timeline, 0, 1);
const KEYS = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Space", "Shift+Space", "Home", "End"];

/**
 * The invariants (guardrails/checks/invariants.md): what is true of the film
 * whatever was done to it. Reads the page and returns each broken rule as a line.
 */
export async function checkInvariants(page: Page, errors: readonly string[]): Promise<string[]> {
  const read = await page.evaluate(() => {
    const api = window.__intrinsic!;
    const s = api.state();
    return {
      s,
      hash: location.hash,
      ids: api.chapters,
      last: api.holdPosition(api.chapters.at(-1)!),
      at: api.chapters.includes(s.hold) ? api.holdPosition(s.hold) : NaN,
      pressed: document.querySelector(".scroll-toggle")?.getAttribute("aria-pressed") ?? null,
    };
  });
  const { s } = read;
  const out: string[] = [];
  if (!(s.position >= 0 && s.position <= read.last)) out.push(`position ${s.position} is outside the film 0 to ${read.last}`);
  if (!read.ids.includes(s.hold)) out.push(`hold "${s.hold}" is not a chapter`);
  if (!s.travelling) {
    if (s.position !== read.at) out.push(`resting at ${s.position}, not the hold ${s.hold} at ${read.at}`);
    if (read.hash !== formatAddress(s.hold)) out.push(`hash "${read.hash}" does not name the hold ${s.hold}`);
  }
  // The window opens only at rest: a move or a scrub never shows the picture through the letters.
  if (!(s.window >= 0 && s.window <= 1)) out.push(`window ${s.window} is outside 0 to 1`);
  if (s.travelling && s.window !== 0) out.push(`the window is ${s.window} while travelling`);
  // The toggle says how the wheel and swipes move the film.
  if (read.pressed !== String(s.scrollFree)) out.push(`the scroll toggle reads ${read.pressed}, but free scrolling is ${s.scrollFree}`);
  if (s.renderer !== "webgl2") out.push(`renderer is ${s.renderer}`);
  if (s.lost) out.push("the renderer is lost");
  for (const e of errors) out.push(`page error: ${e}`);
  return out;
}

for (const seed of SEEDS) {
  test(`fuzz seed ${seed}`, async ({ page }, info) => {
    test.skip(info.project.name !== "desk", "the fuzzer runs on the desk project only");
    // A seed's 300 actions take about 21 s with 4 workers and 28 to 30 s with the full check's
    // 6, now that a move is 258 steps; the default 30 s cut seeds off mid-run. The limit is time
    // for the work, not a figure the fuzzer holds.
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/?test");
    await page.waitForFunction(() => window.__intrinsic !== undefined);

    const random = createRandom(seed);
    const int = (lo: number, hi: number) => lo + Math.floor(random() * (hi - lo + 1));
    const counts: Record<string, number> = {};
    const buttons = page.locator(".rail button");

    for (let index = 0; index < ACTIONS; index++) {
      const roll = random();
      let action: string;
      if (roll < 0.25) {
        const dy = (random() < 0.5 ? -1 : 1) * int(30, 200);
        // The gate wants a quiet 200 ms of wall-clock before it opens again, so
        // a wheel sometimes waits it out, or most would be ignored.
        const wait = random() < 0.25;
        action = `wheel ${dy}${wait ? " after 210 ms" : ""}`;
        if (wait) await page.waitForTimeout(210);
        await wheel(page, dy);
        counts.wheel = (counts.wheel ?? 0) + 1;
      } else if (roll < 0.45) {
        const key = KEYS[int(0, KEYS.length - 1)]!;
        action = `key ${key}`;
        // A rail button keeps Space, as it should; a reader who moved on from the rail has no button focused.
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        await press(page, key);
        counts.key = (counts.key ?? 0) + 1;
      } else if (roll < 0.6) {
        const n = int(0, 4);
        action = `rail button ${n}`;
        await buttons.nth(n).click();
        await frame(page);
        counts.rail = (counts.rail ?? 0) + 1;
      } else if (roll < 0.75) {
        const up = random() < 0.5;
        const length = int(20, 200);
        action = `swipe ${up ? "up" : "down"} ${length}`;
        await swipe(page, up ? 600 : 100, up ? 600 - length : 100 + length);
        counts.swipe = (counts.swipe ?? 0) + 1;
      } else if (roll < 0.8) {
        // Free scrolling, or back to chapters: the wheel and swipes then scrub as far as they go.
        action = "scroll toggle";
        await page.locator(".scroll-toggle").click();
        await frame(page);
        counts.toggle = (counts.toggle ?? 0) + 1;
      } else {
        const n = int(1, MOST_STEPS);
        action = `step ${n}`;
        await page.evaluate((n) => window.__intrinsic!.step(n), n);
        counts.step = (counts.step ?? 0) + 1;
      }
      const broken = await checkInvariants(page, errors);
      expect(broken, `seed ${seed}, action ${index} (${action})`).toEqual([]);
    }
    // A fuzzer stuck in a corner passes in silence: every kind of action ran.
    for (const kind of ["wheel", "key", "rail", "swipe", "toggle", "step"]) expect(counts[kind], `${kind} actions in seed ${seed}`).toBeGreaterThan(0);
  });
}
