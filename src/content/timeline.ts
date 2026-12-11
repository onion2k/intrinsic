// The film this site plays: its tempo, its seed and its chapters. Each
// chapter id is also a section of index.html, and a test holds the two
// lists equal. The film is black and white; its only colour is the red,
// green and blue pulling apart, and that is held back until "turn", after
// the demo it is modelled on, so that it means something when it comes.
// Each chapter's hand-off into the next takes eight beats, about 4.3 s at
// this tempo, but turn's and spiral's take twelve (6.4 s): turn's winds the
// tunnel into arms and spiral's unwinds them and unwraps the tunnel, and in
// eight either pops (measured: turn>drift through a real move read as much as
// a cut). `local` is where in its own
// course the scene is held: 0.375 for those held a few beats into their
// sixteen, 0.5 for the last.

import type { Timeline } from "../timeline/timeline";

export const timeline: Timeline = {
  bpm: 112,
  seed: 0x5eed,
  chapters: [
    { id: "arrival", scene: "rings", handoffBeats: 8, local: 0.375, aberration: 0 },
    { id: "lattice", scene: "grid", handoffBeats: 8, local: 0.375, aberration: 0 },
    { id: "shift", scene: "shift", handoffBeats: 14, local: 0.375, aberration: 0.1, tone: "signal" },
    { id: "weave", scene: "weave", handoffBeats: 20, local: 0.375, aberration: 0.15, tone: "press" },
    { id: "floor", scene: "floor", handoffBeats: 20, local: 0.375, aberration: 0.1 },
    { id: "whirl", scene: "whirl", handoffBeats: 14, local: 0.375, aberration: 0.2, tone: "ember" },
    { id: "conveyor", scene: "conveyor", handoffBeats: 12, local: 0.375, aberration: 0.2, tone: "spectrum" },
    { id: "orbit", scene: "orbit", handoffBeats: 8, local: 0.375, aberration: 0.25 },
    { id: "shade", scene: "shade", handoffBeats: 8, local: 0.375, aberration: 0.25 },
    { id: "skin", scene: "skin", handoffBeats: 8, local: 0.375, aberration: 0.25 },
    { id: "slice", scene: "slice", handoffBeats: 12, local: 0.375, aberration: 0.25 },
    { id: "turn", scene: "tunnel", handoffBeats: 8, local: 0.375, aberration: 0.6 },
    { id: "kaleido", scene: "kaleido", handoffBeats: 10, local: 0.375, aberration: 0.6, tone: "violet" },
    { id: "drift", scene: "drift", handoffBeats: 8, local: 0.375, aberration: 0.5 },
    { id: "coil", scene: "coil", handoffBeats: 8, local: 0.375, aberration: 0.5 },
    { id: "lagoon", scene: "lagoon", handoffBeats: 8, local: 0.375, aberration: 0.4, tone: "sea" },
    { id: "spiral", scene: "spiral", handoffBeats: 8, local: 0.375, aberration: 0.6 },
    { id: "vortex", scene: "vortex", handoffBeats: 16, local: 0.375, aberration: 0.6, tone: "acid" },
    { id: "prism", scene: "prism", handoffBeats: 8, local: 0.375, aberration: 0.8 },
    { id: "bloom", scene: "bloom", handoffBeats: 8, local: 0.375, aberration: 0.5, tone: "rose" },
    { id: "echo", scene: "echo", handoffBeats: 8, local: 0.375, aberration: 0.5 },
    { id: "tide", scene: "tide", handoffBeats: 10, local: 0.375, aberration: 0.45, tone: "dusk" },
    { id: "moire", scene: "moire", handoffBeats: 10, local: 0.375, aberration: 0.4 },
    { id: "rest", scene: "rings", handoffBeats: 8, local: 0.5, aberration: 0.4 },
  ],
  // Chapters dropped (the user, 2026-12-11) whose ids had been given out as addresses: each
  // opens the chapter that now stands where it stood.
  retired: { dazzle: "conveyor", crossing: "conveyor" },
};
