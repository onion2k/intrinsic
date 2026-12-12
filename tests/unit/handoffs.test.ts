import { describe, expect, it } from "vitest";
import { handoffKeys, handoffs } from "../../src/scenes/handoffs";
import { sceneIds } from "../../src/scenes";
import { poseFields, poses, slices } from "../../src/scenes/poses";

// A hand-off is src/scenes/handoffs/<from>-<to>.glsl, and the registry maps
// "<from>><to>" to its source. A file the registry forgets, or a key with no
// file, is a hand-off that never plays or a build that breaks.
const files = import.meta.glob<string>("/src/scenes/handoffs/*.glsl", { query: "?raw", import: "default", eager: true });

describe("the hand-off registry", () => {
  it("has a key for every file and a file for every key", () => {
    const fromFiles = Object.keys(files).map((f) => f.split("/").at(-1)!.replace(/\.glsl$/, "").replace("-", ">"));
    expect(fromFiles.length).toBeGreaterThanOrEqual(4);
    expect([...handoffKeys].sort()).toEqual(fromFiles.sort());
  });
  it("names scenes that exist", () => {
    for (const key of handoffKeys) {
      const [from, to] = key.split(">");
      expect(sceneIds, key).toContain(from);
      expect(sceneIds, key).toContain(to);
    }
  });
  // stage(), the words' melt, went with the block of words (2026-12-11): a hand-off draws none, and
  // since 2026-12-12 nothing draws words over the picture at all.
  it("gives each hand-off the one function the renderer calls, and no words' staging", () => {
    for (const [key, source] of Object.entries(handoffs)) {
      expect(source, key).toMatch(/float handoff\(vec2 \w+, Side a, Side b, float t\)/);
      expect(source, key).not.toMatch(/float stage\(/);
    }
  });
});

// A hand-off is the figure's pose moving, one parameter at a time: each is A's value
// before its slice and B's after it, and no two slices overlap, so the reader is never
// shown two things changing at once. The table is in TypeScript (src/scenes/poses.ts)
// and said again in each hand-off's shader, and the two are held equal here.
describe("a hand-off changes one thing at a time", () => {
  const keyOf = (file: string) => file.split("/").at(-1)!.replace(/\.glsl$/, "").replace("-", ">");
  const shaderSlices = (source: string) =>
    [...source.matchAll(/P\.(\w+) = mix\(A\.\w+, B\.\w+, ramp\(t, ([0-9.]+), ([0-9.]+)\)\);/g)].map((m) => ({ param: m[1], from: Number(m[2]), to: Number(m[3]) }));

  it("has a slice table for every hand-off", () => {
    expect(Object.keys(slices).sort()).toEqual([...handoffKeys].sort());
  });
  it("never has two slices at once, each inside 0 to 1, in order", () => {
    for (const [key, list] of Object.entries(slices)) {
      let at = 0;
      for (const s of list) {
        expect(s.from, key).toBeGreaterThanOrEqual(at);
        expect(s.to, key).toBeGreaterThan(s.from);
        at = s.to;
      }
      expect(at, key).toBeLessThanOrEqual(1);
    }
  });
  it("moves exactly the parameters that differ between the two poses, each once", () => {
    const sceneOf = (key: string) => key.split(">").map((id) => poses[id]!) as [typeof poses[string], typeof poses[string]];
    for (const [key, list] of Object.entries(slices)) {
      const [a, b] = sceneOf(key);
      const moved = list.map((s) => s.param);
      expect(new Set(moved).size, `${key} moves a parameter twice`).toBe(moved.length);
      expect([...moved].sort(), key).toEqual(poseFields.filter((f) => a![f] !== b![f]).sort());
    }
  });
  it("is said the same in each hand-off's shader", () => {
    for (const [file, source] of Object.entries(files)) {
      expect(shaderSlices(source), file).toEqual(slices[keyOf(file)]!.map((s) => ({ ...s })));
    }
  });
  it("sets no parameter of the pose except through a slice", () => {
    for (const [file, source] of Object.entries(files)) {
      const assigned = [...source.matchAll(/\bP\.(\w+) =/g)].length;
      expect(assigned, file).toBe(shaderSlices(source).length);
    }
  });
});
