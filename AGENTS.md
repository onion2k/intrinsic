# Intrinsic: working on it

A website that plays a scroll-led film of shader scenes, after Still's demo
_Intrinsic Gravity_ ([docs/research.md](docs/research.md)). It is built with
Vite, TypeScript and WebGL2, and has no runtime dependencies. This file says
how it is changed.

Read guardrails/GUARDRAILS.md before changing anything: @guardrails/GUARDRAILS.md

<!-- Written 2026-12-09 from the guardrails kit's template (v0.10.0); updated 2026-12-10 for the figure and poses, the second act, and the torus; 2026-12-11 for the overnight work (free scrolling, eight chapters, tones, moving words), then the tiles, colour in the drawing and the window; then free scrolling by default, two chapters fewer, the window as the only words, and the header and footer. -->

The reader's wheel and swipes scrub a playhead along a timeline counted in beats, settling on
the nearest chapter (or, asked, move it a chapter at a time, as keys and the rail always do);
the page never scrolls. The twenty-four chapters are one figure, posed twenty-four ways, each a step or two from its
neighbours: orbit's halftone draws a torus, lies on it and sees it end on as
rings (shade, skin, slice) before the tunnel of turn, which comes home to the
rings of rest through a second act (drift, coil, spiral, prism, echo). Lattice's rows slide
(shift) and bend into arcs printed out of register (weave); the board lies down (floor), whirls
(whirl) and is carried off as a screen of cells (conveyor) before orbit; kaleido, lagoon, vortex, bloom and tide each follow a chapter with a
fold, a ripple or a whirlpool of it, and moire's triangles slide over themselves before rest. A hand-off
moves the pose one parameter at a time in one drawing. The picture's only words are the window:
on arrival the chapter's heading fills the screen, the picture seen only through its letters,
each edged and lined, easing in and out over two and a half seconds. Over the stage two angled bands carry the site's title
and its credits. The first two chapters are black and white, their colour only the red, green and blue
pulling apart (aberration); eleven later ones name a tone: a paper, three inks the figure chooses
between by row, cell, band half or board, and an edge colour for borders. On black the inks add;
on white (press) they print over each other out of register.

## Commands

Node 24 (`.nvmrc`; `nvm use`). Vitest 5 refuses Node 23, and Node 23's npm
fails to install.

    npm run dev            the dev server, at http://localhost:5173
    npm run quick          types (tsc, src and tests) and unit tests (the pre-commit hook; ~2 s)
    npm run check          all of it: the quick check, the audit, then the build and end-to-end tests (~85 min, most of it the pop checks)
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
  and `sceneFrame()`. `director.ts`: the eased playhead (`go`, `goTo`, a move of
  a chapter's `handoffBeats`, 8 beats, 4.3 s, but a few 10 or 12, exactly one hand-off; `scrub()` and `settle()` for free scrolling) and the ambient clock, fixed 1/60 s
  steps. `gesture.ts`: the wheel and touch gate and `keyIntent()`. `address.ts`:
  a `#hash` against the chapter ids.
- **The picture:** `src/gl/renderer.ts` (WebGL2) builds one program per scene (a
  hold) and one per adjacent pair (a hand-off), draws the one that applies into
  one target, then `shaders/compose.frag` does paper and ink, the RGB split and
  the grain. `src/gl/sources.ts` joins a program's text: the prelude, the scenes
  it uses and a generated `main()` (`shaders/hold.glsl`, which opens the window, or
  `shaders/handoff.glsl`, which draws no words). `src/gl/words.ts` rasterises each section's
  heading into a texture per chapter, as large as the stage takes (the letters blue, the
  line round them red, the line's wider edge green). A WebGPU renderer would meet the same
  `Renderer` interface.
- **The figure and the poses:** `figure(p, Pose, Side)` in
  `src/gl/shaders/prelude.glsl` draws every chapter; a `Pose` is twenty-six numbers
  (`shape`, `cross`, `rounding`, `tone`, `polar`, `scale`, `aspect`, `swell`, `flow`,
  `spiral`, `echo`, `solid`, `skin`, `tilt`, `persp`, `twirl`, `wobble`, `kaleido`, `inks`,
  `inkBy`, `border`, `slide`, `travel`, `morph`, `arcs`, `glide`). `inks`, `inkBy` and `border`
  colour without changing a shape: the figure writes `gInk` (which of three inks; the four ways of
  choosing mix between whole numbers) and `gEdge` (a border's width), which the mains store in the
  scene target's green and blue. The tiles' motions are none of them a turn: `slide` (alternate rows
  to and fro), `travel` (the plane carried on the diagonal, on the move clock and less whole cells,
  as `flow` is), `morph` (a cell's shape following a wave), `arcs` (a truchet's quarter arcs in
  the measure) and `glide` (the echo's centre to and fro). `persp` to `kaleido` warp the plane (`warpPlane()`): a floor and ceiling to a horizon, a whirlpool, a ripple,
  six mirrored wedges spreading out from the centre as a ring. `tone` is how far the dots' sizes follow
  `waveAt()`: a sweep across the flat screen (orbit), three spiral arms in the tunnel (turn),
  read at each cell's centre and capped so a dot never runs into the next. The last three
  are the torus (`torusAt()`, ray-marched, and only where `solid` or `skin` is above 0):
  the dots following its light, the screen lying on its surface, and its tilt to face-on. `shape` is 0 round, 1 square, 2 triangle,
  evenly between. A parameter is mixed into the figure's coordinates or its measure,
  never as a blend of two finished fields: half way, that has edges everywhere and pops. `src/scenes/poses.ts` holds the pose table and the
  **slice table** (which parameter a hand-off moves, over which stretch of t);
  `tests/unit/poses.test.ts` holds it equal to the shaders' constants.
- **Scenes:** `src/scenes/*.frag`: a `const Pose POSE_<SCENE>` and `field_<scene>(p,
  Side s)` = `figure(p, POSE, s)` (above 0 is ink, in frame units; the words bend nothing),
  no `main()`. The field library (`fStripes`, `fCheck`, `fDisc`, `fXor`, `fHalftone`,
  `bound`, `fill`) is in the prelude. Registered in `src/scenes/index.ts` by scene
  id (`rings`, `grid`, `shift`, `weave`, `floor`, `whirl`, `conveyor`, `orbit`, `shade`, `skin`, `slice`, `tunnel`,
  `kaleido`, `drift`, `coil`, `lagoon`, `spiral`, `vortex`, `prism`, `bloom`, `echo`, `tide`, `moire`);
  `rings`, `grid` and `tunnel` are not their chapters' ids.
- **Hand-offs:** `src/scenes/handoffs/<from>-<to>.glsl`, registered in
  `src/scenes/handoffs/index.ts` as `"from>to"` (scene ids). Each defines
  `handoff(p, Side a, Side b, t)`: pose A, then one `P.<param> = mix(A.<param>,
  B.<param>, ramp(t, from, to))` per slice. `validateTimeline()` refuses an adjacent pair with none.
- **The page:** `index.html` (the header and footer, one `section[data-chapter]` per chapter,
  the `.announce` live region) and `src/styles/`. `src/main.ts` wires everything:
  input listeners, the rail (`nav.rail`), the live region, the hash, `has-stage`.
  It holds no logic.
- **Content:** the film is `src/content/timeline.ts`. Tokens are in
  `src/styles/tokens.css`; shaders read paper and ink through `src/palette.ts`
  (`#rgb` or `#rrggbb` only), and a chapter's `tone` from `--tone-<name>-paper`, `-ink`,
  `-ink2`, `-ink3` and `-edge`, mixed through a hand-off by `toneOf()` (a dark paper and a light
  one are kept apart, and `compose.frag` spreads the light one as a ring). Compose mixes in linear
  light, handed its colours already linear (`linear()`, once a frame, not per pixel). The words are drawn in `--ink` on a dark paper and `--paper` on a light one, and those
  are held at 7:1 on every tone's paper by `tests/unit/random-palette.test.ts`, which reads the
  tokens; the inks are free to be full strength.
- **Chance:** `src/timeline/random.ts`, from `timeline.seed`. Shaders hash
  the per-chapter seed (`Side.seed`), which is hashed from the chapter's place in the
  list: a chapter inserted before others gives each of them a new seed (a new angle).
- **Persisted shape:** none. Nothing is saved.

## Model features

- **Something the user sees, a new scene:** a pose one or two parameters from its
  neighbours. Copy `src/scenes/grid.frag`, set its `Pose`, register it in
  `src/scenes/index.ts` and `poses.ts` (the same numbers), name it from a chapter in
  `src/content/timeline.ts` (with its `aberration`, and a `tone` if it has colour), add the chapter's section to
  `index.html`, and write the hand-offs into and out of it.
- **A new hand-off:** copy `src/scenes/handoffs/rings-grid.glsl`: pose slices, one
  parameter at a time, so the ends are exactly the chapters' own pictures. Say them in
  `slices` in `poses.ts` too (tests hold the two equal and no two overlapping),
  register the file, and add it to the contact sheet (`look.spec.ts`).
- **The films:** `npx playwright test look.spec.ts -g "hand-off films"` writes a PNG
  every second step of a real move from each hold; `sh scripts/films.sh` (ffmpeg)
  joins them into `test-results/look/film-<desk|phone>-<pair>.mp4`. To read one,
  tile it: `ffmpeg -i f.mp4 -vf "fps=10,scale=300:-1,tile=6x9" -frames:v 1 out.png`.
- **Something the reader can do (an input):** it is an action in the fuzzer
  (`tests/e2e/fuzz.spec.ts`) in the same change, and its checks are held in
  `checkInvariants()` there.
- **A tool:** `measure()` and `measureRect()` in `renderer.ts`: mean, spread and the
  per-point values over a 16×16 grid of the drawing's coverage (the scene target's red, before
  colour, so a dark ink cannot hide a pop), or with `{ output: true }` of the screen's
  brightness, with `chroma` and `chromaticShare`, for the checks about colour; used by
  `tests/e2e/stage.spec.ts`.
- **Test helpers:** timelines built inline in `tests/unit/*.test.ts`, 120 bpm.

## Test API

`window.__intrinsic` (`src/test-api.ts`, built in `main.ts`). Open `/?test`
to start paused. It offers:

- `setScrollFree(on)`: the wheel and swipes scrub (the default), or move a chapter at a time
  (as the toggle at the rail's foot, or `?scroll=chapters`).
- `seek(position)`, `step(n, draw = true)` (n fixed steps, then one draw, waited for, so
  nothing is left queued for the next test; `false` for state alone), `pause()`, `play()`,
  `beginMove()` (the move clock starts now, as a real move's does: call it where a test plays a
  move by seeking).
- `seekHandoff(fromId, t)` draws that hand-off at t (ends included);
  `seekScene(id, position)` a chapter's plain scene there; `measureScene(id)`
  measures it at the current position without disturbing a move under way.
  `go(dir)` and `goTo(id)` call the director as the wheel, keys and rail do.
- `state()`: renderer, lost, paused, reducedMotion, scrollFree, position, hold (a chapter id,
  where the film rests or is travelling to), travelling, clock, chapter, next, mix,
  aberration, beatPhase, window (0..1, opened by an arrival, closed by anything else; never
  for a seek or a held frame, so a test of a picture is not masked).
- `measure(opts)` and `measureRect(rect, opts)` draw and measure at once, with `values` for
  the sampled points (`{ output: true }` for the screen, as above; `{ grid: n }` for n by n
  points, where a line is thin); `lettersRect(id)`, a chapter's window letters in CSS pixels.
- `setWords(on)`, `setBorder(on)` (the window's letters without their line and edge),
  `rebuildWords()` (lay out again from the page).
- `chapterStart(id)`, `holdPosition(id)`, `chapters` and `scenes` (ids, in order).

Playwright starts the built site with `vite preview`, in a fresh context, on
SwiftShader; its wheel is in device pixels, so `tests/e2e/input.ts` scales it.

## Edge cases

For anything new, check what it does:

- **the timeline:** the first chapter at 0, the last chapter (it has no
  next, so it has no hand-off), and positions past either end; reordering
  chapters is refused by name until the new pair has a hand-off
- **input while travelling:** by chapters (`?scroll=chapters`, or the toggle), wheel, keys,
  swipes and rail clicks are ignored until the film rests, and wheel momentum for 200 ms after.
  One gesture, one chapter. Scrolling freely, the default, the wheel (`SCRUB_WHEEL_PX`, 800, a
  chapter) and a swipe (`SCRUB_SWIPE_SCREENS`, two screens' height) scrub at once, stopping a move where it is; 0.4 s quiet, the film settles on the nearest
  hold, and until then counts as travelling. Reduced motion moves by chapters either way
- **the ends:** nothing moves back from the first hold or forward from the
  last; Home and End go to them
- **a hand-off:** one program draws the figure at the pose between the two
  chapters', one parameter changing at a time, and no words;
  aberration interpolated. Moving backwards plays it in reverse (t from 1 to 0); a
  jump of several chapters plays each hand-off in turn; reduced motion draws none
- **position is in chapters; the move is the hand-off:** t is the position's
  fraction between two holds, and one move is exactly one hand-off
- **scene time is the clock:** a scene runs on the ambient clock alone, never on
  the position: the same picture at the same clock wherever the playhead is
- **chapter ids are public addresses:** `#<id>` is set on arrival; an id once
  given out is kept: a dropped chapter's id is `retired` in the timeline, naming the chapter it
  now opens (dazzle and crossing open conveyor). A hash from outside is untrusted: looked up
  in the ids, then the retired ones (`address.ts`); unknown or malformed opens the first chapter
- **reduced motion:** every move cuts to the next hold, the clock is frozen, no; no window
  beat pulse; the steady aberration stays
- **no script, or no WebGL2:** no stage, rail or input; the header, the cards and the footer
  stand alone and the document scrolls natively
- **loading:** a spinner (`.loader`) covers the page from before its first paint (an inline
  script in `index.html` sets `html.loading`) until the stage's first frame; with no WebGL2 it
  goes at once, without script it never shows, and if the module never runs it goes after 15 s
- **the context lost and restored:** `build()` makes every program and word
  texture again
- **a shader:** a flat field, so every `fwidth` has a floor (`tests/unit/shaders.test.ts`)
- **the window:** opened by an arrival at a hold (a move landing, a scrub settling, the page
  opening), easing in over 0.4 s, whole for 1.2 s and gone by 2.4 s (`windowAt()`); closed by a seek, a scrub or a move setting off; never
  in a hand-off (its program has none) or a frame a test holds. A heading the stage cannot fit is
  held to 0.9 of its width and 0.4 of its height (`windowSize()`)
- **the words:** chapter ids equal in the timeline and `index.html`, same order; the picture
  reads each heading from the page and draws it only as the window: once it closes, and in
  every hand-off, the picture with words is the picture without
- **the header and footer:** fixed and tilted over the stage, running off the screen's edges (the
  header off the top, the footer off the bottom, both off the sides), beneath the rail and the toggle;
  at every width, down to 320px, they cover no rail button, the toggle or a window's letters
- **saved:** nothing. **scale:** 2× pixel ratio (capped). **phone:** 320px, 200% zoom, a slower GPU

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

The nine points here: unit tests in `tests/unit/`; a step through the test API in
`tests/e2e/stage.spec.ts`; a picture and the films in `tests/e2e/look.spec.ts`, looked at by eye.

**The fuzzer** is `tests/e2e/fuzz.spec.ts`: seeds 1 to 5, 300 actions each, desk
only (21 to 30 s a seed in parallel, 90 s allowed): wheel of 30 to 200 px either way, the eight keys, a
rail click, a swipe, the scroll toggle, `step(1..258)`. After each `checkInvariants()` holds: the
position is within the film; the hold is a chapter; at rest the position is the
hold's and the hash `#<hold>`; the toggle shows the scroll mode; WebGL2, not lost; no page or console error. A
failure names the seed and action (replay: `npx playwright test fuzz.spec.ts -g
"seed 3"`). A seed in which a kind of action never ran fails.

**Criteria's thresholds** (the wheel's 60 px, the swipe's 40 px, chroma 0.02
and 0.2, colour within 6 px of an edge, the letters' border over 3% of their box and most of
it white) live in `tests/e2e/stage.spec.ts` and `gesture.ts`, each with its
reason beside it. The pass is `npm run check` green.

**Hand-offs** (`stage.spec.ts`, "hand-offs criterion N"): 1 the ends equal the
chapters' own pictures (under 1% of points differ); 2 no pop, measured as the hand-off's jump between
frames less the larger jump of the plain scenes at the same moments (the excess).
At film speed (stepping film time at 1×, desk and phone) it stays under `M1`, and through a real
move (`go(1)`, `step(1)`, desk) under `M`: each one per hand-off, midway between that pair's
polished most and a hard cut's at t = 0.5 (one limit cannot: weave>floor's polished 0.297 is
above conveyor>orbit's cut, 0.234). A pair's figure moves by some hundredths with the clock its
move starts on, so a change to any move's length can move the others': calibrate again, all pairs. The move's landing frame is left out: it opens the window.
That check is desk only: phone is held by M1. A move that sweeps fine chequers fast reads as a cut: slow it (more beats, a wider slice) rather than widen its M. One that mixes two measures of very different reach (the board's ten bands, the arcs' one) streams bands however slow it is: give the smaller the larger's whole count (the arcs do). One change at a time is `tests/unit/handoffs.test.ts`.
The plan's criterion 3 (a blend, not a cut) is gone: with neighbours this close it
holds nothing the pop checks do not. Figures and dates: beside the constants.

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
- No contrast check on the page as drawn: the window's letters are in the canvas. The words'
  colours are held at 7:1 on every tone's paper as tokens, and the header and footer are
  `--ink` on `--paper`, but the grain and the RGB split over a picture are not measured.
- No preflight or polish run. The typeface is a system stack standing in; the
  words are drafts, for the author.
- The films are judged by eye (`test-results/look/film-*.mp4`): a warp or a
  shimmer is read, not measured. The real-move pop (M) is held on desk only; phone by M1.

## How a change lands

The rules are guardrails/GUARDRAILS.md's _Landing a change_. This
project's answers:

- **Merge style:** a merge commit
- **What an agent may do without asking:** nothing
- **Stale after:** 30 days

Straight to the default branch or by PR is the remote's to say, read each time.
The remote is `origin`, https://github.com/onion2k/intrinsic, public since 2026-12-12. Every
push to `main` is built and published to https://onion2k.github.io/intrinsic/ by
`.github/workflows/pages.yml` (no tests there: the full check is run before landing).

## Who uses it

Nothing pins it.
