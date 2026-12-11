// The film's direction, as data and arithmetic: which scene is on screen at
// a given point, and how the hand-off to the next one is going. Position is
// counted in chapters, so a hold is a whole number and k + t is t through
// the hand-off out of chapter k: a move from one hold to the next is exactly
// one hand-off. Scenes run on the ambient clock alone, never on position, so
// a move is never a fast-forward. It knows nothing of the page or of WebGL,
// so it is tested headless, and every renderer draws the same frame from it.

import { hashSeed } from "./random";

export interface Chapter {
  /** Names the chapter, and the page section that carries its words. */
  readonly id: string;
  /** Which scene shader draws it. */
  readonly scene: string;
  /** How long the hand-off out of this chapter takes, in beats, when the reader moves one chapter. */
  readonly handoffBeats: number;
  /**
   * How far through its own course the scene is drawn, 0 to 1, always: what
   * its shader reads as `local`. Fixed, because position no longer says it.
   */
  readonly local: number;
  /** How far the red, green and blue pull apart: 0 is none, 1 is the most. */
  readonly aberration: number;
  /** The colour tone it is drawn in, named in tokens.css (--tone-<name>-*); plain paper and ink when absent. */
  readonly tone?: string;
}

export interface Timeline {
  readonly bpm: number;
  readonly seed: number;
  readonly chapters: readonly Chapter[];
  /**
   * Ids once given out as addresses whose chapters were dropped, each naming the chapter it now
   * opens: an address given out is kept.
   */
  readonly retired?: Readonly<Record<string, string>>;
}

export interface Frame {
  /** In chapters, clamped to the film: a hold is a whole number, k + t is t through the hand-off out of k. */
  readonly position: number;
  readonly chapterIndex: number;
  readonly chapter: Chapter;
  /** The chapter's fixed `local`. */
  readonly local: number;
  readonly seed: number;
  /** The chapter being handed off to, while a hand-off is under way. */
  readonly next: Chapter | null;
  readonly nextLocal: number;
  readonly nextSeed: number;
  /** t, 0 to 1, through the hand-off; 0 when there is none. */
  readonly mix: number;
  /** The chapter's aberration, eased into the next one's across a hand-off. */
  readonly aberration: number;
}

/** The registry key of the hand-off between two neighbouring chapters: their scenes, "from>to". */
export function handoffKeyOf(from: Chapter, to: Chapter): string {
  return `${from.scene}>${to.scene}`;
}

/** Refuses a timeline that could not be played, naming what is wrong. */
export function validateTimeline(
  timeline: Timeline,
  knownScenes: readonly string[],
  knownHandoffs: readonly string[],
): void {
  if (!(timeline.bpm > 0)) throw new Error(`Timeline bpm must be positive, got ${timeline.bpm}`);
  if (timeline.chapters.length === 0) throw new Error("Timeline has no chapters");
  const ids = new Set<string>();
  for (const c of timeline.chapters) {
    if (ids.has(c.id)) throw new Error(`Chapter id "${c.id}" is used twice`);
    ids.add(c.id);
    if (!knownScenes.includes(c.scene)) throw new Error(`Chapter "${c.id}" names unknown scene "${c.scene}"`);
    if (!(c.handoffBeats > 0)) throw new Error(`Chapter "${c.id}" hand-off must last more than 0 beats`);
    if (!(c.local >= 0 && c.local <= 1)) throw new Error(`Chapter "${c.id}" local must be between 0 and 1`);
    if (!(c.aberration >= 0 && c.aberration <= 1)) {
      throw new Error(`Chapter "${c.id}" aberration must be between 0 and 1`);
    }
  }
  for (const [old, now] of Object.entries(timeline.retired ?? {})) {
    if (ids.has(old)) throw new Error(`Retired id "${old}" is still in use by a chapter`);
    if (!ids.has(now)) throw new Error(`Retired id "${old}" names "${now}", which is no chapter`);
  }
  // Every neighbouring pair is handed off by a drawing of its own, so a
  // reorder fails here, loudly, and never draws a cut.
  timeline.chapters.forEach((from, i) => {
    const to = timeline.chapters[i + 1];
    if (!to) return;
    const key = handoffKeyOf(from, to);
    if (!knownHandoffs.includes(key)) {
      throw new Error(`Chapters "${from.id}" and "${to.id}" have no hand-off "${key}": add src/scenes/handoffs/${from.scene}-${to.scene}.glsl and register it`);
    }
  });
}

export function secondsPerBeat(timeline: Timeline): number {
  return 60 / timeline.bpm;
}

/**
 * 0 on a beat, rising to 1 just before the next, from the ambient clock
 * alone: the pulse is the film's own, and a move neither speeds nor skips it.
 */
export function beatPhaseAt(timeline: Timeline, clock: number): number {
  const beat = clock / secondsPerBeat(timeline);
  return beat - Math.floor(beat);
}

/**
 * The time a scene is drawn at: the ambient clock, whatever the position. A
 * move between chapters used to add the playhead's seconds to it, which ran
 * every scene at about 3.5 times its pace; position now says only which
 * chapter, and how far through its hand-off.
 */
export function sceneTime(_frame: Frame, clock: number): number {
  return clock;
}

/** Where a chapter's hold is, in chapters: its index. */
export function chapterStart(timeline: Timeline, id: string): number {
  const index = timeline.chapters.findIndex((c) => c.id === id);
  if (index < 0) throw new Error(`No chapter "${id}"`);
  return index;
}

/**
 * Where the film rests for each chapter, one per chapter in order: a whole
 * number, the chapter's index. A move between chapters travels from one hold
 * to the next, so a reader always lands on a still picture.
 */
export function holds(timeline: Timeline): number[] {
  return timeline.chapters.map((_, i) => i);
}

function frameOf(timeline: Timeline, position: number, index: number, mix: number, handedOff: boolean): Frame {
  const chapter = timeline.chapters[index]!;
  const next = timeline.chapters[index + 1] ?? null;
  return {
    position,
    chapterIndex: index,
    chapter,
    local: chapter.local,
    seed: hashSeed(timeline.seed, index),
    next: handedOff && next ? next : null,
    nextLocal: next?.local ?? chapter.local,
    nextSeed: hashSeed(timeline.seed, index + 1),
    mix,
    aberration: next ? chapter.aberration + (next.aberration - chapter.aberration) * mix : chapter.aberration,
  };
}

export function sample(timeline: Timeline, position: number): Frame {
  const last = timeline.chapters.length - 1;
  const p = Math.min(Math.max(position, 0), last);
  const index = Math.min(Math.floor(p), last);
  // The last chapter has nothing to hand off to, so it holds instead.
  const mix = index < last ? p - index : 0;
  return frameOf(timeline, p, index, mix, mix > 0);
}

/**
 * The frame at a given point through the hand-off out of a chapter, with
 * both chapters drawn even at 0 and 1 (where sample() draws one alone), so
 * a test can set the hand-off's own picture beside each chapter's.
 */
export function handoffFrame(timeline: Timeline, fromId: string, t: number): Frame {
  const index = timeline.chapters.findIndex((c) => c.id === fromId);
  if (index < 0 || index + 1 >= timeline.chapters.length) throw new Error(`Chapter "${fromId}" has no hand-off`);
  const mix = Math.min(Math.max(t, 0), 1);
  return frameOf(timeline, index + mix, index, mix, true);
}

/**
 * One chapter's own scene at any position, handed off to nothing: its own
 * fixed local, seed and aberration. A test draws it beside a hand-off at the
 * same position and clock, to see what the hand-off does that the plain
 * scene does not.
 */
export function sceneFrame(timeline: Timeline, id: string, position: number): Frame {
  const index = timeline.chapters.findIndex((c) => c.id === id);
  if (index < 0) throw new Error(`No chapter "${id}"`);
  return { ...frameOf(timeline, position, index, 0, false), aberration: timeline.chapters[index]!.aberration };
}
