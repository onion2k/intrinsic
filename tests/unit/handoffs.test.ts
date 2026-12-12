import { describe, expect, it } from "vitest";
import { handoffKeys, handoffs } from "../../src/scenes/handoffs";
import { sceneIds } from "../../src/scenes";
import { poseFields, poses, slices } from "../../src/scenes/poses";

// A hand-off is a row of slices in src/scenes/poses.ts, keyed "<from>><to>", and its shader is
// written from that row (src/gl/sources.ts). A key naming no scene is a build that breaks.
describe("the hand-off registry", () => {
  it("has a hand-off for every row of slices", () => {
    expect([...handoffKeys].sort()).toEqual(Object.keys(slices).sort());
    expect(handoffKeys.length).toBeGreaterThanOrEqual(4);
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
// shown two things changing at once. The table is in src/scenes/poses.ts, and each
// hand-off's shader is written from it: what the shader says is read back here.
describe("a hand-off changes one thing at a time", () => {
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
  it("is what each hand-off's written shader does, slice for slice, in order", () => {
    for (const [key, source] of Object.entries(handoffs)) {
      expect(shaderSlices(source), key).toEqual(slices[key]!.map((s) => ({ ...s })));
      const [from, to] = key.split(">") as [string, string];
      expect(source, key).toContain(`Pose A = POSE_${from.toUpperCase()};`);
      expect(source, key).toContain(`Pose B = POSE_${to.toUpperCase()};`);
    }
  });
  it("sets no parameter of the pose except through a slice", () => {
    for (const [key, source] of Object.entries(handoffs)) {
      const assigned = [...source.matchAll(/\bP\.(\w+) =/g)].length;
      expect(assigned, key).toBe(shaderSlices(source).length);
    }
  });
});
