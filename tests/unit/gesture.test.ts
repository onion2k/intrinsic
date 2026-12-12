import { describe, expect, it } from "vitest";
import { SCRUB_WHEEL_PX, swipeScrub, wheelScrub } from "../../src/timeline/gesture";
import {
  createGestureGate,
  keyIntent,
  QUIET_MS,
  SWIPE_PX,
  WHEEL_PX,
} from "../../src/timeline/gesture";

describe("gesture gate: wheel", () => {
  it("names its thresholds", () => {
    expect([WHEEL_PX, SWIPE_PX, QUIET_MS]).toEqual([60, 40, 200]);
  });

  it("waits for 60px, then moves once in the sign of the delta", () => {
    const g = createGestureGate();
    expect(g.wheel(30, 0, false)).toBe(0);
    expect(g.wheel(29, 10, false)).toBe(0);
    expect(g.wheel(1, 20, false)).toBe(1);
    const h = createGestureGate();
    expect(h.wheel(-80, 0, false)).toBe(-1);
  });

  it("cancels opposite deltas in the accumulator", () => {
    const g = createGestureGate();
    expect(g.wheel(50, 0, false)).toBe(0);
    expect(g.wheel(-50, 10, false)).toBe(0);
    expect(g.wheel(50, 20, false)).toBe(0);
  });

  it("stays locked while busy, however long the momentum runs", () => {
    const g = createGestureGate();
    expect(g.wheel(100, 0, false)).toBe(1);
    for (let t = 50; t < 3000; t += 50) expect(g.wheel(100, t, true)).toBe(0);
    // Busy has ended, but a wheel event was only just seen.
    expect(g.wheel(100, 3000 + 100, false)).toBe(0);
  });

  it("stays locked until 200ms with no wheel event, even when not busy", () => {
    const g = createGestureGate();
    expect(g.wheel(100, 0, false)).toBe(1);
    expect(g.wheel(100, 150, false)).toBe(0);
    expect(g.wheel(100, 340, false)).toBe(0); // 190 ms since 150
    expect(g.wheel(100, 540, false)).toBe(1); // 200 ms since 340
  });

  it("resets the accumulator on each locked event", () => {
    const g = createGestureGate();
    g.wheel(100, 0, false);
    g.wheel(50, 100, false);
    // Unlocked after a quiet window, 50 alone is under the threshold.
    expect(g.wheel(50, 400, false)).toBe(0);
  });

  it("stays locked after the quiet window while still busy", () => {
    const g = createGestureGate();
    expect(g.wheel(100, 0, false)).toBe(1);
    expect(g.wheel(100, 1000, true)).toBe(0);
    expect(g.wheel(100, 1500, true)).toBe(0);
    expect(g.wheel(100, 1690, false)).toBe(0); // only 190ms since the 1500 event
    expect(g.wheel(100, 1880, false)).toBe(0); // 1690 extended it
    expect(g.wheel(100, 2080, false)).toBe(1); // a full 200ms of quiet
  });
});

describe("gesture gate: touch", () => {
  it("moves forward on a swipe up past 40px, once per touch", () => {
    const g = createGestureGate();
    g.touchStart(400, 0);
    expect(g.touchMove(370, 10, false)).toBe(0);
    expect(g.touchMove(359, 20, false)).toBe(1);
    expect(g.touchMove(300, 30, false)).toBe(0);
    g.touchEnd();
    g.touchStart(400, 100);
    expect(g.touchMove(300, 110, false)).toBe(1);
  });

  it("moves back on a swipe down", () => {
    const g = createGestureGate();
    g.touchStart(100, 0);
    expect(g.touchMove(150, 10, false)).toBe(-1);
  });

  it("ignores a swipe while busy, and does not spend the touch", () => {
    const g = createGestureGate();
    g.touchStart(400, 0);
    expect(g.touchMove(300, 10, true)).toBe(0);
    expect(g.touchMove(300, 20, false)).toBe(1);
  });

  it("does nothing without a touch start", () => {
    const g = createGestureGate();
    expect(g.touchMove(0, 0, false)).toBe(0);
    g.touchStart(100, 0);
    g.touchEnd();
    expect(g.touchMove(0, 10, false)).toBe(0);
  });
});

describe("keyIntent", () => {
  it("maps keys to intents", () => {
    for (const k of ["ArrowDown", "PageDown", " "]) expect(keyIntent(k, false)).toBe(1);
    for (const k of ["ArrowUp", "PageUp"]) expect(keyIntent(k, false)).toBe(-1);
    expect(keyIntent(" ", true)).toBe(-1);
    expect(keyIntent("Home", false)).toBe("first");
    expect(keyIntent("End", false)).toBe("last");
    expect(keyIntent("a", false)).toBeNull();
    expect(keyIntent("Enter", false)).toBeNull();
    expect(keyIntent("", false)).toBeNull();
  });
});

describe("free scrolling", () => {
  it("turns the wheel into chapters, SCRUB_WHEEL_PX to one, either way", () => {
    expect(wheelScrub(SCRUB_WHEEL_PX)).toBe(1);
    expect(wheelScrub(-SCRUB_WHEEL_PX / 2)).toBe(-0.5);
    expect(wheelScrub(0)).toBe(0);
  });
  // Half the speed it was (the user, 2026-12-11): 800 px of wheel a chapter. A swipe was two
  // screens a chapter, so a full-screen swipe on a phone went half way and slipped back
  // (2026-12-12): now one screen's height is a chapter.
  it("takes 800 px of wheel for a chapter", () => {
    expect(wheelScrub(800)).toBe(1);
    expect(wheelScrub(400)).toBe(0.5);
  });
  it("turns a swipe up the screen into chapters forward, a screen's height to one", () => {
    expect(swipeScrub(800, 0, 800)).toBe(1);
    expect(swipeScrub(800, 400, 800)).toBe(0.5);
    expect(swipeScrub(100, 300, 800)).toBe(-0.25);
    expect(Number.isFinite(swipeScrub(10, 0, 0)), "a screen of no height moves a finite amount").toBe(true);
  });
});
