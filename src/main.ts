// The one place everything is wired together: the timeline, the director,
// the reader's input and the renderer. Logic lives in timeline/, drawing
// in gl/; this file only connects them to the page.

import "./styles/tokens.css";
import "./styles/site.css";
import { timeline } from "./content/timeline";
import { createWebGL2Renderer, type Renderer } from "./gl/renderer";
import { readPalette } from "./palette";
import { sceneIds, scenes } from "./scenes";
import { describe, type TestApi } from "./test-api";
import { createDirector, STEP } from "./timeline/director";
import { formatAddress, parseAddress } from "./timeline/address";
import { createGestureGate, keyIntent } from "./timeline/gesture";
import { beatPhaseAt, chapterStart, holds, sample, validateTimeline } from "./timeline/timeline";

validateTimeline(timeline, sceneIds);

const params = new URLSearchParams(location.search);
const testing = params.has("test");
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
const director = createDirector(timeline, { reducedMotion: motionQuery.matches });

const canvas = document.querySelector<HTMLCanvasElement>("#stage");
let renderer: Renderer | null = null;
try {
  renderer = canvas ? createWebGL2Renderer(canvas, scenes, Array.from(document.querySelectorAll("section[data-chapter]"))) : null;
} catch (error) {
  console.error(error);
}
// The words stand without the picture: with no renderer the page stays as
// it is without script.
if (renderer) document.documentElement.classList.add("has-stage");

const palette = readPalette(getComputedStyle(document.documentElement));

const resize = () => {
  if (!canvas || !renderer) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.resize(Math.round(canvas.clientWidth * dpr), Math.round(canvas.clientHeight * dpr));
};

const draw = () => {
  renderer?.render({
    frame: sample(timeline, director.position),
    clock: director.clock,
    beatPhase: beatPhaseAt(timeline, director.clock, director.position),
    motion: motionQuery.matches ? 0 : 1,
    palette,
  });
};

let paused = testing;
let last = performance.now();
let carry = 0;
const rests = holds(timeline);
const ids = timeline.chapters.map((c) => c.id);
const chapterIndex = (id: string) => {
  const index = ids.indexOf(id);
  if (index < 0) throw new Error(`No chapter "${id}"`);
  return index;
};

// Where the stage is running, the reader's input moves the film and the
// page is a rail, a live region and a hash. All of it waits on the renderer.
let arrived = -1;
let railButtons: HTMLButtonElement[] = [];
const announce = document.querySelector<HTMLElement>(".announce");
const headingOf = (id: string) =>
  document.querySelector(`section[data-chapter="${id}"] :is(h1, h2)`)?.textContent?.trim() ?? id;

// The page follows the film once it rests: the hash, the rail and the live region.
const syncArrival = () => {
  if (!renderer || director.travelling || director.hold === arrived) return;
  arrived = director.hold;
  const id = ids[arrived]!;
  history.replaceState(null, "", formatAddress(id));
  railButtons.forEach((b, i) => (i === arrived ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
  if (announce) announce.textContent = `${headingOf(id)}, chapter ${arrived + 1} of ${ids.length}`;
};

const loop = (now: number) => {
  if (!paused) {
    carry = Math.min(carry + (now - last) / 1000, STEP * 5);
    while (carry >= STEP) {
      director.step();
      carry -= STEP;
    }
    draw();
  }
  syncArrival();
  last = now;
  requestAnimationFrame(loop);
};

// After input, a paused page (a test) draws and syncs at once; a running one does it next frame.
const moved = () => {
  syncArrival();
  if (paused) draw();
};

if (renderer) {
  const gate = createGestureGate();
  const lineHeight = 16;

  addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const px = e.deltaMode === 1 ? e.deltaY * lineHeight : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
      const dir = gate.wheel(px, performance.now(), director.travelling);
      if (dir) {
        director.go(dir);
        moved();
      }
    },
    { passive: false },
  );

  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target instanceof HTMLElement ? e.target : null;
    // A form field keeps its keys, and Space on a button presses it.
    if (target?.closest("input, textarea, select, [contenteditable]")) return;
    if (target?.closest("button") && e.key === " ") return;
    const intent = keyIntent(e.key, e.shiftKey);
    if (intent === null) return;
    e.preventDefault();
    if (intent === "first") director.goTo(0);
    else if (intent === "last") director.goTo(ids.length - 1);
    else director.go(intent);
    moved();
  });

  addEventListener(
    "touchstart",
    (e) => {
      const t = e.touches[0];
      if (t) gate.touchStart(t.clientY, performance.now());
    },
    { passive: false },
  );
  addEventListener(
    "touchmove",
    (e) => {
      e.preventDefault();
      const t = e.touches[0];
      if (!t) return;
      const dir = gate.touchMove(t.clientY, performance.now(), director.travelling);
      if (dir) {
        director.go(dir);
        moved();
      }
    },
    { passive: false },
  );
  addEventListener("touchend", () => gate.touchEnd());
  addEventListener("touchcancel", () => gate.touchEnd());

  // The rail: one button per chapter, built from the sections.
  const nav = document.createElement("nav");
  nav.className = "rail";
  nav.setAttribute("aria-label", "Chapters");
  railButtons = ids.map((id, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", headingOf(id));
    button.addEventListener("click", () => {
      director.goTo(i);
      moved();
    });
    nav.append(button);
    return button;
  });
  document.body.append(nav);

  // A hash from outside names a chapter, or nothing.
  addEventListener("hashchange", () => {
    const index = parseAddress(location.hash, ids);
    if (index === null) return;
    director.goTo(index);
    moved();
  });
  const start = parseAddress(location.hash, ids);
  if (start !== null) director.seek(rests[start]!);
}

addEventListener("resize", resize);
motionQuery.addEventListener("change", () => director.setReducedMotion(motionQuery.matches));
resize();
syncArrival();
draw();
requestAnimationFrame(loop);

const api: TestApi = {
  pause: () => void (paused = true),
  play: () => void (paused = false),
  seek: (position) => {
    director.seek(position);
    moved();
  },
  step: (n = 1) => {
    for (let i = 0; i < n; i++) director.step();
    moved();
    draw();
  },
  state: () => ({
    renderer: renderer?.kind ?? "none",
    lost: renderer?.lost ?? false,
    paused,
    reducedMotion: motionQuery.matches,
    position: director.position,
    hold: timeline.chapters[director.hold]!.id,
    travelling: director.travelling,
    clock: director.clock,
    ...describe(sample(timeline, director.position)),
    beatPhase: beatPhaseAt(timeline, director.clock, director.position),
  }),
  measure: () => {
    if (!renderer) return null;
    draw();
    return renderer.measure();
  },
  go: (dir) => {
    director.go(dir);
    moved();
    draw();
  },
  goTo: (id) => {
    director.goTo(chapterIndex(id));
    moved();
    draw();
  },
  chapterStart: (id) => chapterStart(timeline, id),
  holdPosition: (id) => rests[chapterIndex(id)]!,
  setWords: (on) => {
    renderer?.setWords(on);
    draw();
  },
  setGlyphs: (on) => {
    renderer?.setGlyphs(on);
    draw();
  },
  wordsRect: (id) => renderer!.wordsRect(chapterIndex(id)),
  measureRect: (rect) => {
    if (!renderer) return null;
    draw();
    return renderer.measureRect(rect);
  },
  rebuildWords: () => renderer?.rebuildWords(),
  chapters: timeline.chapters.map((c) => c.id),
};
window.__intrinsic = api;
