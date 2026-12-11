import { describe, expect, it } from "vitest";
import { timeline as content } from "../../src/content/timeline";
import { sceneIds } from "../../src/scenes";
import { handoffKeys } from "../../src/scenes/handoffs";
import {
  beatPhaseAt,
  chapterStart,
  handoffFrame,
  handoffKeyOf,
  holds,
  sample,
  sceneFrame,
  sceneTime,
  validateTimeline,
  type Timeline,
} from "../../src/timeline/timeline";

// 120 bpm: half a second a beat, so the sums are easy to read. Position is
// counted in chapters: a hold is a whole number, and k + t is t through the
// hand-off out of chapter k.
const tl: Timeline = {
  bpm: 120,
  seed: 7,
  chapters: [
    { id: "a", scene: "rings", handoffBeats: 4, local: 0.25, aberration: 0 },
    { id: "b", scene: "grid", handoffBeats: 8, local: 0.5, aberration: 1 },
    { id: "c", scene: "orbit", handoffBeats: 8, local: 0.75, aberration: 0.5 },
  ],
};

describe("timeline", () => {
  it("counts position in chapters: a hold is a whole number, one per chapter", () => {
    expect(holds(tl)).toEqual([0, 1, 2]);
    expect(chapterStart(tl, "b")).toBe(1);
    expect(holds(content)).toEqual(content.chapters.map((_, i) => i));
  });

  it("draws a chapter alone at its hold", () => {
    const f = sample(tl, 1);
    expect(f.chapter.id).toBe("b");
    expect(f.next).toBeNull();
    expect(f.mix).toBe(0);
    expect(f.aberration).toBe(1);
  });

  it("is t through the hand-off at k + t", () => {
    const f = sample(tl, 0.25);
    expect(f.chapter.id).toBe("a");
    expect(f.next?.id).toBe("b");
    expect(f.mix).toBeCloseTo(0.25);
    expect(f.aberration).toBeCloseTo(0.25);
    const g = sample(tl, 1.5);
    expect([g.chapter.id, g.next?.id]).toEqual(["b", "c"]);
    expect(g.mix).toBeCloseTo(0.5);
    expect(g.aberration).toBeCloseTo(0.75);
  });

  it("is in the next chapter, alone, exactly at its hold", () => {
    const f = sample(tl, 1);
    expect([f.chapter.id, f.mix]).toEqual(["b", 0]);
  });

  it("clamps outside the film and holds the last chapter", () => {
    expect(sample(tl, -3).position).toBe(0);
    const end = sample(tl, 99);
    expect(end.position).toBe(2);
    expect(end.chapter.id).toBe("c");
    expect(end.next).toBeNull();
  });

  it("fixes each side's local at its chapter's own value, wherever the playhead is", () => {
    for (const p of [0, 0.1, 0.5, 0.99]) {
      const f = sample(tl, p);
      expect(f.local, `at ${p}`).toBe(0.25);
      expect(f.nextLocal, `at ${p}`).toBe(0.5);
    }
    expect(sample(tl, 1).local).toBe(0.5);
    expect(sample(tl, 2).local).toBe(0.75);
  });

  it("gives each chapter its own seed, the same every run", () => {
    expect(sample(tl, 0).seed).toBe(sample(tl, 0.5).seed);
    expect(sample(tl, 0).seed).not.toBe(sample(tl, 1).seed);
    expect(sample(tl, 0.5).nextSeed).toBe(sample(tl, 1).seed);
  });

  it("gives the site's chapters their aberration", () => {
    expect(content.chapters.map((c) => c.aberration)).toEqual([
      0, 0, 0.1, 0.15, 0.1, 0.2, 0.2, 0.25, 0.25, 0.25, 0.25, 0.6, 0.6, 0.5, 0.5, 0.4, 0.6, 0.6, 0.8, 0.5, 0.5, 0.45, 0.4, 0.4,
    ]);
  });

  it("draws the film's first two chapters in black and white, and gives the rest their tones", () => {
    const tones = content.chapters.map((c) => c.tone ?? "mono");
    expect(tones.slice(0, 2)).toEqual(["mono", "mono"]);
    expect(tones).toEqual([
      "mono", "mono", "signal", "press", "mono", "ember", "spectrum", "mono", "mono", "mono", "mono",
      "mono", "violet", "mono", "mono", "sea", "mono", "acid", "mono", "rose", "mono", "dusk", "mono", "mono",
    ]);
  });

  // Dazzle and crossing were dropped (the user, 2026-12-11), but their ids had been given out as
  // addresses: each names the chapter that now stands where it stood.
  it("keeps the retired chapters' ids, each naming a chapter", () => {
    expect(content.retired).toEqual({ dazzle: "conveyor", crossing: "conveyor" });
    expect(content.chapters.map((c) => c.id)).not.toContain("dazzle");
    expect(content.chapters.map((c) => c.id)).not.toContain("crossing");
  });

  it("refuses a retired id that names no chapter, or one still in use, by name", () => {
    expect(() => validateTimeline({ ...tl, retired: { old: "nope" } }, sceneIds, handoffKeys)).toThrow(/"old".*"nope"/);
    expect(() => validateTimeline({ ...tl, retired: { [tl.chapters[0]!.id]: tl.chapters[1]!.id } }, sceneIds, handoffKeys)).toThrow(/still in use/);
  });

  it("refuses timelines that cannot be played, by name", () => {
    const bad = (patch: object) => ({ ...tl, chapters: [{ ...tl.chapters[0]!, ...patch }] });
    expect(() => validateTimeline(bad({ scene: "nope" }), sceneIds, handoffKeys)).toThrow(/unknown scene "nope"/);
    expect(() => validateTimeline(bad({ handoffBeats: 0 }), sceneIds, handoffKeys)).toThrow(/more than 0 beats/);
    expect(() => validateTimeline(bad({ local: 2 }), sceneIds, handoffKeys)).toThrow(/local/);
    expect(() => validateTimeline(bad({ aberration: 2 }), sceneIds, handoffKeys)).toThrow(/aberration/);
    expect(() => validateTimeline({ ...tl, bpm: 0 }, sceneIds, handoffKeys)).toThrow(/bpm/);
    expect(() => validateTimeline({ ...tl, chapters: [] }, sceneIds, handoffKeys)).toThrow(/no chapters/);
    expect(() => validateTimeline({ ...tl, chapters: [tl.chapters[0]!, tl.chapters[0]!] }, sceneIds, handoffKeys)).toThrow(/twice/);
  });

  // Criterion 4 of the first plan: a neighbouring pair of chapters with no hand-off is refused, by name.
  it("refuses an adjacent pair with no hand-off, naming it", () => {
    const two: Timeline = {
      ...tl,
      chapters: [tl.chapters[0]!, { ...tl.chapters[1]!, scene: "orbit" }],
    };
    expect(() => validateTimeline(two, sceneIds, handoffKeys)).toThrow(/rings>orbit/);
    expect(() => validateTimeline(two, sceneIds, handoffKeys)).toThrow(/"a".*"b"/);
    expect(() => validateTimeline(two, sceneIds, [...handoffKeys, "rings>orbit"])).not.toThrow();
  });

  it("refuses the site's timeline when any one hand-off is missing", () => {
    for (const key of handoffKeys) {
      const without = handoffKeys.filter((k) => k !== key);
      expect(() => validateTimeline(content, sceneIds, without), key).toThrow(key);
    }
  });

  it("asks for exactly the site's twenty-three hand-offs, in order", () => {
    const keys = content.chapters.slice(0, -1).map((c, i) => handoffKeyOf(c, content.chapters[i + 1]!));
    expect(keys).toEqual([
      "rings>grid", "grid>shift", "shift>weave", "weave>floor", "floor>whirl", "whirl>conveyor",
      "conveyor>orbit", "orbit>shade", "shade>skin", "skin>slice", "slice>tunnel", "tunnel>kaleido", "kaleido>drift", "drift>coil",
      "coil>lagoon", "lagoon>spiral", "spiral>vortex", "vortex>prism", "prism>bloom", "bloom>echo", "echo>tide", "tide>moire", "moire>rings",
    ]);
  });

  it("makes a frame at a hand-off's t, with both chapters, whatever t is", () => {
    const f0 = handoffFrame(tl, "a", 0);
    expect([f0.chapter.id, f0.next?.id, f0.mix, f0.position]).toEqual(["a", "b", 0, 0]);
    const f1 = handoffFrame(tl, "a", 1);
    expect([f1.chapter.id, f1.next?.id, f1.mix, f1.position]).toEqual(["a", "b", 1, 1]);
    expect(handoffFrame(tl, "b", 0.5).position).toBe(1.5);
    expect(handoffFrame(tl, "a", 0.5).aberration).toBeCloseTo(0.5);
    expect(handoffFrame(tl, "a", 0.5).nextLocal).toBe(0.5);
    expect(() => handoffFrame(tl, "c", 0.5)).toThrow(/no hand-off/i);
  });

  it("makes a frame of one chapter's own scene at any position, with nothing handed off", () => {
    const f = sceneFrame(tl, "b", 0.5);
    expect([f.chapter.id, f.next, f.mix, f.position]).toEqual(["b", null, 0, 0.5]);
    expect(f.local).toBe(0.5);
    expect(sceneFrame(tl, "a", 0.5).local).toBe(0.25);
    expect(sceneFrame(tl, "a", 0.5).seed).toBe(handoffFrame(tl, "a", 0.5).seed);
    expect(sceneFrame(tl, "b", 0.5).seed).toBe(handoffFrame(tl, "a", 0.5).nextSeed);
    expect(() => sceneFrame(tl, "nope", 1)).toThrow(/no chapter/i);
  });

  it("accepts the site's own timeline", () => {
    expect(() => validateTimeline(content, sceneIds, handoffKeys)).not.toThrow();
  });
});

// Revision criterion 1: scene time is the clock. A scene's own motion runs at
// the clock's pace whatever the playhead does, so a move is never a
// fast-forward. Mutation: put back `clock + position`.
describe("scene time", () => {
  it("is the clock, at every position", () => {
    for (const p of [0, 0.3, 1, 1.5, 2, 2.7]) {
      expect(sceneTime(sample(tl, p), 5), `at ${p}`).toBe(5);
    }
    for (const t of [0, 0.5, 1]) expect(sceneTime(handoffFrame(tl, "a", t), 3.25), `hand-off at ${t}`).toBe(3.25);
    expect(sceneTime(sceneFrame(tl, "b", 0.9), 2)).toBe(2);
  });
  it("moves at the clock's pace, a second for a second", () => {
    const f = sample(tl, 0.4);
    expect(sceneTime(f, 11) - sceneTime(f, 10)).toBe(1);
  });
});

describe("beatPhaseAt", () => {
  it("is 0 on the beat and rises to 1 before the next, from the clock alone", () => {
    expect(beatPhaseAt(tl, 0)).toBeCloseTo(0);
    expect(beatPhaseAt(tl, 0.125)).toBeCloseTo(0.25);
    expect(beatPhaseAt(tl, 0.5)).toBeCloseTo(0);
    expect(beatPhaseAt(tl, 1.25)).toBeCloseTo(0.5);
  });
});
