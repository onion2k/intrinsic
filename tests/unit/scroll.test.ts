import { describe, expect, it } from "vitest";
import { scrollToPosition } from "../../src/timeline/scroll";

const anchors = [
  { scroll: 100, position: 0 },
  { scroll: 300, position: 10 },
  { scroll: 400, position: 30 },
];

describe("scrollToPosition", () => {
  it("is linear between anchors", () => {
    expect(scrollToPosition(200, anchors)).toBe(5);
    expect(scrollToPosition(350, anchors)).toBe(20);
  });
  it("holds before the first anchor and after the last", () => {
    expect(scrollToPosition(0, anchors)).toBe(0);
    expect(scrollToPosition(999, anchors)).toBe(30);
  });
  it("lands on an anchor exactly", () => {
    expect(scrollToPosition(300, anchors)).toBe(10);
  });
  it("copes with no anchors and with two at one scroll", () => {
    expect(scrollToPosition(50, [])).toBe(0);
    expect(scrollToPosition(100, [anchors[0]!, { scroll: 100, position: 4 }])).toBe(0);
    expect(scrollToPosition(101, [anchors[0]!, { scroll: 100, position: 4 }])).toBe(4);
  });
});
