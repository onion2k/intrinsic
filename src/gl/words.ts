// The page's words, drawn once into a texture for each chapter so a scene
// can bend around them. The sections stay in the DOM, visually hidden, and
// are the only place the words and their type are said: this reads the text
// and the computed font of each heading and paragraph, lays them out with
// Canvas2D at the canvas's pixel size, and uploads the result. Red holds
// the glyphs, green a blurred halo over the padded text block, blue the
// heading again as large as the stage will take (the window's letters), on black.
// It is drawn on resize and when fonts load, never per frame. Each chapter's
// block sits in its own place on the screen (the section's data-place), and a hand-off carries the words part way from one
// place towards the next (driftBetween) as they melt.

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Words {
  texture(chapterIndex: number): WebGLTexture;
  /** The text block of a chapter in CSS pixels from the top left. */
  rect(chapterIndex: number): Rect;
  /** Lays every chapter out again for a canvas of this pixel size. */
  rebuild(width: number, height: number): void;
  dispose(): void;
}

/** A page this wide in CSS pixels or more gets the column at the left. */
export const WIDE = 700;
/** The halo's padding and blur, in the block's smallest em. Padding twice the blur keeps the text inside the full halo. */
const PAD = 2;
const BLUR = 1;

interface Line {
  readonly text: string;
  readonly font: string;
  readonly y: number;
}

interface Layout {
  readonly lines: Line[];
  readonly rect: Rect;
  readonly em: number;
  /** The heading's text and font, without its size, for the window's letters. */
  readonly heading: { readonly text: string; readonly font: (size: number) => string } | null;
}

/** The window's letters fill this share of the stage's width, and at most this share of its height. */
export const WINDOW_WIDTH = 0.9;
export const WINDOW_HEIGHT = 0.4;

/**
 * The size of type that sets a heading measured `measured` wide at `at` px to fill WINDOW_WIDTH of
 * the stage, held to WINDOW_HEIGHT of its height (a cap is about 0.7 of the size).
 */
export function windowSize(measured: number, at: number, stageWidth: number, stageHeight: number): number {
  const byWidth = measured > 0 ? (WINDOW_WIDTH * stageWidth * at) / measured : Infinity;
  return Math.min(byWidth, (WINDOW_HEIGHT * stageHeight) / 0.7);
}

const TEXT_SELECTOR = "h1, h2, p";

/** Where a chapter's words may sit. A phone has one column: left and right are the same place. */
export const PLACES = ["top-left", "top-right", "middle-left", "bottom-left", "bottom-right"] as const;
export type Place = (typeof PLACES)[number];

/** A section's place, from its data-place; anything unknown is refused by name rather than guessed. */
export function placeOf(value: string | undefined): Place {
  if (value === undefined || value === "") return "top-left";
  if ((PLACES as readonly string[]).includes(value)) return value as Place;
  throw new Error(`Unknown words place "${value}"`);
}

/**
 * The top left of a block of this size in its place, in CSS pixels of a stage this size. The
 * margins are a share of the stage, so every place is clear of its edges (the rail is outside
 * the stage); a block too tall for its place is held inside the stage from the top.
 */
export function placeBlock(place: Place, width: number, height: number, stageWidth: number, stageHeight: number): { x: number; y: number } {
  const wide = stageWidth >= WIDE;
  const marginX = (wide ? 0.08 : 0.06) * stageWidth;
  const top = (wide ? 0.16 : 0.1) * stageHeight;
  const bottom = stageHeight - (wide ? 0.14 : 0.08) * stageHeight - height;
  const right = wide && place.endsWith("right");
  const x = right ? stageWidth - marginX - width : marginX;
  const y = place.startsWith("bottom") ? bottom : place.startsWith("middle") ? (stageHeight - height) / 2 : top;
  return { x: Math.max(marginX * 0.5, x), y: Math.max(0, Math.min(y, stageHeight - height)) };
}

/** How far, as a share of the way between two places, the words travel through a hand-off. */
export const DRIFT_SHARE = 0.35;
/** Where two chapters share a place, the words rise this share of the stage's height instead. */
export const DRIFT_RISE = 0.05;

/**
 * The drift of a hand-off's words in the picture's 0..1 units (y up): A's block slides by s times
 * this as it melts out, and B's comes in from (1 - s) times it behind, so each end is exactly
 * the chapter's own.
 */
export function driftBetween(a: Rect, b: Rect, stageWidth: number, stageHeight: number): [number, number] {
  const dx = (b.x + b.width / 2 - (a.x + a.width / 2)) / stageWidth;
  const dy = -(b.y + b.height / 2 - (a.y + a.height / 2)) / stageHeight;
  if (Math.hypot(dx, dy) < 0.02) return [0, DRIFT_RISE];
  return [dx * DRIFT_SHARE, dy * DRIFT_SHARE];
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const trial = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(trial).width > maxWidth) {
      out.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) out.push(line);
  return out;
}

function layoutSection(
  ctx: CanvasRenderingContext2D,
  section: Element,
  cssWidth: number,
  cssHeight: number,
  ratio: number,
): Layout {
  const wide = cssWidth >= WIDE;
  const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const maxCss = wide ? Math.min(34 * rootSize, 0.44 * cssWidth) : 0.88 * cssWidth;
  const maxWidth = maxCss * ratio;

  const lines: Line[] = [];
  let heading: Layout["heading"] = null;
  let y = 0;
  let widest = 0;
  let em = 0;
  const elements = Array.from(section.querySelectorAll(TEXT_SELECTOR));
  elements.forEach((el, i) => {
    const style = getComputedStyle(el);
    const size = (parseFloat(style.fontSize) || 16) * ratio;
    const lineHeight = (Number.isFinite(parseFloat(style.lineHeight)) ? parseFloat(style.lineHeight) : (parseFloat(style.fontSize) || 16) * 1.2) * ratio;
    const font = `${style.fontStyle === "italic" ? "italic " : ""}${style.fontWeight} ${size}px ${style.fontFamily}`;
    if (!heading && /^H[12]$/.test(el.tagName)) {
      heading = {
        text: (el.textContent ?? "").replace(/\s+/g, " ").trim(),
        font: (px: number) => `${style.fontStyle === "italic" ? "italic " : ""}${style.fontWeight} ${px}px ${style.fontFamily}`,
      };
    }
    ctx.font = font;
    // The halo is measured in the paragraph's em, the smallest type in the block.
    em = em ? Math.min(em, size) : size;
    for (const text of wrap(ctx, (el.textContent ?? "").replace(/\s+/g, " ").trim(), maxWidth)) {
      lines.push({ text, font, y: y + lineHeight / 2 });
      widest = Math.max(widest, ctx.measureText(text).width);
      y += lineHeight;
    }
    if (i < elements.length - 1) y += (parseFloat(style.marginBottom) || 0) * ratio;
  });
  const place = placeOf((section as HTMLElement).dataset?.place);
  const at = placeBlock(place, widest / ratio, y / ratio, cssWidth, cssHeight);
  const rect: Rect = { x: at.x, y: at.y, width: widest / ratio, height: y / ratio };
  return { lines, rect, em: em || 16 * ratio, heading };
}

function drawLayout(ctx: CanvasRenderingContext2D, layout: Layout, width: number, height: number, ratio: number, padEm: number, blurEm: number) {
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, height);

  // The halo: the block's bounds, padded and blurred, pure green.
  const { rect } = layout;
  const pad = padEm * layout.em;
  const blur = blurEm * layout.em;
  const hx = rect.x * ratio - pad, hy = rect.y * ratio - pad;
  const hw = rect.width * ratio + pad * 2, hh = rect.height * ratio + pad * 2;
  ctx.fillStyle = "#0f0";
  if (typeof (ctx as { filter?: unknown }).filter === "string") {
    ctx.filter = `blur(${blur}px)`;
    ctx.fillRect(hx, hy, hw, hh);
    ctx.filter = "none";
  } else {
    // No ctx.filter: the shadow of a box drawn off screen is the blur.
    ctx.save();
    ctx.shadowColor = "#0f0";
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = width + hw;
    ctx.fillRect(hx - (width + hw), hy, hw, hh);
    ctx.restore();
  }

  // The glyphs, pure red, added so they stay whole over the halo.
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = "#f00";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  for (const line of layout.lines) {
    ctx.font = line.font;
    ctx.fillText(line.text, rect.x * ratio, rect.y * ratio + line.y);
  }
  // The window's letters, pure blue: the heading centred, as large as the stage takes.
  if (layout.heading) {
    const at = 100;
    ctx.font = layout.heading.font(at);
    const size = windowSize(ctx.measureText(layout.heading.text).width, at, width, height);
    ctx.font = layout.heading.font(size);
    ctx.fillStyle = "#00f";
    ctx.textAlign = "center";
    ctx.fillText(layout.heading.text, width / 2, height / 2);
    ctx.textAlign = "left";
  }
  ctx.globalCompositeOperation = "source-over";
}

export function createWords(gl: WebGL2RenderingContext, sections: readonly Element[]): Words {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: false })!;
  let textures: (WebGLTexture | null)[] = sections.map(() => null);
  let rects: Rect[] = sections.map(() => ({ x: 0, y: 0, width: 0, height: 0 }));
  let size = { width: 1, height: 1 };
  let disposed = false;

  const free = () => {
    for (const t of textures) if (t) gl.deleteTexture(t);
    textures = sections.map(() => null);
  };

  const rebuild = (width: number, height: number) => {
    if (disposed) return;
    size = { width, height };
    free();
    canvas.width = width;
    canvas.height = height;
    const element = gl.canvas as HTMLCanvasElement;
    const cssWidth = element.clientWidth || width;
    const cssHeight = element.clientHeight || height;
    const ratio = width / cssWidth;
    sections.forEach((section, i) => {
      const layout = layoutSection(ctx, section, cssWidth, cssHeight, ratio);
      drawLayout(ctx, layout, width, height, ratio, PAD, BLUR);
      rects[i] = layout.rect;
      const texture = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      // Mip levels, so a hand-off can read a blurred copy of the glyphs to melt them (textureLod).
      // A hold reads the picture at one texel to the pixel, which is level 0 of the nearest-level filter.
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      textures[i] = texture;
    });
  };

  // Type arriving late changes every line's width.
  void document.fonts?.ready.then(() => rebuild(size.width, size.height));

  return {
    texture: (i) => textures[i]!,
    rect: (i) => rects[i]!,
    rebuild,
    dispose() {
      disposed = true;
      free();
    },
  };
}
