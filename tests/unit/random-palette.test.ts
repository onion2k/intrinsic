import { describe, expect, it } from "vitest";
import { MONO, parseHex, readPalette, toneOf } from "../../src/palette";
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

describe("tones", () => {
  const style = (tokens: Record<string, string>) => ({ getPropertyValue: (n: string) => tokens[n] ?? "" }) as unknown as CSSStyleDeclaration;
  const tokens = { "--paper": "#000", "--ink": "#fff", "--tone-sea-paper": "#001020", "--tone-sea-ink": "#00ffcc", "--tone-sea-ink2": "#0066ff" };
  const palette = readPalette(style(tokens), ["sea"]);
  it("reads the plain paper and ink as mono, and each named tone from its three tokens", () => {
    expect(palette.tones[MONO]).toEqual({ paper: [0, 0, 0], ink: [1, 1, 1], ink2: [1, 1, 1] });
    expect(palette.tones.sea!.ink).toEqual([0, 1, 0.8]);
    expect(palette.tones.sea!.ink2).toEqual([0, 0.4, 1]);
  });
  it("refuses a tone with a token missing, by its name", () => {
    expect(() => readPalette(style(tokens), ["ember"])).toThrow(/Tone "ember"/);
  });
  it("draws a chapter with no tone in mono, and its own tone at rest", () => {
    expect(toneOf({ chapter: {}, next: null, mix: 0 }, palette)).toBe(palette.tones[MONO]);
    expect(toneOf({ chapter: { tone: "sea" }, next: null, mix: 0 }, palette)).toBe(palette.tones.sea);
  });
  it("mixes the two chapters' tones by the hand-off's t, exactly each at the ends", () => {
    const at = (mix: number) => toneOf({ chapter: {}, next: { tone: "sea" }, mix }, palette);
    expect(at(0)).toEqual(palette.tones[MONO]);
    expect(at(1)).toEqual(palette.tones.sea);
    expect(at(0.5).ink[0]).toBeCloseTo(0.5, 9);
    expect(at(0.5).ink2[2]).toBeCloseTo(1, 9);
  });
  it("refuses a tone the palette does not have, by its name", () => {
    expect(() => toneOf({ chapter: { tone: "nope" }, next: null, mix: 0 }, palette)).toThrow(/"nope"/);
  });
});

describe("the tones' contrast", () => {
  // The words are drawn in whichever ink is under them, so each ink is held at 7:1 on its paper
  // (WCAG AAA for text), read from the tokens themselves.
  const css = Object.values(import.meta.glob<string>("/src/styles/tokens.css", { query: "?raw", import: "default", eager: true }))[0]!;
  const token = (name: string) => parseHex(new RegExp(`--${name}:\\s*(#[0-9a-f]+);`, "i").exec(css)![1]!);
  const luminance = (c: readonly number[]) => {
    const lin = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
  };
  const ratio = (a: readonly number[], b: readonly number[]) => {
    const [lo, hi] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (hi! + 0.05) / (lo! + 0.05);
  };
  const names = [...css.matchAll(/--tone-([a-z]+)-paper/g)].map((m) => m[1]!);
  it("has tones to check", () => expect(names.length).toBeGreaterThanOrEqual(6));
  for (const name of names) {
    it(`${name}: both inks at least 7:1 on its paper`, () => {
      const paper = token(`tone-${name}-paper`);
      expect(ratio(token(`tone-${name}-ink`), paper)).toBeGreaterThanOrEqual(7);
      expect(ratio(token(`tone-${name}-ink2`), paper)).toBeGreaterThanOrEqual(7);
    });
  }
});
