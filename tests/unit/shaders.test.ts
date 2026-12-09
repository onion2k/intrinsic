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
});
