// Every hand-off the timeline may use: one drawing for each neighbouring pair of scenes, keyed
// "<from>><to>" by scene id, written from its row of slices in ../poses.ts (src/gl/sources.ts):
//   float handoff(vec2 p, Side a, Side b, float t)  the figure at <from>'s pose at t = 0, <to>'s at t = 1
// validateTimeline() refuses a timeline with an adjacent pair that is not here, so a new order of
// chapters fails loudly rather than drawing a cut. A new hand-off is a row in ../poses.ts.

import { handoffBody } from "../../gl/sources";
import { slices } from "../poses";

export const handoffs: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(slices).map(([key, list]) => {
    const [from, to] = key.split(">") as [string, string];
    return [key, handoffBody(from, to, list)];
  }),
);
export const handoffKeys: readonly string[] = Object.keys(handoffs);
