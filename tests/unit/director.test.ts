import { describe, expect, it } from "vitest";
import { createDirector, JUMP_LEG_SECONDS, SETTLE_QUIET_SECONDS, STEP, travelSteps, WINDOW_EASE_SECONDS, WINDOW_HOLD_SECONDS, WINDOW_IN_SECONDS, windowAt } from "../../src/timeline/director";
import { holds, sample, type Timeline } from "../../src/timeline/timeline";

// 120 bpm, four beats a hand-off: two seconds, 120 steps. Position is in
// chapters, so the holds are 0, 1 and 2.
const tl: Timeline = {
  bpm: 120,
  seed: 1,
  chapters: [
    { id: "a", scene: "rings", handoffBeats: 4, local: 0.4, aberration: 0 },
    { id: "b", scene: "grid", handoffBeats: 6, local: 0.4, aberration: 0 },
    { id: "c", scene: "rings", handoffBeats: 4, local: 0.4, aberration: 0 },
  ],
};
const h = holds(tl);
const ONE = travelSteps(tl, 0, 1);

const run = (d: { step(): void }, steps: number) => {
  for (let i = 0; i < steps; i++) d.step();
};
const make = (reducedMotion = false) => createDirector(tl, { reducedMotion });

describe("travelSteps", () => {
  it("is the chapter's hand-off in beats, counted in whole steps, either way", () => {
    expect(ONE).toBe(Math.round(2 / STEP)); // 4 beats at 120 bpm
    expect(travelSteps(tl, 1, 2)).toBe(Math.round(3 / STEP)); // 6 beats
    expect(travelSteps(tl, 1, 0)).toBe(ONE); // backwards is the hand-off out of chapter a, reversed
    expect(travelSteps(tl, 2, 1)).toBe(travelSteps(tl, 1, 2));
  });
  it("plays a jump as each hand-off in turn, quicker, at the jump's own pace", () => {
    const leg = Math.ceil(JUMP_LEG_SECONDS / STEP);
    expect(travelSteps(tl, 0, 2)).toBe(2 * leg);
    expect(travelSteps(tl, 2, 0)).toBe(2 * leg);
    expect(travelSteps(tl, 0, 2)).toBeLessThan(ONE + travelSteps(tl, 1, 2));
  });
  it("is nothing for a move to the same hold", () => {
    expect(travelSteps(tl, 1, 1)).toBe(0);
  });
});

describe("director", () => {
  it("starts resting on the first hold", () => {
    const d = make();
    expect(d.position).toBe(h[0]);
    expect(d.hold).toBe(0);
    expect(d.travelling).toBe(false);
  });

  it("travels to the next hold in its hand-off's beats, eased, and lands exactly", () => {
    const d = make();
    d.go(1);
    expect(d.hold).toBe(1);
    expect(d.travelling).toBe(true);
    expect(d.position).toBe(h[0]); // nothing moves until stepped
    d.step();
    const first = d.position - h[0]!;
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan((h[1]! - h[0]!) * 0.001); // eased in: slow start
    run(d, ONE / 2 - 1);
    expect(d.position).toBeCloseTo((h[0]! + h[1]!) / 2, 6); // symmetrical at the midpoint
    run(d, ONE / 2 - 1);
    expect(d.travelling).toBe(true);
    d.step();
    expect(d.travelling).toBe(false);
    expect(d.position).toBe(h[1]);
  });

  it("eases like a sine, gentler than a cubic: a quarter of the way in, a seventh of the distance", () => {
    const d = make();
    d.go(1);
    run(d, ONE / 4);
    // (1 - cos(pi / 4)) / 2 = 0.146
    expect(d.position).toBeCloseTo(0.1464, 3);
  });

  it("is monotonic along the way", () => {
    const d = make();
    d.go(1);
    let last = d.position;
    for (let i = 0; i < ONE + 10; i++) {
      d.step();
      expect(d.position).toBeGreaterThanOrEqual(last);
      last = d.position;
    }
  });

  it("travels backwards too", () => {
    const d = make();
    d.seek(h[2]!);
    d.go(-1);
    run(d, travelSteps(tl, 2, 1) + 1);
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
    run(d, ONE + 1);
    expect(d.position).toBe(h[1]);
  });

  it("goTo travels to any hold, and refuses a bad index by name", () => {
    const d = make();
    d.goTo(2);
    expect(d.hold).toBe(2);
    run(d, travelSteps(tl, 0, 2) + 1);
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
    run(d, 60);
    expect(d.clock).toBeCloseTo(1);
  });

  it("keeps the clock running through a move, a step at a time, never faster", () => {
    const d = make();
    d.go(1);
    run(d, 30);
    expect(d.clock).toBeCloseTo(0.5);
  });

  // A hand-off eases a scene's clock-driven motion into the next one's from where the clock stood
  // when the move began, so the drift it adds is smooth: the director says when that was.
  it("says what the clock was when the move began, and holds it all the way", () => {
    const d = make();
    run(d, 30);
    d.go(1);
    expect(d.moveClock).toBeCloseTo(0.5);
    run(d, 40);
    expect(d.moveClock).toBeCloseTo(0.5);
    run(d, ONE);
    expect(d.moveClock).toBeCloseTo(0.5); // and after it lands, until the next
    d.go(1);
    expect(d.moveClock).toBeCloseTo(d.clock);
  });

  it("is 0 before any move, and a seek leaves it where it was", () => {
    const d = make();
    expect(d.moveClock).toBe(0);
    run(d, 12);
    d.seek(1.5);
    expect(d.moveClock).toBe(0);
  });

  it("starts the move clock where a test says a move begins, without moving", () => {
    const d = make();
    run(d, 12);
    const at = d.position;
    d.beginMove();
    expect(d.moveClock).toBeCloseTo(d.clock);
    expect(d.moveClock).toBeGreaterThan(0);
    expect(d.position).toBe(at);
    expect(d.travelling).toBe(false);
  });

  it("seeks at once to the nearest hold", () => {
    const d = make();
    d.seek(1.4);
    expect(d.position).toBe(1.4);
    expect(d.hold).toBe(1);
    expect(d.travelling).toBe(false);
    d.seek(1.6);
    expect(d.hold).toBe(2);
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
    run(d, 60);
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
    d.seek(1.3);
    expect(h).toContain(d.position);
  });
});

// Revision criterion 2: the move is the hand-off. From one hold, go(1) passes
// t from 0 to 1 and lands on the next hold, and no frame of it draws a scene
// other than A, the hand-off from A to B, or B.
describe("a move is the hand-off", () => {
  const frames = (d: ReturnType<typeof make>) => {
    const out = [sample(tl, d.position)];
    while (d.travelling) {
      d.step();
      out.push(sample(tl, d.position));
    }
    return out;
  };

  it("go(1) plays t from 0 to 1, never drawing anything but A, the hand-off or B", () => {
    const d = make();
    d.go(1);
    const fs = frames(d);
    expect(fs).toHaveLength(ONE + 1);
    expect(fs[0]).toMatchObject({ chapter: { id: "a" }, next: null, mix: 0 });
    for (const f of fs.slice(0, -1)) {
      expect(f.chapter.id, "A, until it lands").toBe("a");
      expect(f.next === null || f.next.id === "b").toBe(true);
    }
    // t only rises, and covers the whole of 0 to 1.
    const mixes = fs.slice(0, -1).map((f) => f.mix);
    for (let i = 1; i < mixes.length; i++) expect(mixes[i]!).toBeGreaterThanOrEqual(mixes[i - 1]!);
    expect(mixes.at(-1)!).toBeGreaterThan(0.99);
    // It lands on B alone.
    expect(fs.at(-1)).toMatchObject({ chapter: { id: "b" }, next: null, mix: 0 });
    expect(fs.at(-1)!.position).toBe(1);
  });

  it("goes back as the same hand-off reversed, t from 1 to 0", () => {
    const d = make();
    d.seek(1);
    d.go(-1);
    const fs = frames(d);
    for (const f of fs.slice(1, -1)) expect([f.chapter.id, f.next?.id]).toEqual(["a", "b"]);
    const mixes = fs.slice(1, -1).map((f) => f.mix);
    for (let i = 1; i < mixes.length; i++) expect(mixes[i]!).toBeLessThanOrEqual(mixes[i - 1]!);
    expect(mixes[0]!).toBeGreaterThan(0.99);
    expect(fs.at(-1)).toMatchObject({ chapter: { id: "a" }, next: null });
  });

  it("a jump plays each hand-off in turn, and never a chapter it did not pass", () => {
    const d = make();
    d.goTo(2);
    const pairs: string[] = [];
    const fs = frames(d);
    for (const f of fs) {
      const key = f.next ? `${f.chapter.id}>${f.next.id}` : f.chapter.id;
      if (pairs.at(-1) !== key) pairs.push(key);
    }
    // B may be drawn alone for a frame where the jump passes through it, or not.
    expect(pairs.filter((k) => k !== "b")).toEqual(["a", "a>b", "b>c", "c"]);
    expect(fs.every((f) => ["a", "b", "c"].includes(f.chapter.id))).toBe(true);
  });

  it("a jump backwards plays the hand-offs reversed, in turn", () => {
    const d = make();
    d.seek(2);
    d.goTo(0);
    const pairs: string[] = [];
    for (const f of frames(d)) {
      const key = f.next ? `${f.chapter.id}>${f.next.id}` : f.chapter.id;
      if (pairs.at(-1) !== key) pairs.push(key);
    }
    expect(pairs.filter((k) => k !== "b")).toEqual(["c", "b>c", "a>b", "a"]);
  });
});

// Free scrolling: the reader's wheel and swipes move the playhead as far as
// they go, a hand-off played part way, and once the input is quiet the film
// settles, eased, on the nearest hold, so the words are read at rest.
describe("scrubbing", () => {
  const quiet = Math.ceil(SETTLE_QUIET_SECONDS / STEP);
  it("moves the position at once by the chapters asked, and counts as travelling until it settles", () => {
    const d = make();
    d.scrub(0.3);
    expect(d.position).toBeCloseTo(h[0]! + 0.3, 9);
    expect(d.travelling).toBe(true);
    expect(d.hold).toBe(0);
    d.scrub(0.3);
    expect(d.position).toBeCloseTo(h[0]! + 0.6, 9);
    expect(d.hold).toBe(1);
  });
  it("waits for quiet, then settles on the nearest hold, eased, and lands exactly", () => {
    const d = make();
    d.scrub(0.7);
    run(d, quiet - 1);
    expect(d.position).toBeCloseTo(h[0]! + 0.7, 9);
    run(d, 1);
    const path: number[] = [];
    for (let i = 0; i < 400 && d.travelling; i++) {
      d.step();
      path.push(d.position);
    }
    expect(d.travelling).toBe(false);
    expect(d.position).toBe(h[1]);
    expect(d.hold).toBe(1);
    for (let i = 1; i < path.length; i++) expect(path[i]!).toBeGreaterThanOrEqual(path[i - 1]! - 1e-12);
    // A settle is short: under a second for the 0.3 of a chapter it had left to go.
    expect(path.length * STEP).toBeLessThan(1);
  });
  it("settles backwards to the hold behind when that is nearer", () => {
    const d = make();
    d.scrub(1.2);
    run(d, quiet + 400);
    expect(d.position).toBe(h[1]);
  });
  it("keeps waiting while the scrubbing goes on", () => {
    const d = make();
    for (let i = 0; i < 3; i++) {
      d.scrub(0.1);
      run(d, quiet - 2);
    }
    expect(d.position).toBeCloseTo(h[0]! + 0.3, 9);
    expect(d.travelling).toBe(true);
  });
  it("stops a move where it is, and scrubs on from there", () => {
    const d = make();
    d.go(1);
    run(d, ONE / 2);
    const mid = d.position;
    d.scrub(-0.1);
    expect(d.position).toBeCloseTo(mid - 0.1, 9);
    run(d, 2);
    expect(d.position).toBeCloseTo(mid - 0.1, 9);
  });
  it("stops at the ends of the film", () => {
    const d = make();
    d.scrub(-0.5);
    expect(d.position).toBe(h[0]);
    d.scrub(50);
    expect(d.position).toBe(h.at(-1));
    expect(d.hold).toBe(h.length - 1);
  });
  it("lets a key or the rail move on from part way, to the neighbour of the nearest hold", () => {
    const d = make();
    d.scrub(0.4);
    d.go(1);
    expect(d.hold).toBe(1);
    run(d, 400);
    expect(d.position).toBe(h[1]);
  });
  it("starts the move clock at the first scrub from rest, not at each", () => {
    const d = make();
    run(d, 30);
    d.scrub(0.1);
    const begun = d.moveClock;
    expect(begun).toBeCloseTo(30 * STEP, 9);
    run(d, 5);
    d.scrub(0.1);
    expect(d.moveClock).toBe(begun);
  });
  it("does nothing under reduced motion: moves there are a chapter at a time", () => {
    const d = make(true);
    d.scrub(0.6);
    expect(d.position).toBe(h[0]);
    expect(d.travelling).toBe(false);
  });
});

// The window: on arriving at a chapter its heading eases in over WINDOW_IN_SECONDS (since
// 2026-12-12, at the user's asking: it had opened at once), fills the screen, the picture seen
// only through the letters, for WINDOW_HOLD_SECONDS, then eases away over WINDOW_EASE_SECONDS. Only
// an arrival opens it: never a seek, a scrub, a move under way or reduced motion.
describe("the window", () => {
  const steps = (s: number) => Math.round(s / STEP);
  it("eases in from none on arrival, is whole for the hold, then eases away", () => {
    const whole = WINDOW_IN_SECONDS;
    expect(WINDOW_IN_SECONDS).toBeGreaterThan(0);
    expect(windowAt(0)).toBe(0);
    expect(windowAt(WINDOW_IN_SECONDS / 2)).toBeCloseTo(0.5, 9);
    expect(windowAt(whole)).toBe(1);
    expect(windowAt(whole + WINDOW_HOLD_SECONDS)).toBe(1);
    expect(windowAt(whole + WINDOW_HOLD_SECONDS + WINDOW_EASE_SECONDS / 2)).toBeCloseTo(0.5, 9);
    expect(windowAt(whole + WINDOW_HOLD_SECONDS + WINDOW_EASE_SECONDS)).toBe(0);
    expect(windowAt(Infinity)).toBe(0);
    expect(windowAt(-1)).toBe(0);
  });
  it("opens on arrival at a hold and closes by itself on the clock", () => {
    const d = make();
    expect(d.window).toBe(0);
    d.go(1);
    run(d, 10);
    expect(d.window).toBe(0);
    run(d, ONE);
    expect(d.travelling).toBe(false);
    expect(d.window).toBeGreaterThan(0);
    expect(d.window, "not whole on landing: it eases in").toBeLessThan(1);
    run(d, steps(WINDOW_IN_SECONDS));
    expect(d.window).toBe(1);
    run(d, steps(WINDOW_HOLD_SECONDS + WINDOW_EASE_SECONDS) + 1);
    expect(d.window).toBe(0);
  });
  it("opens on the first chapter when asked to, as the page does", () => {
    const d = createDirector(tl, { reducedMotion: false, windowOnOpen: true });
    expect(d.window).toBe(0);
    run(d, steps(WINDOW_IN_SECONDS));
    expect(d.window).toBe(1);
  });
  it("is closed by a seek, by scrubbing, and by a move setting off", () => {
    const d = make();
    d.go(1);
    run(d, ONE + 1 + steps(WINDOW_IN_SECONDS));
    expect(d.window).toBe(1);
    d.seek(h[1]!);
    expect(d.window).toBe(0);
    d.go(1);
    run(d, ONE * 2);
    expect(d.window).toBeGreaterThan(0);
    d.scrub(0.2);
    expect(d.window).toBe(0);
    d.go(-1);
    expect(d.window).toBe(0);
  });
  it("never opens under reduced motion", () => {
    const d = createDirector(tl, { reducedMotion: true, windowOnOpen: true });
    expect(d.window).toBe(0);
    d.go(1);
    expect(d.window).toBe(0);
  });
});
