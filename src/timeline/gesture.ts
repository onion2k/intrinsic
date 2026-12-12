// Decides when a reader's input is one deliberate move. A trackpad keeps
// sending wheel events for a second after the finger lifts, so a gate that
// only counted distance would skip chapters; this one moves once, then stays
// shut until the travel is over and the input has gone quiet. Pure: the
// clock is handed in as `now` in milliseconds, so a test can drive it.

/** Wheel delta, summed, that makes one move. */
export const WHEEL_PX = 60;
/** How far a finger must travel up or down the screen to make one move. */
export const SWIPE_PX = 40;
/** How long the wheel must be silent before the gate opens again. */
export const QUIET_MS = 200;
/**
 * Scrolling freely, the wheel's pixels for one chapter: two firm flicks of a trackpad, or about
 * six notches of a mouse wheel. It was 600, then 400 (600 "felt like a long way"); with free
 * scrolling the default, half that speed, 800 (the user, 2026-12-11): a hand-off is watched as
 * it is scrolled, not skimmed.
 */
export const SCRUB_WHEEL_PX = 800;
/**
 * Scrolling freely, the screens' heights a swipe takes for one chapter. It was two (half speed, as
 * the wheel), and a full-screen swipe on a phone went half way (2026-12-12): one, so a swipe the
 * height of the screen is a chapter, and a shorter one, past SETTLE_COMMIT, settles on it.
 */
export const SCRUB_SWIPE_SCREENS = 1;

/** Scrolling freely: the chapters a wheel event moves, forward for a positive delta. */
export const wheelScrub = (px: number) => px / SCRUB_WHEEL_PX;
/** Scrolling freely: the chapters a finger's move up the screen (from `fromY` to `y`) moves. */
export const swipeScrub = (fromY: number, y: number, screenHeight: number) =>
  (fromY - y) / (SCRUB_SWIPE_SCREENS * Math.max(screenHeight, 1));

export type Direction = -1 | 0 | 1;
export type KeyIntent = -1 | 1 | "first" | "last" | null;

export interface GestureGate {
  /** Takes a wheel event; returns the move it makes, if any. */
  wheel(deltaY: number, now: number, busy: boolean): Direction;
  touchStart(y: number, now: number): void;
  /** Swiping up the screen is forward. One move per touch. */
  touchMove(y: number, now: number, busy: boolean): Direction;
  touchEnd(): void;
}

export interface GestureOptions {
  readonly wheelPx?: number;
  readonly swipePx?: number;
  readonly quietMs?: number;
}

export function createGestureGate(options: GestureOptions = {}): GestureGate {
  const wheelPx = options.wheelPx ?? WHEEL_PX;
  const swipePx = options.swipePx ?? SWIPE_PX;
  const quietMs = options.quietMs ?? QUIET_MS;

  let accumulated = 0;
  let locked = false;
  let lastWheel = -Infinity;
  let touchFrom: number | null = null;

  return {
    wheel(deltaY, now, busy) {
      if (locked) {
        // Momentum is still arriving, or the film is still travelling: every
        // event pushes the reopening back, and none of them count.
        const quiet = now - lastWheel >= quietMs;
        lastWheel = now;
        accumulated = 0;
        if (busy || !quiet) return 0;
        locked = false;
        // This event is the first of a new gesture, so it counts below.
      }
      lastWheel = now;
      accumulated += deltaY;
      if (Math.abs(accumulated) < wheelPx) return 0;
      const move = accumulated > 0 ? 1 : -1;
      accumulated = 0;
      locked = true;
      return move;
    },
    touchStart(y) {
      touchFrom = y;
    },
    touchMove(y, _now, busy) {
      if (touchFrom === null || busy) return 0;
      const swipe = touchFrom - y;
      if (Math.abs(swipe) < swipePx) return 0;
      touchFrom = null;
      return swipe > 0 ? 1 : -1;
    },
    touchEnd() {
      touchFrom = null;
    },
  };
}

/** What a key asks of the film, or null when it is none of its business. */
export function keyIntent(key: string, shift: boolean): KeyIntent {
  switch (key) {
    case "ArrowDown":
    case "PageDown":
      return 1;
    case " ":
      return shift ? -1 : 1;
    case "ArrowUp":
    case "PageUp":
      return -1;
    case "Home":
      return "first";
    case "End":
      return "last";
    default:
      return null;
  }
}
