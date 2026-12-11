# Tiles, colour in the drawing, bolder hues, and words as a window

State: landed 2026-12-11.

## Context

You said (2026-12-11) the film leans on rotating about the centre, where the original mostly moves repeating and tiled elements. You also said that the colour is only black swapped for a colour, that the hues are muted, and that the words are an afterthought.

I mocked each point (sheets sent), and you chose:
- **Motion:** all four ideas:
  - sliding rows;
  - the conveyor and the plane wave;
  - truchet arcs;
  - crossing boards and the sliding moiré.
- **Colour in the drawing:** all four ideas:
  - borders and split bands;
  - several inks;
  - overprint;
  - crossing inks.
- **Hues:** bolder: black paper, full-strength inks, mixed in linear light.
- **Words:** the window: a giant heading on black, the picture seen only through its letters, on arrival at each chapter, then giving way to the normal block.

**Measured first.** The canvas draws the token colours exactly, so there is no gamma fault. Three things make it muted:
- the edge inks were lifted towards white to meet 7:1 for the words;
- paper, ink and ink2 are mixed in sRGB, which muddies edges and gradients;
- every chapter has one ink on a tinted paper.

## The approach

### Colour moves out of the shape

The scene target (RGBA8, only red used today) carries four things:

| Channel | Holds |
|---|---|
| r | ink coverage, as now |
| g | an ink selector, 0..1 |
| b | a border mask |
| a | the glyphs |

- **`figure()`** keeps returning its field. It also writes two globals, `gInk` and `gBorder`, which `hold.glsl` and `handoff.glsl` put into g and b.
- **Pose, three new fields:**
  - `inks` (0..1): how far the selector varies;
  - `inkBy`: what it follows: 0 rows, 1 cells, 2 band halves (split bands), 3 the two sets (crossing inks), 4 a hue wheel;
  - `border` (0..1): the coloured border's width.
- **Slicing `inkBy`:** never sliced while `inks > 0`. A unit test on the slice table holds this.
- **`compose.frag`** works in linear light. It turns the tone's colours to linear, picks the ink from `ink`, `ink2` and `ink3` by g (or a hue wheel), draws the border colour where b is set, and converts back to sRGB once.
- **Overprint:** a per-chapter `print` (0..1, eased through a hand-off as aberration is; `frameOf` in `timeline.ts`). At 1 the paper is white and the coverage is read three times, offset like the aberration, as cyan, magenta and yellow multiplied. No extra figure passes.
- **Words, separate from the picture:** the halo still clears the picture to paper. The glyphs (alpha) are drawn by compose in a word ink chosen against the paper: white on black, black on overprint's white.
- **Contrast:**
  - The 7:1 test moves from "every ink against its paper" to "the word ink against every tone's paper", `tests/unit/random-palette.test.ts`.
  - The inks are free to be full strength.
- **Tones in `tokens.css`:** `--tone-<n>-paper` (black), `-ink`, `-ink2`, `-ink3`, `-edge` (the border). `src/palette.ts`: `readPalette`, `toneOf` (gains ink3, edge and print).
- **The six tones** are made bold, from the hues sheet's bottom row.

### Motion that is not rotation: five new pose fields, each a warp or a measure

- **`slide`:** alternate rows of the plane move left and right, a row being one of the board's cells.
- **`travel`:** the plane moves on a diagonal (the conveyor).
- **`morph`:** each cell's shape follows a plane wave across the board: round, square, diamond.
- **`arcs`:** the board's measure is mixed with the truchet tiles' measure. Each tile is flipped by `hash11` of its cell and a wave in time.
- **`glide`:** the echo set's centre glides side to side. Over a board this gives crossing boards; over square rings, the sliding moiré.

**Rules for every one:**
- It is the identity at 0.
- It is mixed into coordinates or the measure, never as a blend of finished fields.
- Its displacement is periodic in the pattern's repeat, and through a move it runs on the move's clock, bounded like `flowTime` and `bandDepth` in `figure()` (`prelude.glsl`). A long-running film must not make a hand-off sweep faster: the lesson of turn>drift.

The plane wave of squares is a pose the figure already draws: the screen with `rounding` 0 and `tone` 1, as `waveAt()` drives orbit.

### Five new chapters, 26 in all, each one or two fields from its neighbours

```
arrival, lattice, shift, weave, floor, whirl, dazzle, crossing, conveyor, orbit, shade, skin, slice,
turn, kaleido, drift, coil, lagoon, spiral, vortex, prism, bloom, echo, tide, moire, rest
```

**The new chapters:**

| Chapter | Pose | Colour |
|---|---|---|
| shift | lattice + slide | three inks by row |
| weave | shift + arcs | overprint, CMY on white |
| crossing | dazzle + glide | crossing inks: red, blue, white |
| conveyor | the square screen + travel + morph | a hue wheel by cell |
| moire | square rings + echo + glide | black and white |

**Colour given to existing chapters:**

| Chapter | Colour |
|---|---|
| whirl | ember, two inks by cell |
| kaleido | violet dots with an edge |
| lagoon | sea, two inks by row |
| vortex | acid, split bands |
| bloom | rose, rings with a border |
| tide | dusk, three inks by band |

- **Black and white:** arrival and lattice stay black and white (the test drops from the first three chapters to the first two). So do floor, dazzle, the torus chapters, turn and moire.
- **New hand-offs:**
  - lattice>shift, shift>weave, weave>floor;
  - dazzle>crossing, crossing>conveyor, conveyor>orbit;
  - tide>moire, moire>rest.
- **Gone:** lattice>floor, dazzle>orbit, tide>rest.
- **Order inside a hand-off:** the colour fields (`inks`, `border`, `print`) are sliced like any other, one at a time, after or before the shape's.

### Words: the window

- **`src/gl/words.ts`** draws a third layer, b: the chapter's heading as large as fits 90% of the stage's width and 40% of its height, centred.
- **`src/timeline/director.ts`:**
  - gains `arrivedAt`, the clock when the film last came to rest on a hold;
  - `window` = 1 for `WINDOW_HOLD` 1.2 s after arrival, then eases to 0 over `WINDOW_EASE` 0.8 s;
  - it is 0 under reduced motion, while travelling and while scrubbing.
- **The hold program:** where `window > 0`, the picture shows only through the big heading's letters (`ink *= mix(1, big, window)`), and the normal block fades in as the window goes.
- **Test API:** `state().window`.

## Files

**The figure and scenes:**
- `src/gl/shaders/prelude.glsl`: the Pose (26 fields), `warpPlane()` (slide, travel), `figure()` (morph, arcs, glide, `gInk`, `gBorder`).
- The mains, `hold.glsl` and `handoff.glsl`, and `compose.frag`.
- `src/scenes/*.frag` and `src/scenes/poses.ts`: every pose gains the new fields at 0.
- Five new scenes, the hand-offs in `src/scenes/handoffs/`, and both registries.

**Colour and the picture:**
- `src/palette.ts` and `src/styles/tokens.css`.
- `src/gl/renderer.ts`: the uniforms, the `print` path, and `measure` reading coverage (below).
- `src/gl/words.ts`: the big-heading layer.

**Timeline, page and documentation:**
- `src/timeline/timeline.ts`: the Chapter's `print`, the Frame's `print`, and `window` plumbed from the director.
- `src/timeline/director.ts`: `arrivedAt`, `window`.
- `src/content/timeline.ts` and `index.html`: the five chapters, with places.
- `src/test-api.ts`: `state().window`.
- `AGENTS.md`: the film, the pose, the colour, the window, the instrument.

**The instrument.** `measure()` and `measureRect()` read the scene target's coverage (r) by default. Shape checks (pops, seams, glyphs, the 35% block) then measure the drawing, not its colouring; an indigo ink would otherwise read as paper. Colour checks (chroma, edges) pass `{ output: true }` to read the screen as drawn.

## Out of scope

- Typefaces: the system stack stays.
- The words' text: still drafts.
- WebGPU.
- A performance gate: frames are measured, not gated.
- The phone's pop check against M, which stays desk only.

## Parts

Where it stands, 2026-12-11: parts 1 to 5 are built and their unit tests are green (130), each
new one seen failing first and under its mutation. Their end-to-end checks run in the pass. On the
coverage instrument (part 1) the stage tests gave 61 passed, 2 failed: floor>whirl's pop, 0.281 at
film speed against M1 0.28, and 0.301 through a real move against its M of 0.293. Both are recalibrated in
part 7 with the rest. Changes from the plan as written: what chooses an ink (inkBy) mixes between
its ways, so it may be sliced at any time, and the test forbidding that went; a light paper is
read from the tone (print is a tone's, not a chapter's) and spreads over a dark one as a ring
from the centre, the inks and papers of the two sides kept apart, because a mix passed through
grey; the hue wheel is the cells' wave through a tone's three inks.

Each part is built test-first, and its check is run before its box is ticked.

- [x] 1. **The instrument:** `measure` reads coverage, `{ output: true }` for colour tests, every e2e test moved to the right one. Check: the stage tests green on today's film; the colour test's tint mutation still fails it.
- [x] 2. **Colour pipeline:**
  - the four channels;
  - `inks`, `inkBy` and `border`;
  - linear compose and `print`;
  - words in their own ink;
  - bold tones in the tokens;
  - the 7:1 test moved to words against paper.

  Check:
  - unit tests (palette, tokens, the poses' new fields, `inkBy` never sliced under `inks`);
  - the shader test;
  - holds pictured: today's chapters unchanged in shape, colour chapters bold.
- [x] 3. **Motion fields** `slide`, `travel`, `morph`, `arcs` and `glide`. Check: unit tests (each 0 in every existing pose, so every existing hold is pixel-identical in coverage); a probe that each moving field's hand-off excess does not grow with the clock (moves at 10 s and 400 s).
- [x] 4. **The five chapters,** their hand-offs, content and places. Check: the slice tests, seams, the glyph test, the place test, and the timeline tests (26 chapters, 25 hand-offs).
- [x] 5. **The window.** Check:
  - director unit tests (`window` 1 then 0 on the clock; 0 under reduced motion, travelling and scrubbing);
  - an e2e test that at arrival the picture outside the big heading is paper, and that after 2 s it is the normal hold;
  - the fuzzer's invariant that `window` is 0 while travelling.
- [x] 6. **The look, for your approval:** a sheet of every hold on desk and phone, and films of the new and recoloured hand-offs. I read them before they reach you.
- [x] 7. **Polish:**
  - Ms calibrated for every pair (polished against a cut at t = 0.5);
  - M1 at film speed on desk and phone;
  - films read again.
- [x] 8. **The pass:**
  - the full check;
  - the fuzzer;
  - frames and first draws against the parent commit;
  - the look on desk and phone;
  - `AGENTS.md`;
  - commit and push to `main`.

**Models:** I wrote this plan on Opus. Parts 1, 3 and 4 depend on the figure's internals and on taste, so I build them on Opus. Part 2's plumbing and part 5's director work suit the Sonnet `builder` from this plan.

## Edge cases

- **The ends:** arrival opens with its window; rest, the last chapter, has no hand-off.
- **Reduced motion:** no window, every motion field frozen with the clock, and colour unchanged.
- **Free scrolling:** no window until the film settles.
- **The context lost and restored:** the big-heading layer and every program are built again.
- **A phone at 320 px:** the big heading fits the width; the normal block stays clear of the rail.
- **Addresses:** every id kept, and five new ids.

## Verification

- `npm run check` green.
- Each new test seen failing first, and again under its mutation.
- The pictures and films read by me before they reach you, then your approval (part 6) before the polish.
- Frames on SwiftShader against the parent commit, in rounds taken in turn.

Not reachable here: a real GPU, Safari, Firefox, a real phone. Each part is committed as it goes green, and pushed to `main` at the end (you asked for pushes straight to `main`).

## The pass, 2026-12-11

- The full check green: 128 passed, 6 skipped, in 1.4 h. That took five tests' stale chapter order (shift is
  third now), longer limits for the tests that share the machine with the pop checks, and turn's
  edge test held at a range over 0.1 rather than 0.25 (its faintest coloured point, among
  sub-pixel dots, is 0.234; a flat field is 0.016; a tint across the fields still fails it).
- Frames on SwiftShader against 3d431a8, desk, five rounds in turn: a hold about 20 ms then, 34 ms
  at first, because compose turned eleven colours to linear light at every pixel three times over.
  They are turned once a frame on the CPU now (`linear()` in `palette.ts`): a hold 24.5 ms, a
  hand-off's middle 28.5 ms against 24.5; first draws of every program 6.4 s against 4.3 s (26
  chapters against 21). The pictures are equal to the last bit at every sampled point.
