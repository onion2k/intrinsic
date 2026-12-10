// Reads the colours the shaders draw with from the CSS tokens, so a colour
// is said once, in tokens.css, and the page and the picture agree. A chapter
// may name a tone (a paper and two inks, the second taking over towards the
// screen's edge); the rest are drawn in the plain paper and ink. Through a
// hand-off the two chapters' tones mix as their aberration does.

export type Rgb = readonly [number, number, number];

export interface Tone {
  readonly paper: Rgb;
  /** The ink at the screen's centre. */
  readonly ink: Rgb;
  /** The ink towards the screen's edge. */
  readonly ink2: Rgb;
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

/** Reads the paper, the ink and each named tone (--tone-<name>-paper, -ink, -ink2), refusing a tone with a token missing by name. */
export function readPalette(style: CSSStyleDeclaration, toneNames: readonly string[] = []): Palette {
  const token = (name: string) => parseHex(style.getPropertyValue(name));
  const paper = token("--paper");
  const ink = token("--ink");
  const tones: Record<string, Tone> = { [MONO]: { paper, ink, ink2: ink } };
  for (const name of toneNames) {
    if (name === MONO || tones[name]) continue;
    try {
      tones[name] = { paper: token(`--tone-${name}-paper`), ink: token(`--tone-${name}-ink`), ink2: token(`--tone-${name}-ink2`) };
    } catch (error) {
      throw new Error(`Tone "${name}": ${(error as Error).message}`);
    }
  }
  return { paper, ink, tones };
}

const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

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
  return { paper: mixRgb(a.paper, b.paper, t), ink: mixRgb(a.ink, b.ink, t), ink2: mixRgb(a.ink2, b.ink2, t) };
}
