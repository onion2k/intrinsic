// Draws a timeline frame with WebGL2: the scene on screen and, during a
// transition, the one being cut to, each into a target of its own, then
// one compose pass to the canvas. A WebGPU renderer would meet the same
// Renderer interface, and main.ts would pick between them.

import type { Palette } from "../palette";
import { TRANSITIONS, type Frame } from "../timeline/timeline";
import compose from "./shaders/compose.frag?raw";
import prelude from "./shaders/prelude.glsl?raw";
import vertex from "./shaders/fullscreen.vert?raw";
import { createWords, type Rect, type Words } from "./words";

export type { Rect };

export interface RenderInput {
  readonly frame: Frame;
  /** Seconds of ambient motion, added to the scene's time. */
  readonly clock: number;
  /** 0 on the beat, from the clock and the playhead (beatPhaseAt). */
  readonly beatPhase: number;
  /** 0 when motion is reduced, so nothing pulses. */
  readonly motion: number;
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
}

export interface Renderer {
  readonly kind: "webgl2";
  resize(width: number, height: number): void;
  render(input: RenderInput): void;
  /** Mean and spread of brightness, and of colour, over a grid of points, for tests. */
  measure(): Measure;
  /** Draws the chapters' words into their scenes (the default) or leaves them out. */
  setWords(on: boolean): void;
  /** Draws the words' halo and bend without their glyphs, so a test can tell the glyphs apart. */
  setGlyphs(on: boolean): void;
  /** A chapter's text block, in CSS pixels from the top left. */
  wordsRect(chapterIndex: number): Rect;
  /** Lays the words out again from the page. */
  rebuildWords(): void;
  /** Like measure(), inside a rectangle of CSS pixels from the top left. */
  measureRect(rect: Rect): Measure;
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
  sections: readonly Element[] = [],
): Renderer | null {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;

  let lost = false;
  let width = 1;
  let height = 1;
  let programs = new Map<string, Program>();
  let composeProgram: Program;
  let targets: [Target, Target];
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

  const freeTargets = () => {
    for (const t of targets ?? []) {
      gl.deleteTexture(t.texture);
      gl.deleteFramebuffer(t.framebuffer);
    }
  };

  // Everything the context holds, built again after a context is restored.
  const build = () => {
    programs = new Map(Object.entries(scenes).map(([id, body]) => [id, link(gl, `${prelude}\n${body}`, id)]));
    composeProgram = link(gl, compose, "compose");
    gl.bindVertexArray(gl.createVertexArray());
    targets = [makeTarget(), makeTarget()];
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

  // Reads a 16x16 grid of pixels inside a rectangle (canvas pixels, y up).
  const sampleRect = (x0: number, y0: number, w: number, h: number): Measure => {
    const n = 16;
    const px = new Uint8Array(4);
    const values: number[] = [];
    let chroma = 0;
    let chromatic = 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const sx = Math.min(width - 1, Math.max(0, Math.floor(x0 + ((x + 0.5) / n) * w)));
        const sy = Math.min(height - 1, Math.max(0, Math.floor(y0 + ((y + 0.5) / n) * h)));
        gl.readPixels(sx, sy, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const r = px[0]! / 255, g = px[1]! / 255, b = px[2]! / 255;
        values.push((r + g + b) / 3);
        const gap = Math.max(r, g, b) - Math.min(r, g, b);
        chroma = Math.max(chroma, gap);
        if (gap > 0.1) chromatic++;
      }
    }
    const mean = values.reduce((s, v) => s + v, 0) / values.length;
    const spread = Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length);
    return { mean, spread, chroma, chromaticShare: chromatic / values.length, values };
  };

  // Words for a chapter; the scenes use unit 2 for A and 3 for B, the compose pass 0 and 1.
  const wordsFor = (chapterIndex: number) => (wordsOn && chapterIndex < sections.length ? words.texture(chapterIndex) : null) ?? empty;

  const drawScene = (target: Target, scene: string, input: RenderInput, local: number, seed: number, chapterIndex: number, unit: number) => {
    const p = programs.get(scene);
    if (!p) throw new Error(`No scene "${scene}"`);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.viewport(0, 0, width, height);
    gl.useProgram(p.program);
    const f = input.frame;
    gl.uniform2f(uniform(gl, p, "uResolution"), width, height);
    gl.uniform1f(uniform(gl, p, "uTime"), input.clock + f.position);
    gl.uniform1f(uniform(gl, p, "uLocal"), local);
    gl.uniform1f(uniform(gl, p, "uBeat"), f.beat);
    gl.uniform1f(uniform(gl, p, "uBeatPhase"), input.motion > 0 ? input.beatPhase : 1);
    gl.uniform1f(uniform(gl, p, "uSeed"), seed);
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, wordsFor(chapterIndex));
    gl.uniform1i(uniform(gl, p, "uWords"), unit);
    gl.uniform1f(uniform(gl, p, "uGlyphs"), glyphsOn ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    kind: "webgl2",
    get lost() {
      return lost;
    },
    resize(w, h) {
      if (w === width && h === height) return;
      width = Math.max(1, w);
      height = Math.max(1, h);
      canvas.width = width;
      canvas.height = height;
      if (lost) return;
      freeTargets();
      targets = [makeTarget(), makeTarget()];
      words.rebuild(width, height);
    },
    render(input) {
      if (lost) return;
      const f = input.frame;
      const [a, b] = targets;
      drawScene(a, f.chapter.scene, input, f.local, f.seed, f.chapterIndex, 2);
      if (f.next) drawScene(b, f.next.scene, input, 0, f.nextSeed, f.chapterIndex + 1, 3);

      const c = composeProgram;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.useProgram(c.program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, a.texture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, b.texture);
      gl.uniform1i(uniform(gl, c, "uA"), 0);
      gl.uniform1i(uniform(gl, c, "uB"), 1);
      gl.uniform2f(uniform(gl, c, "uResolution"), width, height);
      gl.uniform1f(uniform(gl, c, "uMix"), f.next ? f.mix : 0);
      gl.uniform1i(uniform(gl, c, "uKind"), TRANSITIONS.indexOf(f.chapter.transition));
      gl.uniform1f(uniform(gl, c, "uSeed"), f.seed);
      gl.uniform1f(uniform(gl, c, "uAberration"), f.aberration);
      gl.uniform1f(uniform(gl, c, "uPulse"), input.motion * (1 - input.beatPhase) ** 4);
      gl.uniform1f(uniform(gl, c, "uTime"), input.motion > 0 ? input.clock : 0);
      gl.uniform1f(uniform(gl, c, "uGrain"), 0.035);
      gl.uniform3fv(uniform(gl, c, "uPaper"), input.palette.paper);
      gl.uniform3fv(uniform(gl, c, "uInk"), input.palette.ink);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    measure() {
      return sampleRect(0, 0, width, height);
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
    measureRect(rect) {
      const sx = width / (canvas.clientWidth || width);
      const sy = height / (canvas.clientHeight || height);
      return sampleRect(rect.x * sx, height - (rect.y + rect.height) * sy, rect.width * sx, rect.height * sy);
    },
  };
}
