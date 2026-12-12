// Moves the playhead from one hold to the next, eased, one fixed step at a
// time, and keeps the ambient clock that lets a still page breathe. By
// chapters, a gesture asks for a neighbouring hold, the film travels there
// and rests; scrolling freely, the reader scrubs the playhead as far as they
// scroll, and once the input is quiet the film settles on the nearest hold. Position is in chapters, so one move is exactly
// one hand-off, from t = 0 to 1; a jump of several plays each in turn.
// Stepped, never waited on, so a test can drive it frame by frame.

import { holds, secondsPerBeat, type Timeline } from "./timeline";

export const STEP = 1 / 60;
/** Seconds each hand-off takes when a jump plays several in turn: quicker than a move of one chapter. */
export const JUMP_LEG_SECONDS = 1.6;

/** How long scrubbing must be quiet before the film settles on the nearest hold. */
export const SETTLE_QUIET_SECONDS = 0.4;
/** A settle's pace: seconds for each chapter of the way left, and the shortest a settle takes. */
const SETTLE_SECONDS_PER_CHAPTER = 1.6;
const SETTLE_LEAST_SECONDS = 0.25;

// Counted in whole steps, rounded up past float dust, so a sum cannot leave a move a hair short.
const stepsFor = (seconds: number) => Math.ceil(seconds / STEP - 1e-9);

/**
 * How many fixed steps a move from one hold to another takes. One chapter
 * takes its own hand-off's beats (the chapter the hand-off is out of, going
 * either way); a jump of several takes JUMP_LEG_SECONDS for each hand-off.
 */
export function travelSteps(timeline: Timeline, from: number, to: number): number {
  const legs = Math.abs(to - from);
  if (legs === 0) return 0;
  if (legs === 1) return stepsFor(timeline.chapters[Math.min(from, to)]!.handoffBeats * secondsPerBeat(timeline));
  return legs * stepsFor(JUMP_LEG_SECONDS);
}

/**
 * How long the window takes to ease in after an arrival (2026-12-12, the user's asking: it had
 * opened at once, a cut), how long it then stays whole, and how long it takes to ease away.
 */
export const WINDOW_IN_SECONDS = 0.4;
export const WINDOW_HOLD_SECONDS = 1.2;
export const WINDOW_EASE_SECONDS = 0.8;

const smooth = (t: number) => {
  const c = Math.min(Math.max(t, 0), 1);
  return c * c * (3 - 2 * c);
};

/**
 * The window this long after an arrival: easing from 0 to 1 over WINDOW_IN_SECONDS, then 1 (the
 * chapter's heading fills the screen, the picture seen only through its letters) for
 * WINDOW_HOLD_SECONDS, easing to 0 over WINDOW_EASE_SECONDS. Before an arrival, or long after, 0.
 */
export function windowAt(since: number): number {
  if (!(since >= 0)) return 0;
  const out = (since - WINDOW_IN_SECONDS - WINDOW_HOLD_SECONDS) / WINDOW_EASE_SECONDS;
  return smooth(since / WINDOW_IN_SECONDS) * (1 - smooth(out));
}

export interface DirectorOptions {
  readonly reducedMotion: boolean;
  /** Opens the window on the first chapter, as an arrival does: the page, not a test. */
  readonly windowOnOpen?: boolean;
}

export interface Director {
  readonly position: number;
  /** Seconds of ambient motion; frozen when motion is reduced. */
  readonly clock: number;
  /** What the clock read when the move now under way (or last made) began; 0 before any. A seek leaves it; `beginMove()` sets it, so a test that sets the position frame by frame sees what a real move does. */
  readonly moveClock: number;
  /** The hold it rests on, or is travelling to. */
  readonly hold: number;
  readonly travelling: boolean;
  /** The window, 0..1: opened by an arrival at a hold (windowAt), closed by anything else. */
  readonly window: number;
  /** Moves to the neighbouring hold; nothing at the ends or while travelling. */
  go(dir: -1 | 1): void;
  /** Travels to any hold; ignored while travelling. */
  goTo(index: number): void;
  /** Jumps straight to a position, as a test or a deep link does. */
  seek(position: number): void;
  /**
   * Moves the playhead at once by this many chapters (of either sign), stopping a move where it
   * is and clamped to the film; the film counts as travelling until, quiet for
   * SETTLE_QUIET_SECONDS, it has settled on the nearest hold. Nothing under reduced motion.
   */
  scrub(chapters: number): void;
  /** Starts the move clock now, as a move does, without moving: for a test that plays a move by seeking. */
  beginMove(): void;
  setReducedMotion(reduced: boolean): void;
  /** Advances one fixed step. */
  step(): void;
}

// A gentle sine in and out: the staging inside each hand-off sets its own pace, so the move adds little of its own.
const easeInOutSine = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

export function createDirector(timeline: Timeline, options: DirectorOptions): Director {
  const rests = holds(timeline);
  let reduced = options.reducedMotion;
  let position = rests[0]!;
  let hold = 0;
  let clock = 0;
  let moveClock = 0;
  let travelling = false;
  // When the film last arrived at a hold; never, for a seek or a scrub.
  let arrivedAt = options.windowOnOpen ? 0 : -Infinity;
  // Scrubbed off a hold and waiting for quiet; the steps it has been quiet.
  let scrubbed = false;
  let quietSteps = 0;
  let from = position;
  let stepsTaken = 0;
  let totalSteps = 0;

  const nearest = (p: number) =>
    rests.reduce((best, rest, i) => (Math.abs(rest - p) < Math.abs(rests[best]! - p) ? i : best), 0);

  const land = () => {
    position = rests[hold]!;
    travelling = false;
    scrubbed = false;
    arrivedAt = clock;
  };

  const travelTo = (index: number) => {
    if (travelling) return;
    // Part way after a scrub, a move goes on from where the film is, even to the hold it is nearest.
    if (!scrubbed && index === hold) return;
    if (!scrubbed) moveClock = clock;
    scrubbed = false;
    hold = index;
    if (reduced) return land();
    from = position;
    stepsTaken = 0;
    totalSteps = Math.max(1, travelSteps(timeline, Math.round(from), index));
    travelling = true;
  };

  const settle = () => {
    scrubbed = false;
    hold = nearest(position);
    const left = Math.abs(rests[hold]! - position);
    if (left < 1e-9) return land();
    from = position;
    stepsTaken = 0;
    totalSteps = Math.max(stepsFor(SETTLE_LEAST_SECONDS), stepsFor(SETTLE_SECONDS_PER_CHAPTER * left));
    travelling = true;
  };

  return {
    get position() {
      return position;
    },
    get clock() {
      return clock;
    },
    get moveClock() {
      return moveClock;
    },
    get hold() {
      return hold;
    },
    get travelling() {
      return travelling || scrubbed;
    },
    get window() {
      return reduced || travelling || scrubbed ? 0 : windowAt(clock - arrivedAt);
    },
    go(dir) {
      const index = hold + dir;
      if (index < 0 || index >= rests.length) return;
      travelTo(index);
    },
    goTo(index) {
      if (!Number.isInteger(index) || index < 0 || index >= rests.length) {
        throw new Error(`No hold ${index}: the film has holds 0 to ${rests.length - 1}`);
      }
      travelTo(index);
    },
    seek(p) {
      arrivedAt = -Infinity;
      hold = nearest(p);
      travelling = false;
      scrubbed = false;
      position = reduced ? rests[hold]! : Math.min(Math.max(p, 0), rests.at(-1)!);
    },
    scrub(chapters) {
      if (reduced || !Number.isFinite(chapters)) return;
      if (!travelling && !scrubbed) moveClock = clock;
      travelling = false;
      scrubbed = true;
      quietSteps = 0;
      position = Math.min(Math.max(position + chapters, rests[0]!), rests.at(-1)!);
      hold = nearest(position);
    },
    beginMove() {
      moveClock = clock;
    },
    setReducedMotion(r) {
      reduced = r;
      // A still film rests on a hold, so a travel under way is finished.
      if (reduced) land();
    },
    step() {
      if (reduced) return;
      clock += STEP;
      if (scrubbed) {
        quietSteps += 1;
        if (quietSteps >= stepsFor(SETTLE_QUIET_SECONDS)) settle();
        return;
      }
      if (!travelling) return;
      stepsTaken += 1;
      if (stepsTaken >= totalSteps) return land();
      position = from + (rests[hold]! - from) * easeInOutSine(stepsTaken / totalSteps);
    },
  };
}
