import { describe, expect, it } from "vitest";
import { glslFloat, sceneSource } from "../../src/gl/sources";
import { NEUTRAL, pose, poseFields, poses } from "../../src/scenes/poses";
import { sceneIds, scenes } from "../../src/scenes";

// A scene is the figure at a pose, said once in src/scenes/poses.ts as its differences from a
// neutral pose; its shader's pose constant is written from it (src/gl/sources.ts), and read back
// here, field by field in the struct's order.
const prelude = Object.entries(import.meta.glob<string>("/src/gl/shaders/prelude.glsl", { query: "?raw", import: "default", eager: true }))[0]![1];

function shaderPose(id: string): number[] {
  const text = scenes[id] ?? "";
  const m = text.match(/const Pose POSE_[A-Z]+ = Pose\(([^)]*)\)/);
  expect(m, `${id}.frag has a pose constant`).not.toBeNull();
  return m![1]!.split(",").map((n) => Number(n.trim()));
}

describe("the poses", () => {
  it("has a pose for every scene and a scene for every pose", () => {
    expect(Object.keys(poses).sort()).toEqual([...sceneIds].sort());
  });
  it("writes each scene's pose into its shader, field by field", () => {
    for (const id of sceneIds) {
      const fromShader = shaderPose(id);
      expect(fromShader.every(Number.isFinite), id).toBe(true);
      expect(fromShader, id).toEqual(poseFields.map((f) => poses[id]![f]));
    }
  });
  it("starts each scene from the neutral pose, changing only what it names", () => {
    expect(pose({})).toEqual(NEUTRAL);
    expect(pose({ twirl: 1 })).toEqual({ ...NEUTRAL, twirl: 1 });
    expect(Object.keys(NEUTRAL)).toEqual([...poseFields]);
  });
  it("writes numbers as GLSL floats, and refuses a pose missing a field by its name", () => {
    expect([glslFloat(1), glslFloat(0), glslFloat(0.35), glslFloat(24)]).toEqual(["1.0", "0.0", "0.35", "24.0"]);
    expect(() => glslFloat(Number.NaN)).toThrow();
    const { glide: _, ...short } = NEUTRAL;
    expect(() => sceneSource("odd", short, poseFields)).toThrow(/"odd".*"glide"/);
  });
  it("lists the fields in the order the shader's struct has them", () => {
    const body = prelude.match(/struct Pose \{([^}]*)\}/)![1]!;
    const names = [...body.matchAll(/float (\w+);/g)].map((m) => m[1]);
    expect(names).toEqual([...poseFields]);
  });
});

// The first four chapters were drawn before the figure learned to spiral or echo, and the
// ten before the torus, and must go on being exactly the pictures they were: those
// abilities are 0 in each, so the figure never reaches the code that draws them.
describe("the figure's later abilities", () => {
  it("are off in the chapters that came before them", () => {
    for (const id of ["rings", "grid", "orbit", "tunnel"]) {
      expect(poses[id]!.spiral, id).toBe(0);
      expect(poses[id]!.echo, id).toBe(0);
    }
  });
  it("leave the torus off in the chapters drawn before it", () => {
    for (const id of ["rings", "grid", "orbit", "tunnel", "drift", "coil", "spiral", "prism", "echo"]) {
      expect([poses[id]!.solid, poses[id]!.skin, poses[id]!.tilt], id).toEqual([0, 0, 0]);
    }
  });
  it("are the last fields of the pose, in the order they were learned", () => {
    expect(poseFields.slice(-17)).toEqual([
      "spiral", "echo", "solid", "skin", "tilt", "persp", "twirl", "wobble", "kaleido",
      "inks", "inkBy", "border", "slide", "travel", "morph", "arcs", "glide",
    ]);
  });
  it("chooses the inks by one of the four ways the figure knows, a whole number", () => {
    for (const [id, p] of Object.entries(poses)) {
      expect([0, 1, 2, 3], id).toContain(p.inkBy);
      expect(p.inks >= 0 && p.inks <= 1, id).toBe(true);
    }
  });
  it("leave the colour and the tiles' motion off in every chapter drawn before them", () => {
    const before = ["rings", "grid", "floor", "orbit", "shade", "skin", "slice", "tunnel", "drift", "coil", "spiral", "prism", "echo"];
    for (const id of before) {
      const p = poses[id]!;
      expect([p.inks, p.border, p.slide, p.travel, p.morph, p.arcs, p.glide], id).toEqual([0, 0, 0, 0, 0, 0, 0]);
    }
  });
  it("leave the four plane warps off in every chapter drawn before them", () => {
    for (const id of ["rings", "grid", "orbit", "shade", "skin", "slice", "tunnel", "drift", "coil", "spiral", "prism", "echo"]) {
      expect([poses[id]!.persp, poses[id]!.twirl, poses[id]!.wobble, poses[id]!.kaleido], id).toEqual([0, 0, 0, 0]);
    }
  });
});
