// Every hand-off the timeline may use: one drawing for each neighbouring
// pair of scenes, keyed "<from>><to>" by scene id, in a file named
// <from>-<to>.glsl beside this. A hand-off defines
//   float handoff(vec2 p, Side a, Side b, float t)  signed field; field_<from> at t = 0, field_<to> at t = 1
//   float stage(vec2 p, float t)                    0..1: how far this pixel is through it, staged its own way
// validateTimeline() refuses a timeline with an adjacent pair that is not
// here, so a new order of chapters fails loudly rather than drawing a cut.
// A new hand-off is added here and nowhere else.

import bloomEcho from "./bloom-echo.glsl?raw";
import coilLagoon from "./coil-lagoon.glsl?raw";
import conveyorOrbit from "./conveyor-orbit.glsl?raw";
import crossingConveyor from "./crossing-conveyor.glsl?raw";
import dazzleCrossing from "./dazzle-crossing.glsl?raw";
import driftCoil from "./drift-coil.glsl?raw";
import echoTide from "./echo-tide.glsl?raw";
import floorWhirl from "./floor-whirl.glsl?raw";
import gridShift from "./grid-shift.glsl?raw";
import kaleidoDrift from "./kaleido-drift.glsl?raw";
import lagoonSpiral from "./lagoon-spiral.glsl?raw";
import moireRings from "./moire-rings.glsl?raw";
import orbitShade from "./orbit-shade.glsl?raw";
import prismBloom from "./prism-bloom.glsl?raw";
import ringsGrid from "./rings-grid.glsl?raw";
import shadeSkin from "./shade-skin.glsl?raw";
import shiftWeave from "./shift-weave.glsl?raw";
import skinSlice from "./skin-slice.glsl?raw";
import sliceTunnel from "./slice-tunnel.glsl?raw";
import spiralVortex from "./spiral-vortex.glsl?raw";
import tideMoire from "./tide-moire.glsl?raw";
import tunnelKaleido from "./tunnel-kaleido.glsl?raw";
import vortexPrism from "./vortex-prism.glsl?raw";
import weaveFloor from "./weave-floor.glsl?raw";
import whirlDazzle from "./whirl-dazzle.glsl?raw";

export const handoffs: Readonly<Record<string, string>> = {
  "rings>grid": ringsGrid,
  "grid>shift": gridShift,
  "shift>weave": shiftWeave,
  "weave>floor": weaveFloor,
  "floor>whirl": floorWhirl,
  "whirl>dazzle": whirlDazzle,
  "dazzle>crossing": dazzleCrossing,
  "crossing>conveyor": crossingConveyor,
  "conveyor>orbit": conveyorOrbit,
  "orbit>shade": orbitShade,
  "shade>skin": shadeSkin,
  "skin>slice": skinSlice,
  "slice>tunnel": sliceTunnel,
  "tunnel>kaleido": tunnelKaleido,
  "kaleido>drift": kaleidoDrift,
  "drift>coil": driftCoil,
  "coil>lagoon": coilLagoon,
  "lagoon>spiral": lagoonSpiral,
  "spiral>vortex": spiralVortex,
  "vortex>prism": vortexPrism,
  "prism>bloom": prismBloom,
  "bloom>echo": bloomEcho,
  "echo>tide": echoTide,
  "tide>moire": tideMoire,
  "moire>rings": moireRings,
};
export const handoffKeys: readonly string[] = Object.keys(handoffs);
