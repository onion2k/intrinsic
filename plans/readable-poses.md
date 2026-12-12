# Readable poses: each chapter said once, by what makes it, and the figure in named steps

State: landed 2026-12-12 on main. Written from the user's choice of option 1 (keep the poses, make
them readable); built on `main` once agreed.

## Context

The user finds it hard to see how the shaders work, now that the film is settled, and chose to
keep the poses (they are why a hand-off reads as one drawing changing) and make them readable
rather than replace them with standalone shaders. Measured at 851badd:

- **Every chapter is said twice, each time as 26 numbers by position.** `src/scenes/<scene>.frag`
  (23 files) holds `const Pose POSE_X = Pose(1.0, 0.5, 0.0, …)` and a one-line field that calls
  `figure()`; `src/scenes/poses.ts` holds the same 26 numbers again, by name, and a test holds the
  two equal. Yet a chapter differs from a neutral pose in one to seven fields (grid 1, rings 1,
  floor 2, prism 2, … conveyor 6, kaleido 6, vortex 7).
- **Every hand-off is said twice.** `src/scenes/handoffs/<from>-<to>.glsl` (23 files) and the
  `slices` table in `poses.ts`, held equal by a test. Every one of the 46 files was scanned: each
  is boilerplate and nothing else (a pose constant and a call; or A, B, one
  `P.x = mix(A.x, B.x, ramp(t, from, to))` a slice, and a call). Not one has code of its own.
- **`figure()`** (`src/gl/shaders/prelude.glsl`, 606 lines in all) is one function of about 210
  lines: the plane's warps, the tunnel's wrap, the torus, the bands and the board, the arcs, the
  echo, the inks and the rims in one body, its comments explaining each fix rather than the flow.

## The approach

1. **Each chapter said once, in `src/scenes/poses.ts`, by what makes it.** A neutral pose
   (`NEUTRAL`: round concentric bands, every ability off) and each scene written as its
   differences, with named values for the fields that choose rather than measure:

       conveyor: pose({ shape: SQUARE, tone: 1, inks: 1, inkBy: CELLS, travel: 1, morph: 1 }),

   `SHAPE` (`ROUND` 0, `SQUARE` 1, `TRIANGLE` 2) and `INK_BY` (`ROWS` 0, `CELLS` 1, `BAND_HALVES` 2,
   `ECHO` 3) are named once in `poses.ts`. Each scene keeps its one-line description beside it.
2. **Each hand-off said once,** as its row of `slices` in the same file, with the one-sentence
   description its `.glsl` header now carries moved beside it.
3. **The GLSL for both is written from the tables,** at program-build time, by
   `src/gl/sources.ts`: a scene's `const Pose POSE_X` and `field_x()`, and a hand-off's
   `handoff()`, the same text the files hold now. The 46 files and the two `?raw` registries go;
   `src/scenes/index.ts` and `src/scenes/handoffs/index.ts` export the ids and keys from the tables.
   The two tests that held the files equal to the tables go with the files (nothing is said twice).
4. **`figure()` in named steps,** each a function in `prelude.glsl` taking and returning what the
   next needs, in the order they run, with a short header at the top of the figure section saying
   the steps:

       plane    the swell, warpPlane(), the turn, the rows' slide, the travel
       wrap     flat to the tunnel (polar), its flow and the spiral
       torus    the march and the skin, where solid or skin ask for it
       measure  the bands and the board: shape, cross, the arcs, the echo
       cells    the screen of dots or squares: rounding, tone (waveAt), morph
       ink      which ink (inks, inkBy), the border, the rims

   The comments that explain a fix stay with the code they explain; each step gains one line on
   what it does. No arithmetic changes: the code is moved, not rewritten.
5. **A guide, `docs/figure.md`:** the steps, each field in a line, and each chapter with its few
   settings and a picture (from `look.spec.ts`'s holds), so a reader sees the film as a table.
6. **`AGENTS.md`:** Layout (no scene or hand-off files), Model features (a new scene is a line in
   `poses.ts`; a new hand-off a row of slices), Edge cases where they name the files.

## Files

- `src/scenes/poses.ts` (the tables, `NEUTRAL`, `pose()`, the named values)
- `src/gl/sources.ts` (writes a scene's and a hand-off's GLSL from the tables)
- `src/scenes/index.ts`, `src/scenes/handoffs/index.ts` (ids and keys from the tables)
- `src/gl/shaders/prelude.glsl` (`figure()` in steps)
- removed: `src/scenes/*.frag` (23), `src/scenes/handoffs/*.glsl` (23)
- `src/timeline/timeline.ts` if it reads the registries' shape
- tests: `tests/unit/poses.test.ts`, `handoffs.test.ts`, `shaders.test.ts`, a new
  `tests/unit/sources.test.ts`; `tests/e2e/look.spec.ts` if it lists files
- `docs/figure.md`, `AGENTS.md`

## Out of scope

- Any change to what is drawn: every hold and hand-off is to be the same picture, point for point.
- The poses' values, the slices' timing, the M tables, the moves' beats.
- The compose pass, the palette, the page.
- Renaming the pose's fields (they are named in tests, comments and the docs; a rename is its own
  change, if wanted).

## Parts

- [x] 1. **The pictures pinned first.** A one-off script, run on 851badd before anything changes,
  writes every hold (24) and every hand-off at t = 0.25, 0.5 and 0.75 (69) at a fixed clock and
  seed, desk size, the screen's output on a 64×64 grid, to `test-results/pinned/before.json`.
  Check: run twice, equal to the last bit (the instrument holds still).
- [x] 2. **The tables by difference.** `NEUTRAL`, `pose()`, the named values; every scene in
  `poses.ts` written as its differences. Check: a unit test that each scene's pose equals the
  26 numbers its `.frag` file holds today (taken into the test as a literal, once), and the
  existing pose and slice tests green.
- [x] 3. **The GLSL written from the tables.** `sources.ts` writes the scene and hand-off text;
  the registries read the tables; the 46 files go. Check: a new `sources.test.ts` that the text
  written for each scene and hand-off equals, line for line (whitespace aside), the file it
  replaces (taken from 851badd by the test's fixture, then the fixture deleted once green, as the
  next check holds it); the pinned pictures equal to the last bit; criterion 1 (the seams).
- [x] 4. **`figure()` in named steps.** Check: the pinned pictures equal to the last bit; the
  shader tests (fwidth floors); frame cost against 851badd, headless, holds and hand-offs, within
  the run-to-run wobble (measured: about ±1 ms a frame on this machine).
- [x] 5. **The guide and `AGENTS.md`.** Check: every scene and hand-off in the guide (a unit
  test that `docs/figure.md` names every scene id), read by eye.
- [x] 6. **The pass:** the full check (the pop tests on unchanged M tables are the test that the
  motion is unchanged), the fuzzer, the pinned pictures, frame cost, the look pictures read; then
  commit and push on the user's word.

## Edge cases

- **A scene the tables do not name, or a hand-off without slices:** refused by name, as
  `validateTimeline()` and the registry do now.
- **A field misspelt in a scene's differences:** TypeScript refuses it (`Partial<Pose>`).
- **The context lost and restored:** `build()` writes the same text from the tables again.
- **The equality of pictures, exactly:** if moving code into functions changes a last bit on
  SwiftShader (it should not: the same operations in the same order), the step is undone and
  done smaller until it holds; a tolerance is not widened to let it through.

## Verification

- Pictures pinned before and compared after, every hold and three points of every hand-off,
  exactly.
- The pop tests on unchanged M tables, desk and phone, and criterion 1.
- Frame cost against 851badd.
- Not reachable: a real GPU (the compiler there may inline differently; the source is the same
  arithmetic), Safari, Firefox.

**Models:** written on Opus. Parts 2, 3 and 5 are mechanical and suit Sonnet or the `builder`
agent; part 4 (moving `figure()` without changing a bit) is best done on Opus.
