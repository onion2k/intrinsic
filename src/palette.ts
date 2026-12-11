// Reads the colours the shaders draw with from the CSS tokens, so a colour
// is said once, in tokens.css, and the page and the picture agree. A chapter
// may name a tone: a paper, three inks the figure chooses between (the first
// two also graded from the centre to the screen's edge) and an edge colour for
// borders; the rest are drawn in the plain paper and ink. On a dark paper the
// inks add as light; on a light one they print over each other, as inks do.
// The words are drawn in a colour of their own, not the picture's (the plain
// ink on a dark paper, the plain paper on a light one: compose.frag), so the
// inks may be as strong as they like. Through a hand-off the two chapters' tones mix
// as their aberration does.

export type Rgb = readonly [number, number, number];

export interface Tone {
  readonly paper: Rgb;
  /** The ink at the screen's centre. */
  readonly ink: Rgb;
  /** The ink towards the screen's edge, and the figure's second ink. */
  readonly ink2: Rgb;
  /** The figure's third ink. */
  readonly ink3: Rgb;
  /** A border's colour, round a shape drawn in the inks. */
  readonly edge: Rgb;
  /**
   * The light paper the inks print on. A tone's own paper is dark or light; through a hand-off
   * from a dark tone to a light one, `paper` stays the dark one's and this is the light one's,
   * and the light spreads over the dark as `print` goes 0 to 1, never passing through grey.
   */
  readonly light: Rgb;
  /** The inks printed on the light paper: kept apart from the dark side's as `light` is. */
  readonly printInks: readonly [Rgb, Rgb, Rgb];
  /** 1 on a light paper, where the inks print over each other; 0 on a dark one, where they add. */
  readonly print: number;
}

export interface Palette {
  readonly paper: Rgb;
  readonly ink: Rgb;
  /** Each named tone, and "mono", the plain paper and ink. */
  readonly tones: Readonly<Record<string, Tone>>;
}


/** The tone a chapter that names none is drawn in. */
export const MONO = "mono";

/** Parses #rgb or #rrggbb into 0..1 channels, and refuses anything else. */
export function parseHex(value: string): Rgb {
  const v = value.trim();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(v);
  const long = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(v);
  const parts = short ? short.slice(1).map((h) => h + h) : long?.slice(1);
  if (!parts) throw new Error(`Colour token "${value}" is not #rgb or #rrggbb`);
  return [0, 1, 2].map((i) => parseInt(parts[i]!, 16) / 255) as unknown as Rgb;
}

/**
 * An sRGB colour in linear light, as the compose pass mixes. Turned here once a frame: in the
 * shader it was every pixel, three times over, and on SwiftShader a third of the frame.
 */
export function linear(c: Rgb): Rgb {
  return c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as unknown as Rgb;
}

/** WCAG's relative luminance of an sRGB colour, 0..1. */
export function luminance(c: Rgb): number {
  const lin = linear(c);
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

/**
 * Reads the paper, the ink and each named tone (--tone-<name>-paper, -ink, -ink2, -ink3, -edge),
 * refusing a tone with a token missing by name.
 */
export function readPalette(style: CSSStyleDeclaration, toneNames: readonly string[] = []): Palette {
  const token = (name: string) => parseHex(style.getPropertyValue(name));
  const paper = token("--paper");
  const ink = token("--ink");
  const tones: Record<string, Tone> = { [MONO]: { paper, ink, ink2: ink, ink3: ink, edge: ink, light: paper, printInks: [ink, ink, ink], print: 0 } };
  for (const name of toneNames) {
    if (name === MONO || tones[name]) continue;
    try {
      const own = token(`--tone-${name}-paper`);
      const light = luminance(own) > 0.5;
      tones[name] = {
        paper: own,
        ink: token(`--tone-${name}-ink`),
        ink2: token(`--tone-${name}-ink2`),
        ink3: token(`--tone-${name}-ink3`),
        edge: token(`--tone-${name}-edge`),
        light: own,
        printInks: [token(`--tone-${name}-ink`), token(`--tone-${name}-ink2`), token(`--tone-${name}-ink3`)],
        print: light ? 1 : 0,
      };
    } catch (error) {
      throw new Error(`Tone "${name}": ${(error as Error).message}`);
    }
  }
  return { paper, ink, tones };
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** The colours a frame is drawn in: its chapter's tone, mixed into the next one's by the hand-off's t. */
export function toneOf(
  frame: { readonly chapter: { readonly tone?: string }; readonly next: { readonly tone?: string } | null; readonly mix: number },
  palette: Palette,
): Tone {
  const find = (name: string | undefined) => {
    const tone = palette.tones[name ?? MONO];
    if (!tone) throw new Error(`No tone "${name}" in the palette`);
    return tone;
  };
  const a = find(frame.chapter.tone);
  if (!frame.next) return a;
  const b = find(frame.next.tone);
  const t = Math.min(Math.max(frame.mix, 0), 1);
  // Each end is exactly its chapter's own tone.
  if (t === 0) return a;
  if (t === 1) return b;
  // A dark paper and a light one are not mixed: each keeps its own, and print spreads one over
  // the other. Two of a kind mix as everything else does.
  const darkA = a.print < 0.5, darkB = b.print < 0.5;
  const paper = darkA === darkB ? mixRgb(a.paper, b.paper, t) : darkA ? a.paper : b.paper;
  const light = darkA === darkB ? mixRgb(a.light, b.light, t) : darkA ? b.light : a.light;
  const same = darkA === darkB;
  const lit = same ? null : darkA ? a : b;
  const printed = same ? null : darkA ? b : a;
  const inks = (x: Tone, y: Tone, k: 0 | 1 | 2) => mixRgb(x.printInks[k], y.printInks[k], t);
  return {
    paper,
    light,
    ink: lit ? lit.ink : mixRgb(a.ink, b.ink, t),
    ink2: lit ? lit.ink2 : mixRgb(a.ink2, b.ink2, t),
    ink3: lit ? lit.ink3 : mixRgb(a.ink3, b.ink3, t),
    printInks: printed ? printed.printInks : [inks(a, b, 0), inks(a, b, 1), inks(a, b, 2)],
    edge: mixRgb(a.edge, b.edge, t),
    print: a.print + (b.print - a.print) * t,
  };
}
