// Every hand-off the timeline may use: one drawing for each neighbouring
// pair of scenes, keyed "<from>><to>" by scene id, in a file named
// <from>-<to>.glsl beside this. A hand-off defines
//   float handoff(vec2 p, Side a, Side b, float t)  signed field; field_<from> at t = 0, field_<to> at t = 1
//   float stage(vec2 p, float t)                    0..1: how far this pixel is through it, staged its own way
// validateTimeline() refuses a timeline with an adjacent pair that is not
// here, so a new order of chapters fails loudly rather than drawing a cut.
// A new hand-off is added here and nowhere else.

import coilSpiral from "./coil-spiral.glsl?raw";
import driftCoil from "./drift-coil.glsl?raw";
import echoRings from "./echo-rings.glsl?raw";
import gridOrbit from "./grid-orbit.glsl?raw";
import orbitShade from "./orbit-shade.glsl?raw";
import prismEcho from "./prism-echo.glsl?raw";
import ringsGrid from "./rings-grid.glsl?raw";
import shadeSkin from "./shade-skin.glsl?raw";
import skinSlice from "./skin-slice.glsl?raw";
import sliceTunnel from "./slice-tunnel.glsl?raw";
import spiralPrism from "./spiral-prism.glsl?raw";
import tunnelDrift from "./tunnel-drift.glsl?raw";

export const handoffs: Readonly<Record<string, string>> = {
  "rings>grid": ringsGrid,
  "grid>orbit": gridOrbit,
  "orbit>shade": orbitShade,
  "shade>skin": shadeSkin,
  "skin>slice": skinSlice,
  "slice>tunnel": sliceTunnel,
  "tunnel>drift": tunnelDrift,
  "drift>coil": driftCoil,
  "coil>spiral": coilSpiral,
  "spiral>prism": spiralPrism,
  "prism>echo": prismEcho,
  "echo>rings": echoRings,
};
export const handoffKeys: readonly string[] = Object.keys(handoffs);
