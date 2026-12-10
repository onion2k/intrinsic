// Joins the pieces of a program's fragment shader as text: the prelude, the
// scene fields it uses, and a generated main(). Pure, so a test can read them.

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
