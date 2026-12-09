// Every scene the timeline may name. A scene is a fragment shader body; the
// prelude it is joined to gives it its uniforms and drawing helpers. A new
// scene is added here and nowhere else.

import grid from "./grid.frag?raw";
import orbit from "./orbit.frag?raw";
import rings from "./rings.frag?raw";
import tunnel from "./tunnel.frag?raw";

export const scenes: Readonly<Record<string, string>> = { rings, grid, orbit, tunnel };
export const sceneIds = Object.keys(scenes);
