// Joins the pieces of a program's fragment shader as text: the prelude, the
// scene fields it uses, and a generated main(). Pure, so a test can read them.
// A scene's field and a hand-off's drawing are written here too, from the tables
// in src/scenes/poses.ts, so a pose and a slice are each said once: a scene is
// `figure()` at its pose, and a hand-off is `figure()` at a pose moving from one
// scene's to the next's, one field a slice. Handed the tables, never importing
// them, as the gl layer reads no content.

import handoffMain from "./shaders/handoff.glsl?raw";
import holdMain from "./shaders/hold.glsl?raw";
import prelude from "./shaders/prelude.glsl?raw";

/** The program that draws one chapter at rest. */
export function holdSource(sceneId: string, scene: string): string {
  return `${prelude}\n${scene}\n${holdMain.replace("FIELD(", `field_${sceneId}(`)}`;
}

/** The program that draws a hand-off from one scene to another, in one pass. */
export function handoffSource(fromId: string, from: string, toId: string, to: string, handoff: string): string {
  const scenes = fromId === toId ? [from] : [from, to];
  return `${prelude}\n${scenes.join("\n")}\n${handoff}\n${handoffMain}`;
}

/** A number as a GLSL float literal: 1 is `1.0`, 0.35 is `0.35`. */
export function glslFloat(n: number): string {
  if (!Number.isFinite(n)) throw new Error(`${n} is not a number a shader can hold`);
  return Number.isInteger(n) ? n.toFixed(1) : String(n);
}

/** A scene's field: its pose as a constant, `POSE_<ID>`, and `field_<id>()`, the figure at it. */
export function sceneSource(id: string, pose: Readonly<Record<string, number>>, fields: readonly string[]): string {
  const name = `POSE_${id.toUpperCase()}`;
  const values = fields.map((f) => {
    if (!(f in pose)) throw new Error(`Scene "${id}" has no "${f}" in its pose`);
    return glslFloat(pose[f]!);
  });
  return [
    `const Pose ${name} = Pose(${values.join(", ")});`,
    ``,
    `float field_${id}(vec2 p0, Side s) {`,
    `  return figure(p0, ${name}, s);`,
    `}`,
    ``,
  ].join("\n");
}

/** One field easing over `from` to `to` of a hand-off's t. */
export interface SliceText {
  readonly param: string;
  readonly from: number;
  readonly to: number;
}

/**
 * A hand-off's drawing, `handoff()`: scene A's pose, then each slice moving one field to scene
 * B's over its stretch of t, in order, so at t = 0 it is A's picture and at t = 1 B's.
 */
export function handoffBody(fromId: string, toId: string, slices: readonly SliceText[]): string {
  return [
    `float handoff(vec2 p0, Side a, Side b, float t) {`,
    `  Pose A = POSE_${fromId.toUpperCase()};`,
    `  Pose B = POSE_${toId.toUpperCase()};`,
    `  Pose P = A;`,
    ...slices.map((s) => `  P.${s.param} = mix(A.${s.param}, B.${s.param}, ramp(t, ${glslFloat(s.from)}, ${glslFloat(s.to)}));`),
    `  Side s = sideBetween(a, b, t);`,
    `  return figure(p0, P, s);`,
    `}`,
    ``,
  ].join("\n");
}
