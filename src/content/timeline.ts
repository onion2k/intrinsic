// The film this site plays: its tempo, its seed and its chapters. Each
// chapter id is also a section of index.html, and a test holds the two
// lists equal. The film is black and white; its only colour is the red,
// green and blue pulling apart, and that is held back until "turn", after
// the demo it is modelled on, so that it means something when it comes.
// Each chapter's hand-off into the next takes eight beats, about 4.3 s at
// this tempo. `local` is where in its own course the scene is held: 0.375 for
// the four that are held a few beats into their sixteen, 0.5 for the last.

import type { Timeline } from "../timeline/timeline";

export const timeline: Timeline = {
  bpm: 112,
  seed: 0x5eed,
  chapters: [
    { id: "arrival", scene: "rings", handoffBeats: 8, local: 0.375, aberration: 0 },
    { id: "lattice", scene: "grid", handoffBeats: 8, local: 0.375, aberration: 0 },
    { id: "orbit", scene: "orbit", handoffBeats: 8, local: 0.375, aberration: 0.25 },
    { id: "turn", scene: "tunnel", handoffBeats: 8, local: 0.375, aberration: 0.6 },
    { id: "rest", scene: "rings", handoffBeats: 8, local: 0.5, aberration: 0.4 },
  ],
};
