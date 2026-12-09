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

The reader's wheel, keys and swipes move a playhead along a timeline
counted in beats, one chapter to a move; the page never scrolls. Each
chapter is a fragment shader, a transition shape carries one chapter into
the next, and each chapter's words are drawn inside its scene. Colour is
only the red, green and blue pulling apart (aberration).

## Commands

Node 24 (`.nvmrc`; `nvm use`). Vitest 5 refuses Node 23, and Node 23's npm
fails to install.

    npm run dev            the dev server, at http://localhost:5173
    npm run quick          types (tsc, src and tests) and unit tests (the pre-commit hook; ~2 s)
    npm run check          all of it: the quick check, the audit, then the build and end-to-end tests (~15 s)
    npm run e2e            builds, serves dist/ with vite preview on 4173, and runs Playwright headless at desk and phone widths (the fuzzer on desk only)
    npm run build          types, then the build to dist/
    [format]               no formatter yet
    [mutate]               no mutation tool yet
    npm run audit          the dependencies' known advisories, at the threshold under Gates
    [updates]              by hand, monthly, a commit each, the audit first
    sh guardrails/next     where every plan in plans/ stands, and what comes next

Nothing writes a baseline yet: there are none.

## Layout

- **The thing itself, without its picture:** `src/timeline/`.
  `timeline.ts` holds the chapters, `sample()` (a position to a `Frame`) and
  `holds()` (each chapter's resting position). `director.ts` is the eased
  playhead: `go`, `goTo`, a 2.4 s travel between holds, and the ambient
  clock, stepped at a fixed 1/60 s. `gesture.ts` is the wheel and touch gate
  and `keyIntent()`, pure, with the clock handed in. `address.ts` parses a
  `#hash` against the chapter ids.
- **The picture:** `src/gl/renderer.ts` (WebGL2). It draws each scene to a
  target, then `shaders/compose.frag` does the transition, the radial RGB
  split and the grain. `src/gl/words.ts` rasterises each section's words
  into a texture per chapter (glyphs in red, a blurred halo in green). A
  WebGPU renderer would meet the same `Renderer` interface.
- **Scenes:** `src/scenes/*.frag`. Each is a body joined to
  `src/gl/shaders/prelude.glsl` and registered in `src/scenes/index.ts`.
- **The page:** `index.html` (the words, one `section[data-chapter]` per
  chapter, and the `.announce` live region) and `src/styles/`.
  `src/main.ts` is the one place things are wired together: the input
  listeners, the rail (`nav.rail`, built from the sections), the live
  region, the hash on arrival, and `has-stage`. It holds no logic.
- **Content:** the film is in `src/content/timeline.ts`. Tokens are in
  `src/styles/tokens.css`; the shaders read the paper and ink from there through
  `src/palette.ts`, so they must stay `#rgb` or `#rrggbb`. Only paper and ink.
- **Chance:** `src/timeline/random.ts`, from `timeline.seed`. Shaders hash
  the per-chapter `uSeed`.
- **Persisted shape:** none. Nothing is saved.

## Model features

- **Something the user sees, a new scene:** copy `src/scenes/grid.frag`.
  Bend the coordinates by `wordsPull()`, and write ink to red and tone to
  green through `emit()`, never a colour: `emit()` clears the field under
  the words and flips the glyphs. Register it in `src/scenes/index.ts`,
  name it from a chapter in `src/content/timeline.ts` (with its
  `aberration`), and add the chapter's section to `index.html`. A new
  transition adds its name to `TRANSITIONS` in `timeline.ts` and a branch to
  `transitionMask()` in `compose.frag`, in the same order.
- **Something the reader can do (an input):** it is an action in the fuzzer
  (`tests/e2e/fuzz.spec.ts`) in the same change, and its checks are held in
  `checkInvariants()` there.
- **A tool:** `measure()` and `measureRect()` in `renderer.ts`, which give
  brightness mean, spread and the per-point values over a 16×16 grid, and
  `chroma` and `chromaticShare` (how far the channels part, and how much of
  the picture is coloured), reached through the test API and used by
  `tests/e2e/stage.spec.ts`.
- **Test helpers:** the timelines built inline in `tests/unit/*.test.ts`,
  at 120 bpm so the sums read easily.

## Test API

`window.__intrinsic` (`src/test-api.ts`, built in `main.ts`). Open `/?test`
to start paused. It offers:

- `seek(position)`, `step(n)` (n fixed steps, then one draw), `pause()`,
  `play()`.
- `go(dir)` and `goTo(id)`, which call the director as the wheel, keys and
  rail do.
- `state()`: renderer, lost, paused, reducedMotion, position, hold (a chapter
  id, where the film rests or is travelling to), travelling, clock, chapter,
  next, mix, aberration, beatPhase.
- `measure()` and `measureRect(rect)`, which draw and measure at once, with
  `values` for the sampled points; `wordsRect(id)`, a chapter's text block in
  CSS pixels.
- `setWords(on)` (words in the scenes or not), `setGlyphs(on)` (the halo and
  bend without the glyphs), `rebuildWords()` (lay out again from the page).
- `chapterStart(id)`, `holdPosition(id)`, and `chapters`.

Playwright starts the built site with `vite preview`, in a fresh context, on
SwiftShader. Its wheel is in device pixels, so `tests/e2e/input.ts` scales it
for a phone.

## Edge cases

For anything new, check what it does:

- **the timeline:** the first chapter at 0, the last chapter (it has no
  next, so it never transitions), and positions past either end
- **input while travelling:** wheel, keys, swipes and rail clicks are
  ignored until the film rests, and wheel momentum for 200 ms (wall-clock)
  after the last event. One gesture moves one chapter
- **the ends:** nothing moves back from the first hold or forward from the
  last; Home and End go to them
- **a transition:** both scenes drawn, each with its own words; aberration
  interpolated
- **chapter ids are public addresses:** `#<id>` is set on arrival, so an id,
  once given out, is kept (rename by adding the new id and keeping the old
  one working, or by saying so in the plan)
- **a hash from outside is untrusted:** it is looked up in the list of ids
  (`address.ts`), never used as is; unknown or malformed opens the first chapter
- **reduced motion:** every move cuts to the next hold, the clock is frozen,
  and there is no beat pulse; the steady aberration stays
- **no script, or no WebGL2:** the stage, rail and input are not made; the
  cards stand alone and the document scrolls natively
- **the context lost and restored:** `build()` makes everything again,
  the word textures included
- **a shader:** a flat field, so every `fwidth` has a floor
  (`tests/unit/shaders.test.ts`)
- **the words:** every chapter id in both the timeline and `index.html`,
  in the same order (`stage.spec.ts`); the picture reads its words from
  the page; the stage ends where the rail begins (`--rail-width`), so no
  word is laid out under it, at any width down to 320px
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
a picture in `tests/e2e/look.spec.ts`, looked at by eye.

**The fuzzer** is `tests/e2e/fuzz.spec.ts`: seeds 1 to 5, one test each,
300 actions a seed, on the desk project only (~22 s for the five, in
parallel). The actions are what a reader can do: wheel of 30 to 200 px
either way, the eight keys, a click on a rail button, a swipe, and
`step(1..150)`. After each action `checkInvariants()` (in that file) holds:
the position is within the film; the hold is a chapter; at rest the position
is exactly the hold's and the hash is `#<hold>`; the renderer is WebGL2 and
not lost; no page or console error. A failure names the seed and action.
Replay one with `npx playwright test fuzz.spec.ts -g "seed 3"`. It also
fails a seed in which a kind of action never ran. It does not check that a
gesture makes exactly one move (a lockout removed passes it): that is
criterion 2 in `stage.spec.ts`.

**Criteria's thresholds** (the wheel's 60 px, the swipe's 40 px, chroma
0.02 and 0.2, the 20% chromatic share, the 35% ink in the text block, the
glyph share of 1%) live in `tests/e2e/stage.spec.ts` and `gesture.ts`, each
with its reason beside it. The pass is `npm run check` green.

## What is not held

- No formatter, no lint, no secret scan, no structure check, no licence or
  unused-dependency check. The audit is the only dependency gate.
- No look baselines. The pictures in `test-results/look/` are written and
  looked at by eye.
- No performance gate. The tests reach SwiftShader only. A real GPU, a
  phone GPU, Safari and Firefox are not reached.
- No real trackpad momentum: Playwright's wheel has none, so the lockout
  is tested with synthetic bursts. No real touch device: swipes are
  synthetic TouchEvents.
- No mutation tool. The hand check (put the bug back, see the test fail)
  stands in.
- No contrast check on the page as drawn. The rail is ink on paper (21:1)
  and the words are in the canvas, so no tool reads them.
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
