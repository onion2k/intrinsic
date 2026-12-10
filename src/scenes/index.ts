// Every scene the timeline may name. A scene is a signed field,
// `float field_<id>(vec2 p, Side s)`, in a fragment shader file with no
// main(): the renderer joins it to src/gl/shaders/prelude.glsl and writes the
// program's main() (a hold's, or a hand-off's: see ./handoffs). A new scene
// is added here and nowhere else.

import grid from "./grid.frag?raw";
import orbit from "./orbit.frag?raw";
import rings from "./rings.frag?raw";
import tunnel from "./tunnel.frag?raw";

export const scenes: Readonly<Record<string, string>> = { rings, grid, orbit, tunnel };
export const sceneIds = Object.keys(scenes);
