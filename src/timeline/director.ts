// Moves the playhead from one hold to the next, eased, one fixed step at a
// time, and keeps the ambient clock that lets a still page breathe. The
// reader never scrubs: a gesture asks for a neighbouring hold, the film
// travels there in a set time and rests. Stepped, never waited on, so a
// test can drive it frame by frame.

import { holds, type Timeline } from "./timeline";

export const STEP = 1 / 60;
/** Seconds a move between holds takes. */
export const TRAVEL = 2.4;

// Counted in whole steps, so a float sum cannot leave it a hair short.
const TRAVEL_STEPS = Math.round(TRAVEL / STEP);

export interface DirectorOptions {
  readonly reducedMotion: boolean;
}

export interface Director {
  readonly position: number;
  /** Seconds of ambient motion; frozen when motion is reduced. */
  readonly clock: number;
  /** The hold it rests on, or is travelling to. */
  readonly hold: number;
  readonly travelling: boolean;
  /** Moves to the neighbouring hold; nothing at the ends or while travelling. */
  go(dir: -1 | 1): void;
  /** Travels to any hold; ignored while travelling. */
  goTo(index: number): void;
  /** Jumps straight to a position, as a test or a deep link does. */
  seek(position: number): void;
  setReducedMotion(reduced: boolean): void;
  /** Advances one fixed step. */
  step(): void;
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function createDirector(timeline: Timeline, options: DirectorOptions): Director {
  const rests = holds(timeline);
  let reduced = options.reducedMotion;
  let position = rests[0]!;
  let hold = 0;
  let clock = 0;
  let travelling = false;
  let from = position;
  let stepsTaken = 0;

  const nearest = (p: number) =>
    rests.reduce((best, rest, i) => (Math.abs(rest - p) < Math.abs(rests[best]! - p) ? i : best), 0);

  const land = () => {
    position = rests[hold]!;
    travelling = false;
  };

  const travelTo = (index: number) => {
    if (travelling || index === hold) return;
    hold = index;
    if (reduced) return land();
    from = position;
    stepsTaken = 0;
    travelling = true;
  };

  return {
    get position() {
      return position;
    },
    get clock() {
      return clock;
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
      if (stepsTaken >= TRAVEL_STEPS) return land();
      position = from + (rests[hold]! - from) * easeInOutCubic(stepsTaken / TRAVEL_STEPS);
    },
  };
}
