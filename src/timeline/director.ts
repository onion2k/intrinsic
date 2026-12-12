// Moves the playhead from one hold to the next, eased, one fixed step at a
// time, and keeps the ambient clock that lets a still page breathe. By
// chapters, a gesture asks for a neighbouring hold, the film travels there
// and rests; scrolling freely, the reader scrubs the playhead as far as they
// scroll, and once the input is quiet the film settles on a hold: on, the way it was last scrubbed,
// once past SETTLE_COMMIT of the hand-off, else back. Position is in chapters, so one move is exactly
// one hand-off, from t = 0 to 1; a jump of several plays each in turn.
// Stepped, never waited on, so a test can drive it frame by frame.

import { holds, secondsPerBeat, type Timeline } from "./timeline";

export const STEP = 1 / 60;
/** Seconds each hand-off takes when a jump plays several in turn: quicker than a move of one chapter. */
export const JUMP_LEG_SECONDS = 1.6;

/** How long scrubbing must be quiet before the film settles on a hold. */
export const SETTLE_QUIET_SECONDS = 0.4;
/**
 * How far into a hand-off, as a fraction of it, a scrub must go for the film to settle on the
 * hold ahead, the way it was last scrubbed; short of it, the film goes back. It settled on the
 * nearest hold, and on a phone a swipe that went half way slipped back, undoing the gesture
 * (2026-12-12): a fifth is past a nudge and well short of a deliberate swipe.
 */
export const SETTLE_COMMIT = 0.2;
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

export interface DirectorOptions {
  readonly reducedMotion: boolean;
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
  /** Moves to the neighbouring hold; nothing at the ends or while travelling. */
  go(dir: -1 | 1): void;
  /** Travels to any hold; ignored while travelling. */
  goTo(index: number): void;
  /** Jumps straight to a position, as a test or a deep link does. */
  seek(position: number): void;
  /**
   * Moves the playhead at once by this many chapters (of either sign), stopping a move where it
   * is and clamped to the film; the film counts as travelling until, quiet for
   * SETTLE_QUIET_SECONDS, it has settled on a hold (see SETTLE_COMMIT). Nothing under reduced motion.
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
  // Scrubbed off a hold and waiting for quiet; the steps it has been quiet.
  let scrubbed = false;
  let quietSteps = 0;
  // The way the last scrub went, +1 or -1, for the settle to follow.
  let scrubWay = 1;
  let from = position;
  let stepsTaken = 0;
  let totalSteps = 0;

  const nearest = (p: number) =>
    rests.reduce((best, rest, i) => (Math.abs(rest - p) < Math.abs(rests[best]! - p) ? i : best), 0);

  const land = () => {
    position = rests[hold]!;
    travelling = false;
    scrubbed = false;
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

  // The hold to settle on: between two holds, the one ahead the way it was scrubbed, once the
  // scrub has gone SETTLE_COMMIT of the way there from the one behind it.
  const settleHold = (p: number) => {
    const after = rests.findIndex((rest) => rest >= p);
    if (after <= 0 || rests[after] === p) return after < 0 ? rests.length - 1 : after;
    const before = after - 1;
    const gone = (p - rests[before]!) / (rests[after]! - rests[before]!);
    const ahead = scrubWay > 0 ? gone : 1 - gone;
    if (ahead >= SETTLE_COMMIT) return scrubWay > 0 ? after : before;
    return scrubWay > 0 ? before : after;
  };

  const settle = () => {
    scrubbed = false;
    hold = settleHold(position);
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
      if (chapters !== 0) scrubWay = chapters > 0 ? 1 : -1;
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
