// Moves the playhead towards where the reader has scrolled, eased, one
// fixed step at a time, and keeps the ambient clock that lets a still page
// breathe. Stepped, never waited on, so a test can drive it frame by frame.

import { duration, restPoint, type Timeline } from "./timeline";

export const STEP = 1 / 60;

export interface DirectorOptions {
  /** How quickly the playhead closes on its target, per second. */
  readonly follow: number;
  readonly reducedMotion: boolean;
}

export interface Director {
  readonly position: number;
  readonly target: number;
  /** Seconds of ambient motion; frozen when motion is reduced. */
  readonly clock: number;
  setTarget(position: number): void;
  /** Jumps straight to a position, as a test or a deep link does. */
  seek(position: number): void;
  setReducedMotion(reduced: boolean): void;
  /** Advances one fixed step. */
  step(): void;
}

export function createDirector(timeline: Timeline, options: DirectorOptions): Director {
  const total = duration(timeline);
  const clamp = (p: number) => Math.min(Math.max(p, 0), total);
  let reduced = options.reducedMotion;
  let target = 0;
  let position = reduced ? restPoint(timeline, 0) : 0;
  let clock = 0;
  const settle = (p: number) => (reduced ? restPoint(timeline, p) : p);

  return {
    get position() {
      return position;
    },
    get target() {
      return target;
    },
    get clock() {
      return clock;
    },
    setTarget(p) {
      target = clamp(p);
    },
    seek(p) {
      target = clamp(p);
      position = settle(target);
    },
    setReducedMotion(r) {
      reduced = r;
      position = settle(target);
    },
    step() {
      if (reduced) {
        position = restPoint(timeline, target);
        return;
      }
      clock += STEP;
      position += (target - position) * (1 - Math.exp(-options.follow * STEP));
      if (Math.abs(target - position) < 1e-4) position = target;
    },
  };
}
