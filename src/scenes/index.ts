// Every scene the timeline may name. A scene is a signed field,
// `float field_<id>(vec2 p, Side s)`, in a fragment shader file with no
// main(): the renderer joins it to src/gl/shaders/prelude.glsl and writes the
// program's main() (a hold's, or a hand-off's: see ./handoffs). A new scene
// is added here and nowhere else.

import coil from "./coil.frag?raw";
import drift from "./drift.frag?raw";
import echo from "./echo.frag?raw";
import grid from "./grid.frag?raw";
import orbit from "./orbit.frag?raw";
import prism from "./prism.frag?raw";
import rings from "./rings.frag?raw";
import shade from "./shade.frag?raw";
import skin from "./skin.frag?raw";
import slice from "./slice.frag?raw";
import spiral from "./spiral.frag?raw";
import tunnel from "./tunnel.frag?raw";

export const scenes: Readonly<Record<string, string>> = { rings, grid, orbit, shade, skin, slice, tunnel, drift, coil, spiral, prism, echo };
export const sceneIds = Object.keys(scenes);
