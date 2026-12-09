// The film's direction, as data and arithmetic: which scene is on screen at
// a given point, how far through it we are, and how the cut to the next one
// is going. It knows nothing of the page or of WebGL, so it is tested
// headless, and every renderer draws the same frame from it.

import { hashSeed } from "./random";

export const TRANSITIONS = ["cut", "iris", "stripes", "tiles"] as const;
export type TransitionKind = (typeof TRANSITIONS)[number];

export interface Chapter {
  /** Names the chapter, and the page section that carries its words. */
  readonly id: string;
  /** Which scene shader draws it. */
  readonly scene: string;
  /** How long it lasts, in beats, transition included. */
  readonly beats: number;
  /** The shape that carries this chapter into the next. */
  readonly transition: TransitionKind;
  /** How many of its last beats the transition takes. */
  readonly transitionBeats: number;
  /** How far the red, green and blue pull apart: 0 is none, 1 is the most. */
  readonly aberration: number;
}

export interface Timeline {
  readonly bpm: number;
  readonly seed: number;
  readonly chapters: readonly Chapter[];
}

export interface Frame {
  /** Seconds along the timeline, clamped to its length. */
  readonly position: number;
  readonly beat: number;
  /** 0 on the beat, rising to 1 just before the next. */
  readonly beatPhase: number;
  readonly chapterIndex: number;
  readonly chapter: Chapter;
  /** 0 to 1 through the chapter. */
  readonly local: number;
  readonly seed: number;
  /** The chapter being cut to, while a transition is under way. */
  readonly next: Chapter | null;
  readonly nextSeed: number;
  /** 0 to 1 through the transition; 0 when there is none. */
  readonly mix: number;
  /** The chapter's aberration, eased into the next one's across a transition. */
  readonly aberration: number;
}

/** Refuses a timeline that could not be played, naming what is wrong. */
export function validateTimeline(timeline: Timeline, knownScenes: readonly string[]): void {
  if (!(timeline.bpm > 0)) throw new Error(`Timeline bpm must be positive, got ${timeline.bpm}`);
  if (timeline.chapters.length === 0) throw new Error("Timeline has no chapters");
  const ids = new Set<string>();
  for (const c of timeline.chapters) {
    if (ids.has(c.id)) throw new Error(`Chapter id "${c.id}" is used twice`);
    ids.add(c.id);
    if (!knownScenes.includes(c.scene)) throw new Error(`Chapter "${c.id}" names unknown scene "${c.scene}"`);
    if (!TRANSITIONS.includes(c.transition)) throw new Error(`Chapter "${c.id}" names unknown transition "${c.transition}"`);
    if (!(c.beats > 0)) throw new Error(`Chapter "${c.id}" must last more than 0 beats`);
    if (!(c.transitionBeats >= 0 && c.transitionBeats <= c.beats)) {
      throw new Error(`Chapter "${c.id}" transition must take between 0 and ${c.beats} beats`);
    }
    if (!(c.aberration >= 0 && c.aberration <= 1)) {
      throw new Error(`Chapter "${c.id}" aberration must be between 0 and 1`);
    }
  }
}

export function secondsPerBeat(timeline: Timeline): number {
  return 60 / timeline.bpm;
}

/**
 * 0 on a beat, rising to 1 just before the next, from the ambient clock as
 * well as the playhead. A hold rests on a whole beat, so the playhead alone
 * would freeze the phase there; the clock keeps the pulse alive.
 */
export function beatPhaseAt(timeline: Timeline, clock: number, position: number): number {
  const beat = (clock + position) / secondsPerBeat(timeline);
  return beat - Math.floor(beat);
}

/** Where each chapter starts, in seconds, with the total length at the end. */
export function chapterStarts(timeline: Timeline): number[] {
  const spb = secondsPerBeat(timeline);
  const starts = [0];
  for (const c of timeline.chapters) starts.push(starts[starts.length - 1]! + c.beats * spb);
  return starts;
}

export function duration(timeline: Timeline): number {
  return chapterStarts(timeline).at(-1)!;
}

export function chapterStart(timeline: Timeline, id: string): number {
  const index = timeline.chapters.findIndex((c) => c.id === id);
  if (index < 0) throw new Error(`No chapter "${id}"`);
  return chapterStarts(timeline)[index]!;
}

/**
 * The still point of the chapter under a position: halfway through the
 * part before its transition. Used when the reader has asked for less
 * motion, so the picture changes only by cuts.
 */
export function restPoint(timeline: Timeline, position: number): number {
  const starts = chapterStarts(timeline);
  const { chapterIndex } = locate(timeline, starts, position);
  const c = timeline.chapters[chapterIndex]!;
  const held = (c.beats - c.transitionBeats) * secondsPerBeat(timeline);
  return starts[chapterIndex]! + held / 2;
}

/**
 * Where the film rests for each chapter, one per chapter in order: the
 * rest point of the chapter's own start. A move between chapters travels
 * from one hold to the next, so a reader always lands on a still picture.
 */
export function holds(timeline: Timeline): number[] {
  return chapterStarts(timeline)
    .slice(0, -1)
    .map((start) => restPoint(timeline, start));
}

function locate(timeline: Timeline, starts: readonly number[], position: number) {
  const total = starts.at(-1)!;
  const p = Math.min(Math.max(position, 0), total);
  let chapterIndex = timeline.chapters.length - 1;
  for (let i = 0; i < timeline.chapters.length; i++) {
    if (p < starts[i + 1]!) {
      chapterIndex = i;
      break;
    }
  }
  return { p, chapterIndex };
}

export function sample(timeline: Timeline, position: number): Frame {
  const starts = chapterStarts(timeline);
  const spb = secondsPerBeat(timeline);
  const { p, chapterIndex } = locate(timeline, starts, position);
  const chapter = timeline.chapters[chapterIndex]!;
  const start = starts[chapterIndex]!;
  const length = chapter.beats * spb;
  const into = p - start;

  // The last chapter has nothing to cut to, so it holds instead.
  const next = timeline.chapters[chapterIndex + 1] ?? null;
  const transitionLength = chapter.transitionBeats * spb;
  const transitionStart = length - transitionLength;
  const mix =
    next && transitionLength > 0 && into > transitionStart
      ? Math.min((into - transitionStart) / transitionLength, 1)
      : 0;

  const beat = p / spb;
  return {
    position: p,
    beat,
    beatPhase: beat - Math.floor(beat),
    chapterIndex,
    chapter,
    local: Math.min(into / length, 1),
    seed: hashSeed(timeline.seed, chapterIndex),
    next: mix > 0 ? next : null,
    nextSeed: hashSeed(timeline.seed, chapterIndex + 1),
    mix,
    aberration: next ? chapter.aberration + (next.aberration - chapter.aberration) * mix : chapter.aberration,
  };
}
