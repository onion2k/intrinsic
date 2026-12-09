import { describe, expect, it } from "vitest";
import { parseHex } from "../../src/palette";
import { createRandom, hashSeed } from "../../src/timeline/random";

describe("random", () => {
  it("gives the same run from the same seed, and a different one from another", () => {
    const a = createRandom(42);
    const b = createRandom(42);
    const c = createRandom(43);
    const runA = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(runA);
    expect([c(), c(), c()]).not.toEqual(runA);
    for (const v of runA) expect(v >= 0 && v < 1).toBe(true);
  });
  it("hashes a seed and index to a stable value", () => {
    expect(hashSeed(1, 2)).toBe(hashSeed(1, 2));
    expect(hashSeed(1, 2)).not.toBe(hashSeed(1, 3));
  });
});

describe("parseHex", () => {
  it("reads long and short forms, spaces trimmed", () => {
    expect(parseHex(" #ff0000 ")).toEqual([1, 0, 0]);
    expect(parseHex("#fff")).toEqual([1, 1, 1]);
  });
  it("refuses anything else by name", () => {
    expect(() => parseHex("red")).toThrow(/"red"/);
    expect(() => parseHex("rgb(0,0,0)")).toThrow(/not #rgb/);
  });
});
