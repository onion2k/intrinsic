import { describe, expect, it } from "vitest";

// A bare fwidth can be 0 where a field is flat, and smoothstep(0, 0, d) is
// undefined: SwiftShader returns NaN, which drew hairlines through the
// orbit scene. Every fwidth is held to a floor.
const files = import.meta.glob<string>("/src/**/*.{frag,vert,glsl}", { query: "?raw", import: "default", eager: true });
const sources = Object.entries(files).map(([file, text]) => ({ file, text }));

describe("shaders", () => {
  it("finds the shaders it checks", () => {
    expect(sources.length).toBeGreaterThanOrEqual(7);
  });
  it("never uses fwidth without a floor", () => {
    for (const { file, text } of sources) {
      const bare = text.split("\n").filter((l) => /fwidth\(/.test(l) && !/max\(fwidth\(/.test(l));
      expect(bare, file).toEqual([]);
    }
  });

  // A hand-off turns one figure into another by driving the scenes' own parameters,
  // so what it drives has to be there to call: the shared machinery in the prelude and
  // each scene's helpers taking explicit values (the holds' look is held by the pictures).
  it("offers a hand-off the helpers it builds on", () => {
    const text = (name: string) => Object.entries(files).find(([f]) => f.endsWith(name))![1];
    const prelude = text("prelude.glsl");
    for (const fn of ["fNgon(vec2 p, float sides)", "fHalftone(vec2 q, float size, float roundness)", "converge(float rateDiff, float k, float period)", "bound(float f)"]) {
      expect(prelude, fn).toContain(`float ${fn}`);
    }
    const scene = (name: string, fns: string[]) => fns.forEach((fn) => expect(text(name), `${name}: ${fn}`).toContain(fn));
    scene("rings.frag", ["float rings_phaseOf(", "float rings_gravity(", "float rings_disc(", "vec2 rings_mass("]);
    scene("grid.frag", ["float grid_swellBy(", "vec2 grid_qWith(", "float grid_turn("]);
    scene("orbit.frag", ["float orbit_fieldWith("]);
    scene("tunnel.frag", ["float tunnel_fieldWith(", "float tunnel_around(", "float tunnel_depth("]);
  });
});
