// The one place everything is wired together: the timeline, the director,
// the reader's scroll and the renderer. Logic lives in timeline/, drawing
// in gl/; this file only connects them to the page.

import "./styles/tokens.css";
import "./styles/site.css";
import { timeline } from "./content/timeline";
import { createWebGL2Renderer, type Renderer } from "./gl/renderer";
import { readPalette } from "./palette";
import { sceneIds, scenes } from "./scenes";
import { describe, type TestApi } from "./test-api";
import { createDirector, STEP } from "./timeline/director";
import { scrollToPosition, type Anchor } from "./timeline/scroll";
import { chapterStart, duration, sample, validateTimeline } from "./timeline/timeline";

validateTimeline(timeline, sceneIds);

const params = new URLSearchParams(location.search);
const testing = params.has("test");
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
const director = createDirector(timeline, { follow: 3, reducedMotion: motionQuery.matches });

const canvas = document.querySelector<HTMLCanvasElement>("#stage");
let renderer: Renderer | null = null;
try {
  renderer = canvas ? createWebGL2Renderer(canvas, scenes) : null;
} catch (error) {
  console.error(error);
}
// The words stand without the picture: with no renderer the page stays as
// it is without script.
if (renderer) document.documentElement.classList.add("has-stage");

const palette = readPalette(getComputedStyle(document.documentElement));

// Each chapter's section is an anchor between scroll and timeline.
let anchors: Anchor[] = [];
const measureAnchors = () => {
  const sections = [...document.querySelectorAll<HTMLElement>("[data-chapter]")];
  anchors = sections.map((s) => ({
    scroll: s.getBoundingClientRect().top + scrollY,
    position: chapterStart(timeline, s.dataset.chapter!),
  }));
  anchors.push({ scroll: document.documentElement.scrollHeight - innerHeight, position: duration(timeline) });
};
const followScroll = () => director.setTarget(scrollToPosition(scrollY, anchors));

const resize = () => {
  if (!canvas || !renderer) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.resize(Math.round(canvas.clientWidth * dpr), Math.round(canvas.clientHeight * dpr));
  measureAnchors();
  followScroll();
};

const draw = () => {
  renderer?.render({
    frame: sample(timeline, director.position),
    clock: director.clock,
    motion: motionQuery.matches ? 0 : 1,
    palette,
  });
};

let paused = testing;
let last = performance.now();
let carry = 0;
const loop = (now: number) => {
  if (!paused) {
    carry = Math.min(carry + (now - last) / 1000, STEP * 5);
    while (carry >= STEP) {
      director.step();
      carry -= STEP;
    }
    draw();
  }
  last = now;
  requestAnimationFrame(loop);
};

addEventListener("scroll", followScroll, { passive: true });
addEventListener("resize", resize);
motionQuery.addEventListener("change", () => director.setReducedMotion(motionQuery.matches));
resize();
director.seek(director.target);
draw();
requestAnimationFrame(loop);

const api: TestApi = {
  pause: () => void (paused = true),
  play: () => void (paused = false),
  seek: (position) => {
    director.seek(position);
    draw();
  },
  step: (n = 1) => {
    followScroll();
    for (let i = 0; i < n; i++) director.step();
    draw();
  },
  state: () => ({
    renderer: renderer?.kind ?? "none",
    paused,
    reducedMotion: motionQuery.matches,
    position: director.position,
    target: director.target,
    clock: director.clock,
    ...describe(sample(timeline, director.position)),
  }),
  measure: () => {
    if (!renderer) return null;
    draw();
    return renderer.measure();
  },
  chapterStart: (id) => chapterStart(timeline, id),
  chapters: timeline.chapters.map((c) => c.id),
};
window.__intrinsic = api;
