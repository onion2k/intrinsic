// Moves the playhead from one hold to the next, eased, one fixed step at a
// time, and keeps the ambient clock that lets a still page breathe. The
// reader never scrubs: a gesture asks for a neighbouring hold, the film
// travels there and rests. Position is in chapters, so one move is exactly
// one hand-off, from t = 0 to 1; a jump of several plays each in turn.
// Stepped, never waited on, so a test can drive it frame by frame.

import { holds, secondsPerBeat, type Timeline } from "./timeline";

export const STEP = 1 / 60;
/** Seconds each hand-off takes when a jump plays several in turn: quicker than a move of one chapter. */
export const JUMP_LEG_SECONDS = 1.6;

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
  let from = position;
  let stepsTaken = 0;
  let totalSteps = 0;

  const nearest = (p: number) =>
    rests.reduce((best, rest, i) => (Math.abs(rest - p) < Math.abs(rests[best]! - p) ? i : best), 0);

  const land = () => {
    position = rests[hold]!;
    travelling = false;
  };

  const travelTo = (index: number) => {
    if (travelling || index === hold) return;
    hold = index;
    moveClock = clock;
    if (reduced) return land();
    from = position;
    stepsTaken = 0;
    totalSteps = travelSteps(timeline, Math.round(from), index);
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
      return travelling;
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
      position = reduced ? rests[hold]! : Math.min(Math.max(p, 0), rests.at(-1)!);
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
      if (!travelling) return;
      stepsTaken += 1;
      if (stepsTaken >= totalSteps) return land();
      position = from + (rests[hold]! - from) * easeInOutSine(stepsTaken / totalSteps);
    },
  };
}
