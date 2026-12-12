import { describe, expect, it } from "vitest";
import { MONO, linear, parseHex, readPalette, toneOf } from "../../src/palette";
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
  const sea = { "--tone-sea-paper": "#000", "--tone-sea-ink": "#00ffcc", "--tone-sea-ink2": "#0066ff", "--tone-sea-ink3": "#ff0000", "--tone-sea-edge": "#ffff00" };
  const print = { "--tone-cmy-paper": "#fff", "--tone-cmy-ink": "#00ffff", "--tone-cmy-ink2": "#ff00ff", "--tone-cmy-ink3": "#ffff00", "--tone-cmy-edge": "#000" };
  const tokens = { "--paper": "#000", "--ink": "#fff", ...sea, ...print };
  const palette = readPalette(style(tokens), ["sea", "cmy"]);
  it("reads the plain paper and ink as mono: every ink and the edge the plain ink", () => {
    const white = [1, 1, 1];
    expect(palette.tones[MONO]).toEqual({ paper: [0, 0, 0], ink: white, ink2: white, ink3: white, edge: white, light: [0, 0, 0], printInks: [white, white, white], print: 0 });
  });
  it("reads each named tone from its five tokens", () => {
    expect(palette.tones.sea!.ink).toEqual([0, 1, 0.8]);
    expect(palette.tones.sea!.ink2).toEqual([0, 0.4, 1]);
    expect(palette.tones.sea!.ink3).toEqual([1, 0, 0]);
    expect(palette.tones.sea!.edge).toEqual([1, 1, 0]);
  });
  it("prints the inks over each other on a light paper, and adds them on a dark one", () => {
    expect(palette.tones.sea!.print).toBe(0);
    expect(palette.tones.cmy!.print).toBe(1);
  });
  it("keeps a dark paper and a light one apart through a hand-off, to spread one over the other", () => {
    for (const mix of [0.25, 0.5, 0.75]) {
      const there = toneOf({ chapter: { tone: "sea" }, next: { tone: "cmy" }, mix }, palette);
      expect([there.paper, there.light], `${mix}`).toEqual([[0, 0, 0], [1, 1, 1]]);
      const back = toneOf({ chapter: { tone: "cmy" }, next: { tone: "sea" }, mix }, palette);
      expect([back.paper, back.light], `${mix} back`).toEqual([[0, 0, 0], [1, 1, 1]]);
      // And their inks: the dark side's lit, the light side's printed.
      expect([there.ink, there.printInks], `${mix} inks`).toEqual([palette.tones.sea!.ink, palette.tones.cmy!.printInks]);
    }
  });
  it("refuses a tone with a token missing, by its name", () => {
    expect(() => readPalette(style(tokens), ["ember"])).toThrow(/Tone "ember"/);
    const { ["--tone-sea-edge"]: _, ...noEdge } = tokens;
    expect(() => readPalette(style(noEdge), ["sea"])).toThrow(/Tone "sea"/);
  });
  it("draws a chapter with no tone in mono, and its own tone at rest", () => {
    expect(toneOf({ chapter: {}, next: null, mix: 0 }, palette)).toBe(palette.tones[MONO]);
    expect(toneOf({ chapter: { tone: "sea" }, next: null, mix: 0 }, palette)).toBe(palette.tones.sea);
  });
  it("mixes the two chapters' tones by the hand-off's t, exactly each at the ends", () => {
    const at = (mix: number) => toneOf({ chapter: { tone: "sea" }, next: { tone: "cmy" }, mix }, palette);
    expect(at(0)).toEqual(palette.tones.sea);
    expect(at(1)).toEqual(palette.tones.cmy);
    expect(at(0.5).edge[2]).toBeCloseTo(0, 9);
    const dark = (mix: number) => toneOf({ chapter: { tone: "sea" }, next: {}, mix }, palette);
    expect(dark(0.5).ink[0]).toBeCloseTo(0.5, 9);
    expect(dark(0.5).ink3[1]).toBeCloseTo(0.5, 9);
    expect(at(0.25).print).toBeCloseTo(0.25, 9);
  });
  it("refuses a tone the palette does not have, by its name", () => {
    expect(() => toneOf({ chapter: { tone: "nope" }, next: null, mix: 0 }, palette)).toThrow(/"nope"/);
  });
});

describe("the words' contrast", () => {
  // No words are drawn in the picture (since 2026-12-12): the page's words are the header and
  // footer bands, the plain ink on the plain paper, and the chapter's count in the band, the ink
  // at 0.6 over the paper (site.css). Each is held at 7:1 (WCAG AAA for text), read from the
  // tokens themselves, so the picture's inks are free to be as strong as they like.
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
  it("has tones to check, a light one among them", () => {
    expect(names.length).toBeGreaterThanOrEqual(6);
    expect(names.some((n) => luminance(token(`tone-${n}-paper`)) > 0.5)).toBe(true);
  });
  it("the bands' words, and the dimmed count, at least 7:1 on the paper", () => {
    const ink = token("ink"), paper = token("paper");
    expect(ratio(ink, paper)).toBeGreaterThanOrEqual(7);
    const dimmed = paper.map((p, i) => p + 0.6 * (ink[i]! - p));
    expect(ratio(dimmed, paper)).toBeGreaterThanOrEqual(7);
  });
});

// The compose pass mixes in linear light, and is handed its colours already linear: turned once
// a frame here, not at every pixel three times over (on SwiftShader that was 10 ms of a 34 ms frame).
describe("linear", () => {
  it("turns sRGB into linear light, by the standard's two pieces", () => {
    expect(linear([0, 1, 0.5])).toEqual([0, 1, expect.closeTo(0.214, 3)]);
    expect(linear([0.04, 0.2, 0.04045])[0]).toBeCloseTo(0.04 / 12.92, 6);
    expect(linear([0, 0.2, 0])[1]).toBeCloseTo(0.0331, 4);
  });
});
