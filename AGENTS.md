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
chapter is a signed field, a hand-off of its own turns one chapter's field
into the next's in one drawing, and each chapter's words are drawn inside it. Colour is
only the red, green and blue pulling apart (aberration).

## Commands

Node 24 (`.nvmrc`; `nvm use`). Vitest 5 refuses Node 23, and Node 23's npm
fails to install.

    npm run dev            the dev server, at http://localhost:5173
    npm run quick          types (tsc, src and tests) and unit tests (the pre-commit hook; ~2 s)
    npm run check          all of it: the quick check, the audit, then the build and end-to-end tests (~15 s)
    npm run e2e            builds, serves dist/ on 4173 (vite preview), runs Playwright headless at desk and phone widths
    npm run build          types, then the build to dist/
    [format]               no formatter yet
    [mutate]               no mutation tool yet
    npm run audit          the dependencies' known advisories, at the threshold under Gates
    [updates]              by hand, monthly, a commit each, the audit first
    sh guardrails/next     where every plan in plans/ stands, and what comes next

Nothing writes a baseline yet: there are none.

## Layout

- **The thing itself, without its picture:** `src/timeline/`. `timeline.ts`:
  the chapters, `sample()` (a position to a `Frame`), `holds()`, `handoffFrame()`
  and `sceneFrame()`. `director.ts`: the eased playhead (`go`, `goTo`, a 2.4 s
  travel between holds) and the ambient clock, fixed 1/60 s steps. `gesture.ts`:
  the wheel and touch gate and `keyIntent()`. `address.ts`: a `#hash` against
  the chapter ids.
- **The picture:** `src/gl/renderer.ts` (WebGL2) builds one program per scene
  (a hold) and one per adjacent pair in the timeline (a hand-off), draws the
  one that applies into one target, then `shaders/compose.frag` does paper and
  ink, the RGB split and the grain. `src/gl/sources.ts` joins a program's text:
  the prelude, the scenes it uses and a generated `main()` (`shaders/hold.glsl`,
  or `shaders/handoff.glsl`, which melts the words). `src/gl/words.ts`
  rasterises each section's words into a texture per chapter (glyphs in red, a
  blurred halo in green, mip levels for the melt). A WebGPU renderer would meet
  the same `Renderer` interface.
- **Scenes:** `src/scenes/*.frag`, each a signed field `float field_<scene>(vec2
  p, Side s)` (above 0 is ink, in frame units) and no `main()`. The field library
  (`fStripes`, `fChecker`, `fDisc`, `fUnion`, `fXor`, `fRoundBox`, `bound`,
  `fill`) is in `src/gl/shaders/prelude.glsl`. Registered in `src/scenes/index.ts`.
- **Hand-offs:** `src/scenes/handoffs/<from>-<to>.glsl`, registered in
  `src/scenes/handoffs/index.ts` as `"from>to"` (scene ids). Each defines
  `handoff(p, Side a, Side b, t)` and `stage(p, t)`, 0..1 through it at a pixel.
  `validateTimeline()` refuses an adjacent pair with none.
- **The page:** `index.html` (one `section[data-chapter]` per chapter, the
  `.announce` live region) and `src/styles/`. `src/main.ts` wires everything:
  input listeners, the rail (`nav.rail`), the live region, the hash, `has-stage`.
  It holds no logic.
- **Content:** the film is `src/content/timeline.ts`. Tokens are in
  `src/styles/tokens.css`; shaders read paper and ink through `src/palette.ts`
  (`#rgb` or `#rrggbb` only).
- **Chance:** `src/timeline/random.ts`, from `timeline.seed`. Shaders hash
  the per-chapter seed (`Side.seed`).
- **Persisted shape:** none. Nothing is saved.

## Model features

- **Something the user sees, a new scene:** copy `src/scenes/grid.frag`.
  Write `field_<id>`: bend the coordinates by `s.pull` (from the words),
  return a field, never a colour or a `main()`. Register it in
  `src/scenes/index.ts`, name it from a chapter in `src/content/timeline.ts`
  (with its `aberration`), add the chapter's section to `index.html`, and
  write the hand-off into and out of it (next).
- **A new hand-off:** copy `src/scenes/handoffs/rings-grid.glsl`: `stage`, a
  `bridge` built from the scenes' own helpers (`rings_phase`, `grid_q`,
  `orbit_field`, `tunnel_field`), and `handoff` = `mix(mix(bound(fa),
  bound(fb), s), bound(bridge), bridgeWeight(s))`, so it is exactly field A at
  t = 0 and field B at t = 1 by construction. Register it in
  `src/scenes/handoffs/index.ts`, add it to the contact sheet (`look.spec.ts`
  draws every registered pair at t = 0.1 to 0.9) and read the pictures.
- **Something the reader can do (an input):** it is an action in the fuzzer
  (`tests/e2e/fuzz.spec.ts`) in the same change, and its checks are held in
  `checkInvariants()` there.
- **A tool:** `measure()` and `measureRect()` in `renderer.ts`: brightness
  mean, spread and the per-point values over a 16×16 grid, `chroma` and
  `chromaticShare`; used by `tests/e2e/stage.spec.ts`.
- **Test helpers:** timelines built inline in `tests/unit/*.test.ts`, 120 bpm.

## Test API

`window.__intrinsic` (`src/test-api.ts`, built in `main.ts`). Open `/?test`
to start paused. It offers:

- `seek(position)`, `step(n)` (n fixed steps, then one draw), `pause()`,
  `play()`.
- `seekHandoff(fromId, t)` draws that hand-off at t (ends included);
  `seekScene(id, position)` a chapter's plain scene there; `measureScene(id)`
  measures it at the current position without disturbing a move under way.
  `go(dir)` and `goTo(id)` call the director as the wheel, keys and rail do.
- `state()`: renderer, lost, paused, reducedMotion, position, hold (a chapter
  id, where the film rests or is travelling to), travelling, clock, chapter,
  next, mix, aberration, beatPhase.
- `measure()` and `measureRect(rect)`, which draw and measure at once, with
  `values` for the sampled points; `wordsRect(id)`, a chapter's text block in
  CSS pixels.
- `setWords(on)` (words in the scenes or not), `setGlyphs(on)` (the halo and
  bend without the glyphs), `rebuildWords()` (lay out again from the page).
- `chapterStart(id)`, `holdPosition(id)`, `chapters` and `scenes` (ids, in order).

Playwright starts the built site with `vite preview`, in a fresh context, on
SwiftShader; its wheel is in device pixels, so `tests/e2e/input.ts` scales it.

## Edge cases

For anything new, check what it does:

- **the timeline:** the first chapter at 0, the last chapter (it has no
  next, so it has no hand-off), and positions past either end; reordering
  chapters is refused by name until the new pair has a hand-off
- **input while travelling:** wheel, keys, swipes and rail clicks are ignored
  until the film rests, and wheel momentum for 200 ms after. One gesture, one chapter
- **the ends:** nothing moves back from the first hold or forward from the
  last; Home and End go to them
- **a hand-off:** one program draws both chapters' fields, each with its own
  words melted by `stage`; aberration interpolated, swelling with t. Moving
  backwards plays it in reverse (t from 1 to 0); a jump of several chapters
  plays each hand-off in turn; reduced motion draws none
- **chapter ids are public addresses:** `#<id>` is set on arrival; an id once
  given out is kept (or the plan says otherwise)
- **a hash from outside is untrusted:** looked up in the ids (`address.ts`);
  unknown or malformed opens the first chapter
- **reduced motion:** every move cuts to the next hold, the clock is frozen, no
  beat pulse; the steady aberration stays
- **no script, or no WebGL2:** no stage, rail or input; the cards stand alone
  and the document scrolls natively
- **the context lost and restored:** `build()` makes every program and word
  texture again
- **a shader:** a flat field, so every `fwidth` has a floor
  (`tests/unit/shaders.test.ts`)
- **the words:** chapter ids equal in the timeline and `index.html`, same order;
  the picture reads its words from the page; no word is laid out under the rail
  (`--rail-width`), down to 320px
- **saved:** nothing. **scale:** 2× pixel ratio at a desk's width (capped at 2).
  **phone:** 320px, 200% zoom, a slower GPU

## Gates

| Figure | Budget | Baseline kept in | Tolerance, and why it is that wide | Held by |
| ------ | ------ | ---------------- | ---------------------------------- | ------- |
| none yet | | | | |

- **Audit threshold:** high and critical fail; moderate is reported. An
  exception is written with why, and looked at again within 90 days.
- **Allowed licences:** MIT, BSD-2-Clause, BSD-3-Clause, ISC, Apache-2.0,
  0BSD, Unlicense; anything else is asked about by name.
- **Surviving mutants:** no mutation tool yet. **Accepted findings:** none.

## Done, here

The definition of done's nine points, in this project: unit tests in
`tests/unit/`; a step through the test API in `tests/e2e/stage.spec.ts`;
a picture in `tests/e2e/look.spec.ts`, looked at by eye.

**The fuzzer** is `tests/e2e/fuzz.spec.ts`: seeds 1 to 5, 300 actions each, on
desk only (~22 s in parallel): wheel of 30 to 200 px either way, the eight
keys, a rail click, a swipe, `step(1..150)`. After each `checkInvariants()`
holds: the position is within the film; the hold is a chapter; at rest the
position is the hold's and the hash `#<hold>`; WebGL2, not lost; no page or
console error. A failure names the seed and action (replay: `npx playwright
test fuzz.spec.ts -g "seed 3"`). A seed in which a kind of action never ran
fails. One gesture making exactly one move is criterion 2 in `stage.spec.ts`.

**Criteria's thresholds** (the wheel's 60 px, the swipe's 40 px, chroma 0.02
and 0.2, the 20% chromatic share, the 35% ink in the text block, the glyph
share of 1%) live in `tests/e2e/stage.spec.ts` and `gesture.ts`, each with its
reason beside it. The pass is `npm run check` green.

**Hand-offs** (`stage.spec.ts`, "hand-offs criterion N"): 1 the ends equal the
chapters' own pictures (under 1% of points differ); 3 at t = 0.5 at least 20%
differ from each chapter's plain scene (`BLEND`); 5 the glyphs at t = 0.5
differ from each chapter's by over 1%; 2 no pop, measured as the hand-off's
jump between frames less the plain scenes' jump at the same moments (the
excess), stepping film time at 1×, never above `M1` (0.28: today's most is
0.25, a hard cut at t = 0.5 gives at least 0.32). The same by a real move
(`go(1)`, `step(1)`) cannot tell a hard cut from the move's own speed, so is
not held. `P` (0.15) is only the record of why. Figures: beside the constants.

## What is not held

- No formatter, no lint, no secret scan, no structure check, no licence or
  unused-dependency check. The audit is the only dependency gate.
- No look baselines. The pictures in `test-results/look/` are written and
  looked at by eye.
- No performance gate. The tests reach SwiftShader only. A real GPU, a
  phone GPU, Safari and Firefox are not reached.
- No real trackpad momentum (the lockout is tested with synthetic bursts) or
  touch device (swipes are synthetic TouchEvents).
- No mutation tool: the hand check (put the bug back, see the test fail) stands in.
- No contrast check on the page as drawn: the words are in the canvas.
- No preflight or polish run. The typeface is a system stack standing in; the
  words are drafts, for the author.
- The hand-offs' pop is held only by the 1× excess check, not by a real move.

## How a change lands

The rules are guardrails/GUARDRAILS.md's _Landing a change_. This
project's answers:

- **Merge style:** a merge commit
- **What an agent may do without asking:** nothing
- **Stale after:** 30 days

Straight to the default branch or by PR is the remote's to say, read each time.
The remote is `origin`, https://github.com/onion2k/intrinsic, private.

## Who uses it

Nothing pins it.
