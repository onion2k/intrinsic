// What a test can set up and read: hold the film still, put the playhead
// anywhere, step it a fixed number of frames, and read back the frame and
// what was drawn. Nothing here is used by the page itself.

import type { Frame } from "./timeline/timeline";

export interface TestState {
  readonly renderer: "webgl2" | "none";
  readonly paused: boolean;
  readonly reducedMotion: boolean;
  readonly position: number;
  readonly target: number;
  readonly clock: number;
  readonly chapter: string;
  readonly next: string | null;
  readonly mix: number;
  readonly colour: number;
}

export interface TestApi {
  pause(): void;
  play(): void;
  seek(position: number): void;
  /** Advances the director n fixed steps, then draws once. */
  step(n?: number): void;
  state(): TestState;
  /** Draws the current frame and measures it at once, before it is swapped away. */
  measure(): { mean: number; spread: number } | null;
  chapterStart(id: string): number;
  readonly chapters: readonly string[];
}

export function describe(frame: Frame): Pick<TestState, "chapter" | "next" | "mix" | "colour"> {
  return { chapter: frame.chapter.id, next: frame.next?.id ?? null, mix: frame.mix, colour: frame.colour };
}

declare global {
  interface Window {
    __intrinsic?: TestApi;
  }
}
