// The film this site plays: its tempo, its seed and its chapters. Each
// chapter id is also a section of index.html, and a test holds the two
// lists equal. The film is black and white; its only colour is the red,
// green and blue pulling apart, and that is held back until "turn", after
// the demo it is modelled on, so that it means something when it comes.

import type { Timeline } from "../timeline/timeline";

export const timeline: Timeline = {
  bpm: 112,
  seed: 0x5eed,
  chapters: [
    { id: "arrival", scene: "rings", beats: 16, transition: "iris", transitionBeats: 4, aberration: 0 },
    { id: "lattice", scene: "grid", beats: 16, transition: "stripes", transitionBeats: 4, aberration: 0 },
    { id: "orbit", scene: "orbit", beats: 16, transition: "tiles", transitionBeats: 4, aberration: 0.25 },
    { id: "turn", scene: "tunnel", beats: 16, transition: "iris", transitionBeats: 4, aberration: 1 },
    { id: "rest", scene: "rings", beats: 12, transition: "cut", transitionBeats: 0, aberration: 0.4 },
  ],
};
