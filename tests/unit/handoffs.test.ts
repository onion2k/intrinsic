import { describe, expect, it } from "vitest";
import { handoffKeys, handoffs } from "../../src/scenes/handoffs";
import { sceneIds } from "../../src/scenes";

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
  it("gives each hand-off the two functions the renderer calls", () => {
    for (const [key, source] of Object.entries(handoffs)) {
      expect(source, key).toMatch(/float handoff\(vec2 \w+, Side a, Side b, float t\)/);
      expect(source, key).toMatch(/float stage\(vec2 p, float t\)/);
    }
  });
});
