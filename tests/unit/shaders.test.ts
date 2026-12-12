import { describe, expect, it } from "vitest";
import { scenes } from "../../src/scenes";
import { handoffs } from "../../src/scenes/handoffs";

// A bare fwidth can be 0 where a field is flat, and smoothstep(0, 0, d) is
// undefined: SwiftShader returns NaN, which drew hairlines through the
// orbit scene. Every fwidth is held to a floor.
const files = import.meta.glob<string>("/src/**/*.{frag,vert,glsl}", { query: "?raw", import: "default", eager: true });
// The hand-written shaders, and the scenes' and hand-offs' text written from the pose tables.
const sources = [
  ...Object.entries(files).map(([file, text]) => ({ file, text })),
  ...Object.entries(scenes).map(([id, text]) => ({ file: `scene ${id}`, text })),
  ...Object.entries(handoffs).map(([key, text]) => ({ file: `hand-off ${key}`, text })),
];

describe("shaders", () => {
  it("finds the shaders it checks", () => {
    expect(Object.keys(files).length, "hand-written").toBeGreaterThanOrEqual(5);
    expect(sources.length).toBeGreaterThanOrEqual(5 + 2 * 4);
  });
  it("never uses fwidth without a floor", () => {
    for (const { file, text } of sources) {
      const bare = text.split("\n").filter((l) => /fwidth\(/.test(l) && !/max\(fwidth\(/.test(l));
      expect(bare, file).toEqual([]);
    }
  });

  // The five scenes are one figure at five poses, and a hand-off moves the pose, so the
  // figure and what a hand-off draws it through have to be there to call.
  it("offers the figure, and a hand-off what it moves it through", () => {
    const text = (name: string) => Object.entries(files).find(([f]) => f.endsWith(name))![1];
    const prelude = text("prelude.glsl");
    for (const fn of ["float figure(vec2 p, Pose P, Side s)", "float waveAt(vec2 qc, float polar)", "Side sideBetween(Side a, Side b, float t)", "float fHalftone(vec2 q, float size, float roundness, float perPixel)", "float fNgon(vec2 p, float sides)"]) {
      expect(prelude, fn).toContain(fn);
    }
    // Shared by every chapter: the slow turn, the beat's pulse. The words push nothing.
    for (const shared of ["float figureTurn(Side s)", "float pulse()"]) expect(prelude, shared).toContain(shared);
    for (const gone of ["PULL", "wordsPull", "pull;"]) expect(prelude, gone).not.toContain(gone);
  });
  it("draws every scene through the figure, as a pose of its own", () => {
    expect(Object.keys(scenes).length).toBeGreaterThanOrEqual(4);
    for (const [id, text] of Object.entries(scenes)) {
      expect(text, id).toMatch(/const Pose POSE_[A-Z]+ = Pose\(/);
      expect(text, id).toMatch(/figure\(p0, POSE_[A-Z]+, s\)/);
    }
  });
});
