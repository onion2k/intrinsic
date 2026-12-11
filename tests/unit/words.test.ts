import { describe, expect, it } from "vitest";
import { DRIFT_RISE, DRIFT_SHARE, driftBetween, PLACES, placeBlock, placeOf, WIDE, windowSize } from "../../src/gl/words";

describe("where the words sit", () => {
  it("reads a section's place, top left when it names none, and refuses an unknown one by name", () => {
    expect(placeOf(undefined)).toBe("top-left");
    expect(placeOf("bottom-right")).toBe("bottom-right");
    expect(() => placeOf("centre")).toThrow(/"centre"/);
  });
  it("keeps every place's block inside the stage, at a desk's width and a phone's", () => {
    for (const [w, h] of [[1396, 900], [320, 640], [276, 568]] as const) {
      for (const place of PLACES) {
        const bw = Math.min(0.88 * w, 300), bh = 120;
        const at = placeBlock(place, bw, bh, w, h);
        expect(at.x, `${place} at ${w}`).toBeGreaterThanOrEqual(0);
        expect(at.x + bw, `${place} at ${w}`).toBeLessThanOrEqual(w);
        expect(at.y, `${place} at ${w}`).toBeGreaterThanOrEqual(0);
        expect(at.y + bh, `${place} at ${w}`).toBeLessThanOrEqual(h);
      }
    }
  });
  it("puts each place where it says, on a desk", () => {
    const at = (p: (typeof PLACES)[number]) => placeBlock(p, 400, 120, 1396, 900);
    expect(at("top-left").x).toBeLessThan(1396 / 2 - 400);
    expect(at("top-right").x + 400).toBeGreaterThan(1396 / 2 + 400);
    expect(at("top-left").y + 60).toBeLessThan(900 / 3);
    expect(at("bottom-left").y + 60).toBeGreaterThan((2 * 900) / 3);
    expect(at("middle-left").y + 60).toBeCloseTo(450, 5);
  });
  it("has one column on a phone: right is left", () => {
    expect(placeBlock("top-right", 200, 80, WIDE - 1, 800).x).toBe(placeBlock("top-left", 200, 80, WIDE - 1, 800).x);
  });
});

describe("the words' drift through a hand-off", () => {
  const box = (x: number, y: number) => ({ x, y, width: 100, height: 50 });
  it("goes a share of the way from one place towards the next, y up", () => {
    const [dx, dy] = driftBetween(box(0, 0), box(500, 400), 1000, 800);
    expect(dx).toBeCloseTo(0.5 * DRIFT_SHARE, 9);
    expect(dy).toBeCloseTo(-0.5 * DRIFT_SHARE, 9);
  });
  it("rises where two chapters share a place", () => {
    expect(driftBetween(box(10, 10), box(10, 10), 1000, 800)).toEqual([0, DRIFT_RISE]);
  });
});

describe("the window's letters", () => {
  it("fill nine tenths of the stage's width", () => {
    // A heading 200 px wide at 100 px type, on a stage 1000 wide and tall enough: 450 px type.
    expect(windowSize(200, 100, 1000, 5000)).toBeCloseTo(450, 9);
  });
  it("are held to two fifths of the stage's height, a short word on a wide screen", () => {
    expect(windowSize(50, 100, 2000, 700)).toBeCloseTo((0.4 * 700) / 0.7, 9);
  });
  it("draw nothing larger than the height allows for an empty heading", () => {
    expect(windowSize(0, 100, 1000, 700)).toBeCloseTo(400, 9);
  });
});
