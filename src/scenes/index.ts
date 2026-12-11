// Every scene the timeline may name. A scene is a signed field,
// `float field_<id>(vec2 p, Side s)`, in a fragment shader file with no
// main(): the renderer joins it to src/gl/shaders/prelude.glsl and writes the
// program's main() (a hold's, or a hand-off's: see ./handoffs). A new scene
// is added here and nowhere else.

import bloom from "./bloom.frag?raw";
import coil from "./coil.frag?raw";
import conveyor from "./conveyor.frag?raw";
import crossing from "./crossing.frag?raw";
import dazzle from "./dazzle.frag?raw";
import drift from "./drift.frag?raw";
import echo from "./echo.frag?raw";
import floor from "./floor.frag?raw";
import grid from "./grid.frag?raw";
import kaleido from "./kaleido.frag?raw";
import lagoon from "./lagoon.frag?raw";
import moire from "./moire.frag?raw";
import orbit from "./orbit.frag?raw";
import prism from "./prism.frag?raw";
import rings from "./rings.frag?raw";
import shade from "./shade.frag?raw";
import shift from "./shift.frag?raw";
import skin from "./skin.frag?raw";
import slice from "./slice.frag?raw";
import spiral from "./spiral.frag?raw";
import tide from "./tide.frag?raw";
import tunnel from "./tunnel.frag?raw";
import vortex from "./vortex.frag?raw";
import weave from "./weave.frag?raw";
import whirl from "./whirl.frag?raw";

export const scenes: Readonly<Record<string, string>> = { rings, grid, shift, weave, floor, whirl, dazzle, crossing, conveyor, orbit, shade, skin, slice, tunnel, kaleido, drift, coil, lagoon, spiral, vortex, prism, bloom, echo, tide, moire };
export const sceneIds = Object.keys(scenes);
