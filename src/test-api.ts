// What a test can set up and read: hold the film still, put the playhead
// anywhere, step it a fixed number of frames, and read back the frame and
// what was drawn. Nothing here is used by the page itself.

import type { Measure, MeasureOptions, Rect } from "./gl/renderer";
import type { Frame } from "./timeline/timeline";

export interface TestState {
  readonly renderer: "webgl2" | "none";
  /** True while the WebGL context is lost. */
  readonly lost: boolean;
  readonly paused: boolean;
  readonly reducedMotion: boolean;
  /** The wheel and swipes scrub the film (true), or move it a chapter at a time. */
  readonly scrollFree: boolean;
  /** In chapters: a hold is a whole number, k + t is t through the hand-off out of chapter k. */
  readonly position: number;
  /** The id of the chapter whose hold the film rests on or travels to. */
  readonly hold: string;
  readonly travelling: boolean;
  readonly clock: number;
  readonly chapter: string;
  readonly next: string | null;
  readonly mix: number;
  readonly aberration: number;
  /** Where the beat is, from the clock alone, which is what the picture pulses by. */
  readonly beatPhase: number;
  /** The window, 0..1: the heading filling the screen on arrival, the picture seen through it. */
  readonly window: number;
}

export interface TestApi {
  pause(): void;
  play(): void;
  seek(position: number): void;
  /**
   * Starts the move clock at the current clock, as a real move does when it sets off, without
   * moving: a test that plays a move by seeking frame by frame calls it at the move's start, or
   * the figure sees a move begun at clock 0 and drifts as no real move does.
   */
  beginMove(): void;
  /**
   * Puts the film at a point t (0 to 1) through the hand-off out of a chapter and
   * draws that hand-off's own picture there, even at 0 and 1, where seek() draws
   * the chapter alone. Any other move lets it go.
   */
  seekHandoff(fromId: string, t: number): void;
  /**
   * Puts the film at a position and draws one chapter's own scene there, with
   * its own words and seed and nothing handed off, at the same clock as a
   * seekHandoff() would draw. Any other move lets it go.
   */
  seekScene(id: string, position: number): void;
  /**
   * Draws and measures one chapter's own scene at the film's current position
   * and clock, as seekScene() would, but leaves the film exactly as it is (a
   * move under way goes on), so a hand-off can be measured beside the plain
   * scenes at every step of a real move.
   */
  measureScene(id: string, options?: MeasureOptions): Measure | null;
  /**
   * Advances the director n fixed steps, then draws once and waits for the drawing, unless
   * draw is false: a test that reads only state need not pay for a picture at every step.
   */
  step(n?: number, draw?: boolean): void;
  state(): TestState;
  /** Asks the director for a neighbouring hold, as the wheel and keys do. */
  go(dir: -1 | 1): void;
  /** Asks the director for a chapter's hold, as the rail does. */
  goTo(id: string): void;
  /**
   * Draws the current frame and measures it at once, before it is swapped away: the drawing's
   * coverage, or with `{ output: true }` the screen as drawn, for a check about colour.
   */
  measure(options?: MeasureOptions): Measure | null;
  /** Where a chapter's hold is, in chapters (its index). */
  chapterStart(id: string): number;
  /** The position of a chapter's hold, where the film rests on it. */
  holdPosition(id: string): number;
  /** Draws the words into the scenes (true) or leaves them out. */
  setWords(on: boolean): void;
  /** Chooses free scrolling or chapters, as the toggle does. */
  setScrollFree(on: boolean): void;
  /** Draws the window's letters without their border (true draws it, the default). */
  setBorder(on: boolean): void;
  /** A chapter's window letters, their bounds in CSS pixels from the top left. */
  lettersRect(id: string): Rect;
  /** Draws the current frame, then measures inside a rectangle of CSS pixels. */
  measureRect(rect: Rect, options?: MeasureOptions): Measure | null;
  /** Lays the words out again from the page, as a resize does. */
  rebuildWords(): void;
  readonly chapters: readonly string[];
  /** Each chapter's scene id, in the same order. */
  readonly scenes: readonly string[];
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
