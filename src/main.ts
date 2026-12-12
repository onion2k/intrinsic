// The one place everything is wired together: the timeline, the director,
// the reader's input and the renderer. Logic lives in timeline/, drawing
// in gl/; this file only connects them to the page.

import "./styles/tokens.css";
import "./styles/site.css";
import { timeline } from "./content/timeline";
import { createWebGL2Renderer, type Renderer } from "./gl/renderer";
import { readPalette } from "./palette";
import { sceneIds, scenes } from "./scenes";
import { handoffKeys, handoffs } from "./scenes/handoffs";
import { describe, type TestApi } from "./test-api";
import { createDirector, STEP } from "./timeline/director";
import { formatAddress, parseAddress } from "./timeline/address";
import { createGestureGate, keyIntent, swipeScrub, wheelScrub } from "./timeline/gesture";
import { beatPhaseAt, chapterStart, handoffFrame, holds, sample, sceneFrame, validateTimeline, type Frame } from "./timeline/timeline";

validateTimeline(timeline, sceneIds, handoffKeys);

const params = new URLSearchParams(location.search);
const testing = params.has("test");
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
const director = createDirector(timeline, { reducedMotion: motionQuery.matches });

const canvas = document.querySelector<HTMLCanvasElement>("#stage");
let renderer: Renderer | null = null;
try {
  renderer = canvas ? createWebGL2Renderer(canvas, scenes, handoffs) : null;
} catch (error) {
  console.error(error);
}
// The words stand without the picture: with no renderer the page stays as
// it is without script.
if (renderer) document.documentElement.classList.add("has-stage");
// The spinner (index.html) stands until the stage's first frame is drawn, below; with no stage
// there is nothing to wait for, and the cards are the page.
else document.documentElement.classList.remove("loading");

const palette = readPalette(
  getComputedStyle(document.documentElement),
  timeline.chapters.flatMap((c) => (c.tone ? [c.tone] : [])),
);

const resize = () => {
  if (!canvas || !renderer) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.resize(Math.round(canvas.clientWidth * dpr), Math.round(canvas.clientHeight * dpr));
};

// A test may hold the film at a hand-off's own t, even 0 or 1, where sample()
// draws one chapter alone. Any other move of the film lets it go.
let heldFrame: Frame | null = null;
const currentFrame = () => heldFrame ?? sample(timeline, director.position);

const draw = () => {
  renderer?.render({
    frame: currentFrame(),
    clock: director.clock,
    moveClock: director.moveClock,
    beatPhase: beatPhaseAt(timeline, director.clock),
    motion: motionQuery.matches ? 0 : 1,
    palette,
  });
};

// How the wheel and swipes move the film: scrubbed freely (the default, since 2026-12-11), or a
// chapter at a time. The address may ask for chapters (`?scroll=chapters`; `?scroll=free` is
// still read, as the default); the toggle at the foot of the rail changes it. Nothing is saved.
// Under reduced motion every move is a chapter's, whichever is chosen.
let scrollFree = params.get("scroll") !== "chapters";
const scrubbing = () => scrollFree && !motionQuery.matches;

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
let railMarker: HTMLElement | null = null;
let setScrollFree = (on: boolean) => void (scrollFree = on);
const announce = document.querySelector<HTMLElement>(".announce");
// The header band's chapter (2026-12-12): its number, the count and its heading, eased in as
// it changes unless motion is reduced. It follows the chapter nearest the playhead as the reader
// scrolls (the user's asking), where the hash and the live region wait for rest: this is for
// the eye, and a screen reader is not told of every chapter scrolled past.
const here = document.querySelector<HTMLElement>(".masthead .here");
let shown = -1;
const followHere = () => {
  if (!renderer) return;
  const p = director.position;
  const index = rests.reduce((best, r, i) => (Math.abs(r - p) < Math.abs(rests[best]! - p) ? i : best), 0);
  if (index !== shown) showHere((shown = index), ids[index]!);
};
const showHere = (index: number, id: string) => {
  if (!here) return;
  here.hidden = false;
  here.querySelector(".n")!.textContent = String(index + 1).padStart(2, "0");
  here.querySelector(".of")!.textContent = `/ ${ids.length}`;
  here.querySelector(".name")!.textContent = headingOf(id);
  if (!motionQuery.matches) here.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: "ease-out" });
};
const headingOf = (id: string) =>
  document.querySelector(`section[data-chapter="${id}"] :is(h1, h2)`)?.textContent?.trim() ?? id;

// The page follows the film once it rests: the hash, the rail and the live region.
const syncArrival = () => {
  followHere();
  if (!renderer || director.travelling || director.hold === arrived) return;
  arrived = director.hold;
  const id = ids[arrived]!;
  history.replaceState(null, "", formatAddress(id));
  railButtons.forEach((b, i) => (i === arrived ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
  // On a window too short for every tick the rail scrolls, and the wheel moves the film, not
  // the rail: so the rail brings the current tick into view (and nothing moves where all fit).
  railButtons[arrived]?.scrollIntoView({ block: "nearest" });
  if (announce) announce.textContent = `${headingOf(id)}, chapter ${arrived + 1} of ${ids.length}`;
};

// The rail's marker sits where the playhead is, between the ticks, so a move reads as a move.
const placeMarker = () => {
  if (!railMarker || railButtons.length === 0) return;
  const p = Math.min(Math.max(director.position, rests[0]!), rests.at(-1)!);
  const i = Math.min(Math.floor(p - rests[0]!), railButtons.length - 2);
  const f = p - rests[0]! - Math.max(i, 0);
  const centre = (b: HTMLButtonElement) => b.offsetTop + b.offsetHeight / 2;
  const a = railButtons[Math.max(i, 0)]!, b = railButtons[Math.max(i, 0) + 1] ?? a;
  railMarker.style.transform = `translateY(${centre(a) + (centre(b) - centre(a)) * f}px)`;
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
  placeMarker();
  last = now;
  requestAnimationFrame(loop);
};

// After input, a paused page (a test) draws and syncs at once; a running one does it next frame.
const moved = () => {
  syncArrival();
  placeMarker();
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
      if (scrubbing()) {
        director.scrub(wheelScrub(px));
        moved();
        return;
      }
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

  let touchY: number | null = null;
  addEventListener(
    "touchstart",
    (e) => {
      const t = e.touches[0];
      if (t) gate.touchStart(t.clientY, performance.now());
      touchY = t ? t.clientY : null;
    },
    { passive: false },
  );
  addEventListener(
    "touchmove",
    (e) => {
      e.preventDefault();
      const t = e.touches[0];
      if (!t) return;
      if (scrubbing()) {
        if (touchY !== null) director.scrub(swipeScrub(touchY, t.clientY, innerHeight));
        touchY = t.clientY;
        moved();
        return;
      }
      const dir = gate.touchMove(t.clientY, performance.now(), director.travelling);
      if (dir) {
        director.go(dir);
        moved();
      }
    },
    { passive: false },
  );
  const touchOver = () => {
    gate.touchEnd();
    touchY = null;
  };
  addEventListener("touchend", touchOver);
  addEventListener("touchcancel", touchOver);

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
  railMarker = document.createElement("span");
  railMarker.className = "rail-marker";
  railMarker.setAttribute("aria-hidden", "true");
  nav.append(railMarker);
  document.body.append(nav);

  // The scroll toggle, at the foot of the rail: by chapters, or freely.
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "scroll-toggle";
  toggle.setAttribute("aria-label", "Scroll freely");
  const showToggle = () => toggle.setAttribute("aria-pressed", String(scrollFree));
  showToggle();
  toggle.addEventListener("click", () => {
    scrollFree = !scrollFree;
    showToggle();
  });
  document.body.append(toggle);
  setScrollFree = (on) => {
    scrollFree = on;
    showToggle();
  };

  // A hash from outside names a chapter, or nothing.
  addEventListener("hashchange", () => {
    const index = parseAddress(location.hash, ids, timeline.retired);
    if (index === null) return;
    director.goTo(index);
    moved();
  });
  const start = parseAddress(location.hash, ids, timeline.retired);
  if (start !== null) director.seek(rests[start]!);
}

addEventListener("resize", resize);
motionQuery.addEventListener("change", () => director.setReducedMotion(motionQuery.matches));
resize();
syncArrival();
draw();
document.documentElement.classList.remove("loading");
requestAnimationFrame(loop);

const api: TestApi = {
  setScrollFree: (on) => setScrollFree(on),
  pause: () => void (paused = true),
  play: () => void (paused = false),
  seek: (position) => {
    heldFrame = null;
    director.seek(position);
    moved();
  },
  beginMove: () => director.beginMove(),
  seekHandoff: (fromId, t) => {
    const held = handoffFrame(timeline, fromId, t);
    director.seek(held.position);
    heldFrame = held;
    moved();
  },
  seekScene: (id, position) => {
    const held = sceneFrame(timeline, id, position);
    director.seek(position);
    heldFrame = held;
    moved();
  },
  measureScene: (id, options) => {
    if (!renderer) return null;
    const keep = heldFrame;
    heldFrame = sceneFrame(timeline, id, director.position);
    draw();
    const m = renderer.measure(options);
    heldFrame = keep;
    draw();
    return m;
  },
  step: (n = 1, drawn = true) => {
    heldFrame = null;
    for (let i = 0; i < n; i++) director.step();
    // Not moved(): paused, that draws too, and its drawing would not be waited for.
    syncArrival();
    if (!drawn) return;
    draw();
    // A step is done when its picture is: drawing left queued outlives the test.
    renderer?.finish();
  },
  state: () => ({
    renderer: renderer?.kind ?? "none",
    lost: renderer?.lost ?? false,
    paused,
    reducedMotion: motionQuery.matches,
    scrollFree,
    position: director.position,
    hold: timeline.chapters[director.hold]!.id,
    travelling: director.travelling,
    clock: director.clock,
    ...describe(currentFrame()),
    beatPhase: beatPhaseAt(timeline, director.clock),
  }),
  measure: (options) => {
    if (!renderer) return null;
    draw();
    return renderer.measure(options);
  },
  go: (dir) => {
    heldFrame = null;
    director.go(dir);
    moved();
    draw();
  },
  goTo: (id) => {
    heldFrame = null;
    director.goTo(chapterIndex(id));
    moved();
    draw();
  },
  chapterStart: (id) => chapterStart(timeline, id),
  holdPosition: (id) => rests[chapterIndex(id)]!,
  measureRect: (rect, options) => {
    if (!renderer) return null;
    draw();
    return renderer.measureRect(rect, options);
  },
  chapters: timeline.chapters.map((c) => c.id),
  scenes: timeline.chapters.map((c) => c.scene),
};
window.__intrinsic = api;
