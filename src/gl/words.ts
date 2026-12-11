// The page's words as the picture draws them: each chapter's heading, the window's letters, drawn
// once into a texture for each chapter. The sections stay in the DOM, visually hidden, and are
// the only place the words and their type are said: this reads each heading's text and computed
// font, sets it with Canvas2D at the canvas's pixel size, as large as the stage takes, and
// uploads the result. Blue holds the letters, red the line round them, and green the wider edge
// under the line, on black. It is drawn on resize and when fonts load, never per frame. Since
// 2026-12-11 the window is the only words the picture draws (the user: the block of text over
// each hold was redundant beside it), so there is no block, no halo and no melt.

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Words {
  texture(chapterIndex: number): WebGLTexture;
  /** The window's letters of a chapter, their bounds in CSS pixels from the top left. */
  rect(chapterIndex: number): Rect;
  /** Lays every chapter out again for a canvas of this pixel size. */
  rebuild(width: number, height: number): void;
  dispose(): void;
}

/** The window's letters fill this share of the stage's width, and at most this share of its height. */
export const WINDOW_WIDTH = 0.9;
export const WINDOW_HEIGHT = 0.4;

/**
 * The letters' border, in CSS pixels: a line in the words' colour, over an edge of paper three
 * times as wide, so a third shows either side of the line and it reads on black and on white
 * (chosen from the mocks, 2026-12-11).
 */
export const BORDER_LINE_PX = 3;
export const BORDER_EDGE_PX = 9;

/**
 * The size of type that sets a heading measured `measured` wide at `at` px to fill WINDOW_WIDTH of
 * the stage, held to WINDOW_HEIGHT of its height (a cap is about 0.7 of the size).
 */
export function windowSize(measured: number, at: number, stageWidth: number, stageHeight: number): number {
  const byWidth = measured > 0 ? (WINDOW_WIDTH * stageWidth * at) / measured : Infinity;
  return Math.min(byWidth, (WINDOW_HEIGHT * stageHeight) / 0.7);
}

interface Heading {
  readonly text: string;
  readonly font: (size: number) => string;
}

function headingOf(section: Element): Heading | null {
  const el = section.querySelector("h1, h2");
  if (!el) return null;
  const style = getComputedStyle(el);
  return {
    text: (el.textContent ?? "").replace(/\s+/g, " ").trim(),
    font: (px: number) => `${style.fontStyle === "italic" ? "italic " : ""}${style.fontWeight} ${px}px ${style.fontFamily}`,
  };
}

/** Draws a heading's letters, line and edge, centred, and returns their bounds in canvas pixels. */
function drawHeading(ctx: CanvasRenderingContext2D, heading: Heading | null, width: number, height: number, ratio: number): Rect {
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, height);
  if (!heading) return { x: 0, y: 0, width: 0, height: 0 };
  const at = 100;
  ctx.font = heading.font(at);
  const size = windowSize(ctx.measureText(heading.text).width, at, width, height);
  ctx.font = heading.font(size);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  // Each channel added on its own, so where they overlap each stays whole.
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = "#00f";
  ctx.fillText(heading.text, width / 2, height / 2);
  ctx.strokeStyle = "#0f0";
  ctx.lineWidth = BORDER_EDGE_PX * ratio;
  ctx.strokeText(heading.text, width / 2, height / 2);
  ctx.strokeStyle = "#f00";
  ctx.lineWidth = BORDER_LINE_PX * ratio;
  ctx.strokeText(heading.text, width / 2, height / 2);
  ctx.globalCompositeOperation = "source-over";
  const m = ctx.measureText(heading.text);
  const pad = BORDER_EDGE_PX * ratio;
  return {
    x: width / 2 - m.actualBoundingBoxLeft - pad,
    y: height / 2 - m.actualBoundingBoxAscent - pad,
    width: m.actualBoundingBoxLeft + m.actualBoundingBoxRight + 2 * pad,
    height: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + 2 * pad,
  };
}

export function createWords(gl: WebGL2RenderingContext, sections: readonly Element[]): Words {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: false })!;
  let textures: (WebGLTexture | null)[] = sections.map(() => null);
  const rects: Rect[] = sections.map(() => ({ x: 0, y: 0, width: 0, height: 0 }));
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
    const ratio = width / (element.clientWidth || width);
    sections.forEach((section, i) => {
      const box = drawHeading(ctx, headingOf(section), width, height, ratio);
      rects[i] = { x: box.x / ratio, y: box.y / ratio, width: box.width / ratio, height: box.height / ratio };
      const texture = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      // Read at one texel to the pixel: no mips.
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      textures[i] = texture;
    });
  };

  // Type arriving late changes every heading's width.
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
