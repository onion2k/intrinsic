import { describe, expect, it } from "vitest";
import { createDirector, STEP, TRAVEL } from "../../src/timeline/director";
import { holds, type Timeline } from "../../src/timeline/timeline";

const tl: Timeline = {
  bpm: 120,
  seed: 1,
  chapters: [
    { id: "a", scene: "rings", beats: 8, transition: "iris", transitionBeats: 2, aberration: 0 },
    { id: "b", scene: "grid", beats: 8, transition: "iris", transitionBeats: 2, aberration: 0 },
    { id: "c", scene: "rings", beats: 8, transition: "cut", transitionBeats: 0, aberration: 0 },
  ],
};
const h = holds(tl);

const run = (d: { step(): void }, seconds: number) => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) d.step();
};
const make = (reducedMotion = false) => createDirector(tl, { reducedMotion });

describe("director", () => {
  it("starts resting on the first hold", () => {
    const d = make();
    expect(d.position).toBe(h[0]);
    expect(d.hold).toBe(0);
    expect(d.travelling).toBe(false);
  });

  it("travels to the next hold in 2.4s, eased, and lands exactly", () => {
    const d = make();
    d.go(1);
    expect(d.hold).toBe(1);
    expect(d.travelling).toBe(true);
    expect(d.position).toBe(h[0]); // nothing moves until stepped
    d.step();
    const first = d.position - h[0]!;
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan((h[1]! - h[0]!) * 0.001); // eased in: slow start
    run(d, TRAVEL / 2 - STEP);
    expect(d.position).toBeCloseTo((h[0]! + h[1]!) / 2, 6); // symmetrical at the midpoint
    run(d, TRAVEL / 2 - STEP);
    expect(d.travelling).toBe(true);
    d.step();
    expect(d.travelling).toBe(false);
    expect(d.position).toBe(h[1]);
  });

  it("is monotonic along the way", () => {
    const d = make();
    d.go(1);
    let last = d.position;
    for (let i = 0; i < 200; i++) {
      d.step();
      expect(d.position).toBeGreaterThanOrEqual(last);
      last = d.position;
    }
  });

  it("travels backwards too", () => {
    const d = make();
    d.seek(h[2]!);
    d.go(-1);
    run(d, TRAVEL + 0.1);
    expect(d.position).toBe(h[1]);
    expect(d.hold).toBe(1);
  });

  it("is a no-op at the ends", () => {
    const d = make();
    d.go(-1);
    expect(d.travelling).toBe(false);
    expect(d.hold).toBe(0);
    d.seek(h[2]!);
    d.go(1);
    expect(d.travelling).toBe(false);
    expect(d.hold).toBe(2);
  });

  it("ignores go and goTo while travelling", () => {
    const d = make();
    d.go(1);
    d.step();
    d.go(1);
    d.goTo(2);
    expect(d.hold).toBe(1);
    run(d, TRAVEL + 0.1);
    expect(d.position).toBe(h[1]);
  });

  it("goTo travels to any hold, and refuses a bad index by name", () => {
    const d = make();
    d.goTo(2);
    expect(d.hold).toBe(2);
    run(d, TRAVEL + 0.1);
    expect(d.position).toBe(h[2]);
    expect(() => d.goTo(3)).toThrow(/hold 3/);
    expect(() => d.goTo(-1)).toThrow(/hold -1/);
    expect(() => d.goTo(0.5)).toThrow(/hold 0.5/);
    expect(() => d.goTo(NaN)).toThrow(/hold NaN/);
  });

  it("goTo the hold it is on does nothing", () => {
    const d = make();
    d.goTo(0);
    expect(d.travelling).toBe(false);
  });

  it("keeps an ambient clock", () => {
    const d = make();
    run(d, 1);
    expect(d.clock).toBeCloseTo(1);
  });

  it("seeks at once to the nearest hold", () => {
    const d = make();
    d.seek(3);
    expect(d.position).toBe(3);
    expect(d.hold).toBe(h.reduce((best, p, i) => (Math.abs(p - 3) < Math.abs(h[best]! - 3) ? i : best), 0));
    expect(d.travelling).toBe(false);
  });

  it("seeking mid-travel stops the travel", () => {
    const d = make();
    d.go(1);
    d.step();
    d.seek(h[2]!);
    expect(d.travelling).toBe(false);
    expect(d.hold).toBe(2);
    d.step();
    expect(d.position).toBe(h[2]);
  });

  it("with reduced motion, lands at once and freezes the clock", () => {
    const d = make(true);
    d.go(1);
    expect(d.position).toBe(h[1]);
    expect(d.travelling).toBe(false);
    d.goTo(2);
    expect(d.position).toBe(h[2]);
    run(d, 1);
    expect(d.clock).toBe(0);
    expect(d.position).toBe(h[2]);
  });

  it("when motion becomes reduced mid-travel, settles on the hold it was heading for", () => {
    const d = make();
    d.go(1);
    d.step();
    d.setReducedMotion(true);
    expect(d.position).toBe(h[1]);
    expect(d.travelling).toBe(false);
  });

  it("when seeked under reduced motion, rests exactly on a hold", () => {
    const d = make(true);
    d.seek(3);
    expect(h).toContain(d.position);
  });
});
