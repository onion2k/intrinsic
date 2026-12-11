// Draws a timeline frame with WebGL2: one scene program for a chapter at
// rest, or, during a hand-off, the one program for that pair of chapters,
// into a single target, then one compose pass to the canvas. A WebGPU
// renderer would meet the same Renderer interface, and main.ts would pick
// between them.

import { linear, toneOf, type Palette } from "../palette";
import { sceneTime, type Frame } from "../timeline/timeline";
import compose from "./shaders/compose.frag?raw";
import { handoffSource, holdSource } from "./sources";
import vertex from "./shaders/fullscreen.vert?raw";
import { createWords, driftBetween, type Rect, type Words } from "./words";

export type { Rect };

export interface RenderInput {
  readonly frame: Frame;
  /** Seconds of ambient motion: the scenes' time, and nothing else (sceneTime). */
  readonly clock: number;
  /** What the clock read when the move began (Director.moveClock): a hand-off's drift is measured from it. */
  readonly moveClock: number;
  /** 0 on the beat, from the clock alone (beatPhaseAt). */
  readonly beatPhase: number;
  /** 0 when motion is reduced, so nothing pulses. */
  readonly motion: number;
  /** The window (Director.window): at a hold, the picture seen only through the heading's big letters. */
  readonly window: number;
  readonly palette: Palette;
}

export interface Measure {
  readonly mean: number;
  readonly spread: number;
  /** The largest gap between a pixel's strongest and weakest channel, 0..1. */
  readonly chroma: number;
  /** The fraction of sampled pixels whose channel gap is above 0.1. */
  readonly chromaticShare: number;
  /** The grid's brightness samples, 16 by 16, row by row from the bottom. */
  readonly values: readonly number[];
  /** The same points' red, green and blue, 0..1, three to a point, in the same order. */
  readonly rgb: readonly number[];
}

/**
 * What a measurement reads. By default the drawing: the scene target's ink coverage, before
 * paper and ink are chosen, so a shape check measures the shape and not how it is coloured
 * (a deep blue ink on black reads as nearly paper on the screen). `output` reads the screen
 * as drawn, for the checks that are about colour.
 */
export interface MeasureOptions {
  readonly output?: boolean;
}

export interface Renderer {
  readonly kind: "webgl2";
  resize(width: number, height: number): void;
  render(input: RenderInput): void;
  /** Mean and spread of the drawing's coverage (or the screen's brightness), and colour, over a grid of points, for tests. */
  measure(options?: MeasureOptions): Measure;
  /** Draws the chapters' words into their scenes (the default) or leaves them out. */
  setWords(on: boolean): void;
  /** Draws the words' halo and bend without their glyphs, so a test can tell the glyphs apart. */
  setGlyphs(on: boolean): void;
  /** A chapter's text block, in CSS pixels from the top left. */
  wordsRect(chapterIndex: number): Rect;
  /** Lays the words out again from the page. */
  rebuildWords(): void;
  /** Like measure(), inside a rectangle of CSS pixels from the top left. */
  measureRect(rect: Rect, options?: MeasureOptions): Measure;
  /**
   * Waits until the GPU has done every draw asked of it. A test that steps many frames
   * without reading any queues the drawing, which then outlives the test and holds up the
   * next page's load; on a busy machine past its timeout.
   */
  finish(): void;
  readonly lost: boolean;
}

interface Program {
  readonly program: WebGLProgram;
  readonly uniforms: Map<string, WebGLUniformLocation | null>;
}

interface Target {
  readonly texture: WebGLTexture;
  readonly framebuffer: WebGLFramebuffer;
}

function compile(gl: WebGL2RenderingContext, type: number, source: string, label: string): WebGLShader {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    throw new Error(`Shader "${label}" failed to compile:\n${gl.getShaderInfoLog(shader)}`);
  }
  return shader;
}

function link(gl: WebGL2RenderingContext, fragment: string, label: string): Program {
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertex, "fullscreen"));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment, label));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(`Program "${label}" failed to link:\n${gl.getProgramInfoLog(program)}`);
  }
  return { program, uniforms: new Map() };
}

function uniform(gl: WebGL2RenderingContext, p: Program, name: string): WebGLUniformLocation | null {
  if (!p.uniforms.has(name)) p.uniforms.set(name, gl.getUniformLocation(p.program, name));
  return p.uniforms.get(name)!;
}

export function createWebGL2Renderer(
  canvas: HTMLCanvasElement,
  scenes: Readonly<Record<string, string>>,
  /** The hand-off sources by "from>to" scene ids: one program is built for each. */
  handoffs: Readonly<Record<string, string>>,
  sections: readonly Element[] = [],
): Renderer | null {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;

  let lost = false;
  let width = 1;
  let height = 1;
  let programs = new Map<string, Program>();
  let handoffPrograms = new Map<string, Program>();
  let composeProgram: Program;
  let target: Target;
  let words: Words;
  let empty: WebGLTexture;
  let wordsOn = true;
  let glyphsOn = true;

  const makeTarget = (): Target => {
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const framebuffer = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { texture, framebuffer };
  };

  const freeTarget = () => {
    if (!target) return;
    gl.deleteTexture(target.texture);
    gl.deleteFramebuffer(target.framebuffer);
  };

  // Everything the context holds, built again after a context is restored.
  const build = () => {
    programs = new Map(Object.entries(scenes).map(([id, body]) => [id, link(gl, holdSource(id, body), id)]));
    handoffPrograms = new Map(
      Object.entries(handoffs).map(([key, body]) => {
        const [from, to] = key.split(">") as [string, string];
        const a = scenes[from], b = scenes[to];
        if (a === undefined || b === undefined) throw new Error(`Hand-off "${key}" names a scene that does not exist`);
        return [key, link(gl, handoffSource(from, a, to, b, body), key)];
      }),
    );
    composeProgram = link(gl, compose, "compose");
    gl.bindVertexArray(gl.createVertexArray());
    target = makeTarget();
    // One texture of words per chapter, and an empty one for when they are off.
    words?.dispose();
    words = createWords(gl, sections);
    words.rebuild(width, height);
    empty = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, empty);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  };
  build();

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    lost = true;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    lost = false;
    build();
  });

  // Reads a 16x16 grid of pixels inside a rectangle (canvas pixels, y up), from the scene
  // target (its red channel is the coverage) or from the screen.
  const sampleRect = (x0: number, y0: number, w: number, h: number, options: MeasureOptions = {}): Measure => {
    const n = 16;
    const px = new Uint8Array(4);
    const values: number[] = [];
    const rgb: number[] = [];
    let chroma = 0;
    let chromatic = 0;
    const output = options.output === true;
    gl.bindFramebuffer(gl.FRAMEBUFFER, output ? null : target.framebuffer);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const sx = Math.min(width - 1, Math.max(0, Math.floor(x0 + ((x + 0.5) / n) * w)));
        const sy = Math.min(height - 1, Math.max(0, Math.floor(y0 + ((y + 0.5) / n) * h)));
        gl.readPixels(sx, sy, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const r = px[0]! / 255, g = px[1]! / 255, b = px[2]! / 255;
        values.push(output ? (r + g + b) / 3 : r);
        rgb.push(r, g, b);
        const gap = Math.max(r, g, b) - Math.min(r, g, b);
        chroma = Math.max(chroma, gap);
        if (gap > 0.1) chromatic++;
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const mean = values.reduce((s, v) => s + v, 0) / values.length;
    const spread = Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length);
    return { mean, spread, chroma, chromaticShare: chromatic / values.length, values, rgb };
  };

  // Words for a chapter; the scenes use unit 2 for A and 3 for B, the compose pass 0.
  const wordsFor = (chapterIndex: number) => (wordsOn && chapterIndex < sections.length ? words.texture(chapterIndex) : null) ?? empty;

  const bindWords = (p: Program, name: string, unit: number, chapterIndex: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, wordsFor(chapterIndex));
    gl.uniform1i(uniform(gl, p, name), unit);
  };

  // A chapter at rest (no `next`), or a hand-off from this chapter to the next, in one pass.
  const drawScene = (input: RenderInput) => {
    const f = input.frame;
    const key = f.next ? `${f.chapter.scene}>${f.next.scene}` : null;
    const p = key ? handoffPrograms.get(key) : programs.get(f.chapter.scene);
    if (!p) throw new Error(key ? `No hand-off "${key}"` : `No scene "${f.chapter.scene}"`);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.viewport(0, 0, width, height);
    gl.useProgram(p.program);
    gl.uniform2f(uniform(gl, p, "uResolution"), width, height);
    gl.uniform1f(uniform(gl, p, "uTime"), sceneTime(f, input.clock));
    gl.uniform1f(uniform(gl, p, "uClock0"), input.moveClock);
    gl.uniform1f(uniform(gl, p, "uBeatPhase"), input.motion > 0 ? input.beatPhase : 1);
    gl.uniform1f(uniform(gl, p, "uGlyphs"), glyphsOn ? 1 : 0);
    gl.uniform1f(uniform(gl, p, "uWindow"), f.next ? 0 : input.window);
    gl.uniform1f(uniform(gl, p, "uLocalA"), f.local);
    gl.uniform1f(uniform(gl, p, "uSeedA"), f.seed);
    bindWords(p, "uWordsA", 2, f.chapterIndex);
    if (f.next) {
      gl.uniform1f(uniform(gl, p, "uLocalB"), f.nextLocal);
      gl.uniform1f(uniform(gl, p, "uSeedB"), f.nextSeed);
      gl.uniform1f(uniform(gl, p, "uT"), f.mix);
      bindWords(p, "uWordsB", 3, f.chapterIndex + 1);
      const drift = driftBetween(words.rect(f.chapterIndex), words.rect(f.chapterIndex + 1), canvas.clientWidth || width, canvas.clientHeight || height);
      gl.uniform2f(uniform(gl, p, "uDrift"), drift[0], drift[1]);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const pixel = new Uint8Array(4);
  return {
    kind: "webgl2",
    get lost() {
      return lost;
    },
    finish() {
      // gl.finish() returns at once in Chromium; reading a pixel waits for the drawing.
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    },
    resize(w, h) {
      if (w === width && h === height) return;
      width = Math.max(1, w);
      height = Math.max(1, h);
      canvas.width = width;
      canvas.height = height;
      if (lost) return;
      freeTarget();
      target = makeTarget();
      words.rebuild(width, height);
    },
    render(input) {
      if (lost) return;
      const f = input.frame;
      drawScene(input);

      const c = composeProgram;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.useProgram(c.program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, target.texture);
      gl.uniform1i(uniform(gl, c, "uScene"), 0);
      gl.uniform2f(uniform(gl, c, "uResolution"), width, height);
      gl.uniform1f(uniform(gl, c, "uHandoff"), f.next ? f.mix : 0);
      gl.uniform1f(uniform(gl, c, "uSeed"), f.seed);
      gl.uniform1f(uniform(gl, c, "uAberration"), f.aberration);
      gl.uniform1f(uniform(gl, c, "uPulse"), input.motion * (1 - input.beatPhase) ** 4);
      gl.uniform1f(uniform(gl, c, "uTime"), input.motion > 0 ? input.clock : 0);
      gl.uniform1f(uniform(gl, c, "uGrain"), 0.035);
      // Every colour goes to the shader already in linear light, where compose mixes.
      const tone = toneOf(f, input.palette);
      gl.uniform3fv(uniform(gl, c, "uPaper"), linear(tone.paper));
      gl.uniform3fv(uniform(gl, c, "uInk"), linear(tone.ink));
      gl.uniform3fv(uniform(gl, c, "uInk2"), linear(tone.ink2));
      gl.uniform3fv(uniform(gl, c, "uInk3"), linear(tone.ink3));
      gl.uniform3fv(uniform(gl, c, "uEdge"), linear(tone.edge));
      gl.uniform3fv(uniform(gl, c, "uLight"), linear(tone.light));
      gl.uniform3fv(uniform(gl, c, "uPrint1"), linear(tone.printInks[0]));
      gl.uniform3fv(uniform(gl, c, "uPrint2"), linear(tone.printInks[1]));
      gl.uniform3fv(uniform(gl, c, "uPrint3"), linear(tone.printInks[2]));
      gl.uniform3fv(uniform(gl, c, "uWordsDark"), linear(input.palette.ink));
      gl.uniform3fv(uniform(gl, c, "uWordsLight"), linear(input.palette.paper));
      gl.uniform1f(uniform(gl, c, "uPrint"), tone.print);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    measure(options) {
      return sampleRect(0, 0, width, height, options);
    },
    setWords(on) {
      wordsOn = on;
    },
    setGlyphs(on) {
      glyphsOn = on;
    },
    wordsRect: (i) => words.rect(i),
    rebuildWords() {
      if (!lost) words.rebuild(width, height);
    },
    measureRect(rect, options) {
      const sx = width / (canvas.clientWidth || width);
      const sy = height / (canvas.clientHeight || height);
      return sampleRect(rect.x * sx, height - (rect.y + rect.height) * sy, rect.width * sx, rect.height * sy, options);
    },
  };
}
