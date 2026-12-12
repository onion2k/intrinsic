// docs/figure.md is the map of the film: each chapter's few numbers and each hand-off's slices.
// It says again what src/scenes/poses.ts says, so it is held equal here: a pose or a slice
// changed without the guide would leave the guide describing a film that is not drawn.
import { describe, expect, it } from "vitest";
import { timeline } from "../../src/content/timeline";
import { BAND_HALVES, CELLS, ECHO, NEUTRAL, ROUND, ROWS, SQUARE, TRIANGLE, poseFields, poses, slices } from "../../src/scenes/poses";

const doc = Object.values(import.meta.glob<string>("/docs/figure.md", { query: "?raw", import: "default", eager: true }))[0] ?? "";
const shapeName: Record<number, string> = { [ROUND]: "ROUND", [SQUARE]: "SQUARE", [TRIANGLE]: "TRIANGLE" };
const inkByName: Record<number, string> = { [ROWS]: "ROWS", [CELLS]: "CELLS", [BAND_HALVES]: "BAND_HALVES", [ECHO]: "ECHO" };

function settings(scene: string): string {
  const p = poses[scene]!;
  return poseFields
    .filter((f) => p[f] !== NEUTRAL[f])
    .map((f) => `${f} ${f === "shape" ? shapeName[p[f]] : f === "inkBy" ? inkByName[p[f]] : p[f]}`)
    .join(", ");
}

describe("the guide to the figure", () => {
  it("gives every chapter, in order, with its scene and the numbers its pose changes", () => {
    timeline.chapters.forEach((c, k) => {
      const row = `| ${String(k + 1).padStart(2, "0")} | ${c.id} | \`${c.scene}\` | ${settings(c.scene)} |`;
      expect(doc, c.id).toContain(row);
    });
  });
  it("gives every hand-off, with its slices in order", () => {
    const cs = timeline.chapters;
    for (let k = 0; k + 1 < cs.length; k++) {
      const key = `${cs[k]!.scene}>${cs[k + 1]!.scene}`;
      const list = slices[key]!.map((s) => `${s.param} ${s.from}–${s.to}`).join(", ");
      const line = doc.split("\n").find((l) => l.startsWith(`| ${cs[k]!.id} > ${cs[k + 1]!.id} |`));
      expect(line, key).toBeDefined();
      expect(line!.endsWith(`| ${list} |`), `${key}: ${line}`).toBe(true);
    }
  });
  it("names every number of the pose", () => {
    for (const f of poseFields) expect(doc, f).toContain(`| \`${f}\` |`);
  });
});
