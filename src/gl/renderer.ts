// Draws a timeline frame with WebGL2: the scene on screen and, during a
// transition, the one being cut to, each into a target of its own, then
// one compose pass to the canvas. A WebGPU renderer would meet the same
// Renderer interface, and main.ts would pick between them.

import type { Palette } from "../palette";
import { TRANSITIONS, type Frame } from "../timeline/timeline";
import compose from "./shaders/compose.frag?raw";
import prelude from "./shaders/prelude.glsl?raw";
import vertex from "./shaders/fullscreen.vert?raw";

export interface RenderInput {
  readonly frame: Frame;
  /** Seconds of ambient motion, added to the scene's time. */
  readonly clock: number;
  /** 0 when motion is reduced, so nothing pulses. */
  readonly motion: number;
  readonly palette: Palette;
}

export interface Renderer {
  readonly kind: "webgl2";
  resize(width: number, height: number): void;
  render(input: RenderInput): void;
  /** Mean and spread of brightness over a grid of points, for tests. */
  measure(): { mean: number; spread: number };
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
): Renderer | null {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;

  let lost = false;
  let width = 1;
  let height = 1;
  let programs = new Map<string, Program>();
  let composeProgram: Program;
  let targets: [Target, Target];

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

  const drawScene = (target: Target, scene: string, input: RenderInput, local: number, seed: number) => {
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
    gl.uniform1f(uniform(gl, p, "uBeatPhase"), input.motion > 0 ? f.beatPhase : 1);
    gl.uniform1f(uniform(gl, p, "uSeed"), seed);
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
    },
    render(input) {
      if (lost) return;
      const f = input.frame;
      const [a, b] = targets;
      drawScene(a, f.chapter.scene, input, f.local, f.seed);
      if (f.next) drawScene(b, f.next.scene, input, 0, f.nextSeed);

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
      gl.uniform1f(uniform(gl, c, "uColour"), f.colour);
      gl.uniform1f(uniform(gl, c, "uPulse"), input.motion * (1 - f.beatPhase) ** 4);
      gl.uniform1f(uniform(gl, c, "uTime"), input.motion > 0 ? input.clock : 0);
      gl.uniform1f(uniform(gl, c, "uGrain"), 0.035);
      gl.uniform3fv(uniform(gl, c, "uPaper"), input.palette.paper);
      gl.uniform3fv(uniform(gl, c, "uInk"), input.palette.ink);
      gl.uniform3fv(uniform(gl, c, "uAccentA"), input.palette.accentA);
      gl.uniform3fv(uniform(gl, c, "uAccentB"), input.palette.accentB);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    measure() {
      const n = 16;
      const px = new Uint8Array(4);
      const values: number[] = [];
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          gl.readPixels(Math.floor(((x + 0.5) / n) * width), Math.floor(((y + 0.5) / n) * height), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          values.push((px[0]! + px[1]! + px[2]!) / (3 * 255));
        }
      }
      const mean = values.reduce((s, v) => s + v, 0) / values.length;
      const spread = Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length);
      return { mean, spread };
    },
  };
}
