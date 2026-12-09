// Reads the colours the shaders draw with from the CSS tokens, so a colour
// is said once, in tokens.css, and the page and the picture agree.

export type Rgb = readonly [number, number, number];

export interface Palette {
  readonly paper: Rgb;
  readonly ink: Rgb;
  readonly accentA: Rgb;
  readonly accentB: Rgb;
}

/** Parses #rgb or #rrggbb into 0..1 channels, and refuses anything else. */
export function parseHex(value: string): Rgb {
  const v = value.trim();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(v);
  const long = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(v);
  const parts = short ? short.slice(1).map((h) => h + h) : long?.slice(1);
  if (!parts) throw new Error(`Colour token "${value}" is not #rgb or #rrggbb`);
  return [0, 1, 2].map((i) => parseInt(parts[i]!, 16) / 255) as unknown as Rgb;
}

export function readPalette(style: CSSStyleDeclaration): Palette {
  const token = (name: string) => parseHex(style.getPropertyValue(name));
  return {
    paper: token("--paper"),
    ink: token("--ink"),
    accentA: token("--accent-a"),
    accentB: token("--accent-b"),
  };
}
