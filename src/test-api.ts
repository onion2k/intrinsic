// What a test can set up and read: hold the film still, put the playhead
// anywhere, step it a fixed number of frames, and read back the frame and
// what was drawn. Nothing here is used by the page itself.

import type { Measure, Rect } from "./gl/renderer";
import type { Frame } from "./timeline/timeline";

export interface TestState {
  readonly renderer: "webgl2" | "none";
  /** True while the WebGL context is lost. */
  readonly lost: boolean;
  readonly paused: boolean;
  readonly reducedMotion: boolean;
  readonly position: number;
  /** The id of the chapter whose hold the film rests on or travels to. */
  readonly hold: string;
  readonly travelling: boolean;
  readonly clock: number;
  readonly chapter: string;
  readonly next: string | null;
  readonly mix: number;
  readonly aberration: number;
  /** Where the beat is, from the clock and the playhead, which is what the picture pulses by. */
  readonly beatPhase: number;
}

export interface TestApi {
  pause(): void;
  play(): void;
  seek(position: number): void;
  /** Advances the director n fixed steps, then draws once. */
  step(n?: number): void;
  state(): TestState;
  /** Asks the director for a neighbouring hold, as the wheel and keys do. */
  go(dir: -1 | 1): void;
  /** Asks the director for a chapter's hold, as the rail does. */
  goTo(id: string): void;
  /** Draws the current frame and measures it at once, before it is swapped away. */
  measure(): Measure | null;
  chapterStart(id: string): number;
  /** The position of a chapter's hold, where the film rests on it. */
  holdPosition(id: string): number;
  /** Draws the words into the scenes (true) or leaves them out. */
  setWords(on: boolean): void;
  /** Keeps the halo and bend but leaves the glyphs out. */
  setGlyphs(on: boolean): void;
  /** A chapter's text block, in CSS pixels from the top left. */
  wordsRect(id: string): Rect;
  /** Draws the current frame, then measures inside a rectangle of CSS pixels. */
  measureRect(rect: Rect): Measure | null;
  /** Lays the words out again from the page, as a resize does. */
  rebuildWords(): void;
  readonly chapters: readonly string[];
}

export function describe(frame: Frame): Pick<TestState, "chapter" | "next" | "mix" | "aberration"> {
  return {
    chapter: frame.chapter.id,
    next: frame.next?.id ?? null,
    mix: frame.mix,
    aberration: frame.aberration,
  };
}

declare global {
  interface Window {
    __intrinsic?: TestApi;
  }
}
