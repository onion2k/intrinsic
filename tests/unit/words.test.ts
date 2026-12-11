import { describe, expect, it } from "vitest";
import { BORDER_EDGE_PX, BORDER_LINE_PX, windowSize } from "../../src/gl/words";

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

describe("the letters' border", () => {
  it("is a line with a wider edge under it, so the edge shows either side of the line", () => {
    expect(BORDER_LINE_PX).toBeGreaterThan(0);
    expect(BORDER_EDGE_PX).toBeGreaterThanOrEqual(2 * BORDER_LINE_PX);
  });
});
