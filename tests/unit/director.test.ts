import { describe, expect, it } from "vitest";
import { createDirector, STEP } from "../../src/timeline/director";
import { restPoint, type Timeline } from "../../src/timeline/timeline";

const tl: Timeline = {
  bpm: 120,
  seed: 1,
  chapters: [
    { id: "a", scene: "rings", beats: 8, transition: "iris", transitionBeats: 2, colour: 0 },
    { id: "b", scene: "grid", beats: 8, transition: "cut", transitionBeats: 0, colour: 0 },
  ],
};

const run = (d: { step(): void }, seconds: number) => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) d.step();
};

describe("director", () => {
  it("closes on its target, eased, and arrives", () => {
    const d = createDirector(tl, { follow: 3, reducedMotion: false });
    d.setTarget(4);
    d.step();
    expect(d.position).toBeGreaterThan(0);
    expect(d.position).toBeLessThan(0.5);
    run(d, 10);
    expect(d.position).toBe(4);
  });

  it("keeps an ambient clock", () => {
    const d = createDirector(tl, { follow: 3, reducedMotion: false });
    run(d, 1);
    expect(d.clock).toBeCloseTo(1);
  });

  it("clamps its target to the film", () => {
    const d = createDirector(tl, { follow: 3, reducedMotion: false });
    d.setTarget(100);
    expect(d.target).toBe(8);
  });

  it("with reduced motion, cuts between rest points and freezes the clock", () => {
    const d = createDirector(tl, { follow: 3, reducedMotion: true });
    d.setTarget(5);
    d.step();
    expect(d.position).toBe(restPoint(tl, 5));
    run(d, 1);
    expect(d.clock).toBe(0);
  });

  it("seeks at once", () => {
    const d = createDirector(tl, { follow: 3, reducedMotion: false });
    d.seek(3);
    expect(d.position).toBe(3);
  });
});
