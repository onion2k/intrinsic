// Every scene the timeline may name: the figure at a pose of its own, each pose said once in
// ./poses.ts. A scene's shader text, `float field_<id>(vec2 p, Side s)` with no main(), is
// written from its pose (src/gl/sources.ts); the renderer joins it to
// src/gl/shaders/prelude.glsl and writes the program's main() (a hold's, or a hand-off's: see
// ./handoffs). A new scene is a line in ./poses.ts and nowhere else.

import { sceneSource } from "../gl/sources";
import { poseFields, poses } from "./poses";

export const scenes: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(poses).map(([id, pose]) => [id, sceneSource(id, pose, poseFields)]),
);
export const sceneIds = Object.keys(scenes);
