import { describe, expect, it } from "vitest";
import { timeline as content } from "../../src/content/timeline";
import { sceneIds } from "../../src/scenes";
import {
  chapterStart,
  beatPhaseAt,
  chapterStarts,
  duration,
  holds,
  restPoint,
  sample,
  validateTimeline,
  type Timeline,
} from "../../src/timeline/timeline";

// 120 bpm: half a second a beat, so the sums are easy to read.
const tl: Timeline = {
  bpm: 120,
  seed: 7,
  chapters: [
    { id: "a", scene: "rings", beats: 8, transition: "iris", transitionBeats: 2, aberration: 0 },
    { id: "b", scene: "grid", beats: 4, transition: "cut", transitionBeats: 0, aberration: 1 },
  ],
};

describe("timeline", () => {
  it("lays chapters end to end", () => {
    expect(chapterStarts(tl)).toEqual([0, 4, 6]);
    expect(duration(tl)).toBe(6);
    expect(chapterStart(tl, "b")).toBe(4);
  });

  it("holds the first chapter with no transition before its last beats", () => {
    const f = sample(tl, 2);
    expect(f.chapter.id).toBe("a");
    expect(f.local).toBeCloseTo(0.5);
    expect(f.mix).toBe(0);
    expect(f.next).toBeNull();
  });

  it("runs the transition over the chapter's last beats", () => {
    const f = sample(tl, 3.5);
    expect(f.chapter.id).toBe("a");
    expect(f.next?.id).toBe("b");
    expect(f.mix).toBeCloseTo(0.5);
    expect(f.aberration).toBeCloseTo(0.5);
  });

  it("is in the next chapter exactly at its start", () => {
    const f = sample(tl, 4);
    expect(f.chapter.id).toBe("b");
    expect(f.mix).toBe(0);
    expect(f.aberration).toBe(1);
  });

  it("clamps outside the film and holds the last chapter", () => {
    expect(sample(tl, -3).position).toBe(0);
    const end = sample(tl, 99);
    expect(end.position).toBe(6);
    expect(end.chapter.id).toBe("b");
    expect(end.next).toBeNull();
  });

  it("counts beats and their phase", () => {
    const f = sample(tl, 1.25);
    expect(f.beat).toBeCloseTo(2.5);
    expect(f.beatPhase).toBeCloseTo(0.5);
  });

  it("gives each chapter its own seed, the same every run", () => {
    expect(sample(tl, 0).seed).toBe(sample(tl, 1).seed);
    expect(sample(tl, 0).seed).not.toBe(sample(tl, 5).seed);
    expect(sample(tl, 0).nextSeed).toBe(sample(tl, 5).seed);
  });

  it("rests halfway through the part before the transition", () => {
    expect(restPoint(tl, 3.9)).toBe(1.5);
    expect(restPoint(tl, 5)).toBe(5);
  });

  it("gives one hold per chapter, at its rest point", () => {
    expect(holds(tl)).toEqual([1.5, 5]);
    expect(holds(content)).toHaveLength(content.chapters.length);
  });

  it("gives the site's chapters their aberration", () => {
    expect(content.chapters.map((c) => c.aberration)).toEqual([0, 0, 0.25, 1, 0.4]);
  });

  it("refuses timelines that cannot be played, by name", () => {
    const bad = (patch: object) => ({ ...tl, chapters: [{ ...tl.chapters[0]!, ...patch }] });
    expect(() => validateTimeline(bad({ scene: "nope" }), sceneIds)).toThrow(/unknown scene "nope"/);
    expect(() => validateTimeline(bad({ transition: "fade" }), sceneIds)).toThrow(/unknown transition/);
    expect(() => validateTimeline(bad({ beats: 0 }), sceneIds)).toThrow(/more than 0 beats/);
    expect(() => validateTimeline(bad({ transitionBeats: 9 }), sceneIds)).toThrow(/transition must take/);
    expect(() => validateTimeline(bad({ aberration: 2 }), sceneIds)).toThrow(/aberration/);
    expect(() => validateTimeline({ ...tl, bpm: 0 }, sceneIds)).toThrow(/bpm/);
    expect(() => validateTimeline({ ...tl, chapters: [] }, sceneIds)).toThrow(/no chapters/);
    expect(() => validateTimeline({ ...tl, chapters: [tl.chapters[0]!, tl.chapters[0]!] }, sceneIds)).toThrow(/twice/);
  });

  it("accepts the site's own timeline", () => {
    expect(() => validateTimeline(content, sceneIds)).not.toThrow();
  });
});

describe("beatPhaseAt", () => {
  it("follows the playhead when the clock is still", () => {
    expect(beatPhaseAt(tl, 0, 1.25)).toBeCloseTo(0.5);
  });
  it("keeps moving with the clock while the playhead rests on a beat", () => {
    expect(beatPhaseAt(tl, 0, 3)).toBeCloseTo(0);
    expect(beatPhaseAt(tl, 0.125, 3)).toBeCloseTo(0.25);
    expect(beatPhaseAt(tl, 0.5, 3)).toBeCloseTo(0);
  });
});
