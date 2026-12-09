# Intrinsic: working on it

A website that plays a scroll-led film of shader scenes, after Still's demo
_Intrinsic Gravity_ ([docs/research.md](docs/research.md)). It is built with
Vite, TypeScript and WebGL2, and has no runtime dependencies. This file says
how it is changed.

Read guardrails/GUARDRAILS.md before changing anything: @guardrails/GUARDRAILS.md

<!--
Written 2026-12-09 from what the code does at the first scaffold, before
the first commit, from the guardrails kit's template (v0.10.0).
-->

The reader's scroll moves a playhead along a timeline counted in beats.
Each chapter is a fragment shader, a transition shape carries one chapter
into the next, and each chapter's words sit over its scene.

## Commands

Node 24 (`.nvmrc`; `nvm use`). Vitest 5 refuses Node 23, and Node 23's npm
fails to install.

    npm run dev            the dev server, at http://localhost:5173
    npm run quick          types (tsc, src and tests) and unit tests (the pre-commit hook; ~2 s)
    npm run check          all of it: the quick check, the audit, then the build and end-to-end tests (~15 s)
    npm run e2e            builds, serves dist/ with vite preview on 4173, and runs Playwright headless at desk and phone widths
    npm run build          types, then the build to dist/
    [format]               no formatter yet
    [mutate]               no mutation tool yet
    npm run audit          the dependencies' known advisories, at the threshold under Gates
    [updates]              by hand, monthly, a commit each, the audit first
    sh guardrails/next     where every plan in plans/ stands, and what comes next

Nothing writes a baseline yet: there are none.

## Layout

- **The thing itself, without its picture:** `src/timeline/`.
  `timeline.ts` holds the chapters and `sample()`, which turns a position
  into a `Frame`. `director.ts` is the eased playhead and ambient clock,
  stepped at a fixed 1/60 s. `scroll.ts` turns scroll into a position,
  piecewise between chapter anchors.
- **The picture:** `src/gl/renderer.ts` (WebGL2). It draws each scene to a
  target, then `shaders/compose.frag` does the transition, the palette, the
  beat split and the grain. A WebGPU renderer would meet the same
  `Renderer` interface.
- **Scenes:** `src/scenes/*.frag`. Each is a body joined to
  `src/gl/shaders/prelude.glsl` and registered in `src/scenes/index.ts`.
- **The page:** `index.html` (the words, one `section[data-chapter]` per
  chapter) and `src/styles/`. `src/main.ts` is the one place things are
  wired together, and holds no logic.
- **Content:** the film is in `src/content/timeline.ts`. Tokens are in
  `src/styles/tokens.css`; the shaders read the colours from there through
  `src/palette.ts`, so they must stay `#rgb` or `#rrggbb`.
- **Chance:** `src/timeline/random.ts`, from `timeline.seed`. Shaders hash
  the per-chapter `uSeed`.
- **Persisted shape:** none. Nothing is saved.

## Model features

- **Something the user sees, a new scene:** copy `src/scenes/grid.frag`.
  Write ink to red and tone to green through `emit()`, never a colour.
  Register it in `src/scenes/index.ts`, name it from a chapter in
  `src/content/timeline.ts`, and add the chapter's section to `index.html`.
  A new transition adds its name to `TRANSITIONS` in `timeline.ts` and a
  branch to `transitionMask()` in `compose.frag`, in the same order.
- **A tool:** `measure()` in `renderer.ts`, which gives brightness mean and
  spread over a 16×16 grid, reached through the test API and used by
  `tests/e2e/stage.spec.ts`.
- **Test helpers:** the timelines built inline in `tests/unit/*.test.ts`,
  at 120 bpm so the sums read easily.

## Test API

`window.__intrinsic` (`src/test-api.ts`, built in `main.ts`). Open `/?test`
to start paused. It offers `seek(seconds)`; `step(n)`, which takes n fixed
steps following the scroll, then draws once; `state()`, which gives the
renderer, position, target, clock, chapter, next, mix, colour and
reducedMotion; `measure()`; `chapterStart(id)`; and `chapters`. Playwright
starts the built site with `vite preview`, in a fresh context, on
SwiftShader.

## Edge cases

For anything new, check what it does:

- **the timeline:** the first chapter at 0, the last chapter (it has no
  next, so it never transitions), and positions past either end
- **a transition:** both scenes drawn, colour interpolated
- **reduced motion:** the director rests at each chapter's still point,
  the clock is frozen, and there is no beat pulse
- **no script, or no WebGL2:** the stage is hidden and the cards stand alone
- **the context lost and restored:** `build()` makes everything again
- **a shader:** a flat field, so every `fwidth` has a floor
  (`tests/unit/shaders.test.ts`)
- **the words:** every chapter id in both the timeline and `index.html`,
  in the same order (`stage.spec.ts`)
- **saved:** nothing is saved
- **scale:** a 2× device pixel ratio at a desk's width; the ratio is
  capped at 2
- **phone:** a narrow screen, 320px, 200% zoom, and a slower GPU

## Gates

| Figure | Budget | Baseline kept in | Tolerance, and why it is that wide | Held by |
| ------ | ------ | ---------------- | ---------------------------------- | ------- |
| none yet | | | | |

- **Audit threshold:** high and critical fail. Moderate is reported. An
  exception is written with why, and looked at again within 90 days.
- **Allowed licences:** MIT, BSD-2-Clause, BSD-3-Clause, ISC, Apache-2.0,
  0BSD, Unlicense. Anything else is asked about by name.
- **Surviving mutants:** no mutation tool yet, said under What is not held.
- **Accepted findings:** none yet.

## Done, here

The definition of done's nine points, in this project: unit tests in
`tests/unit/`; a step through the test API in `tests/e2e/stage.spec.ts`;
a picture in `tests/e2e/look.spec.ts`, looked at by eye. There is no
fuzzer, no invariants and no gates' figures yet. The pass is `npm run
check` green.

## What is not held

- No formatter, no lint, no secret scan, no structure check, no licence or
  unused-dependency check. The audit is the only dependency gate.
- No look baselines. The pictures in `test-results/look/` are written and
  looked at by eye.
- No performance gate. The tests reach SwiftShader only. A real GPU, a
  phone GPU, Safari and Firefox are not reached.
- No fuzzer, and no invariants beyond the unit tests.
- No mutation tool. The hand check (put the bug back, see the test fail)
  stands in.
- No contrast check on the page as drawn. Cards are white on black (21:1),
  and the accents appear only in the canvas.
- No preflight or polish run. The typeface is a system stack standing in
  until a direction is agreed. The words are drafts, for the author.

## How a change lands

The rules are guardrails/GUARDRAILS.md's _Landing a change_. This
project's answers:

- **Merge style:** a merge commit
- **What an agent may do without asking:** nothing
- **Stale after:** 30 days

Whether a change goes straight to the default branch or by PR is the
remote's to say, by protecting the branch or not, and is read from it
each time. The remote is `origin`, https://github.com/onion2k/intrinsic,
private.
## Who uses it

Nothing pins it.
