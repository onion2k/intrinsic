# Seamless hand-offs: each chapter becomes the next

State: landed on main at 67895f5, 2026-12-10.

## Context

In Still's Intrinsic Gravity, each part flows into the next. This site doesn't do that yet. Each scene is drawn into its own picture, already turned to black and white, and `compose.frag` then cuts between the two pictures through an iris, stripes or tiles mask. Two finished images are switched, so the shapes never meet, and the mask's edge is a seam.

Your choices:

- **Designed match cuts:** a hand-made hand-off for each pair of chapters.
- **Words:** letters melt into the next chapter's letters.
- **Staging:** varied per chapter.

## How it works

**Scenes become shape fields.** Each scene becomes a GLSL function, `float field_<scene>(vec2 p, Side s)`, that returns a signed field: above 0 is ink. A small library in the prelude builds fields: stripes, checker, disc, union, xor, and rounded boxes. One `fill()` turns a field into anti-aliased ink, so blending two fields gives a clean edge at every instant.

**A hand-off is a function of its own.** It lives at `src/scenes/handoffs/<from>-<to>.glsl` as `float handoff(vec2 p, Side a, Side b, float t)`. It equals `field_from` at t = 0 and `field_to` at t = 1, and has a designed bridge in between, staged in its own way. It is drawn in one pass: there is no second picture and no mask.

**The renderer** compiles one program per scene (for holds) and one per adjacent pair (for hand-offs). It draws one scene target, and compose keeps only paper and ink, the RGB split and the grain.

**The timeline** keeps `transitionBeats`, and `transition` goes. Validation refuses a timeline whose neighbouring chapters have no registered hand-off, naming the pair, so reordering chapters fails loudly rather than drawing a cut.

**Words melt.** In a hand-off both chapters' word textures are bound:

- The glyphs morph as fields: `mix(glyphA − ½, glyphB − ½, s)`, using the hand-off's own staging `s(p, t)`.
- The halo, the mass, is mixed the same way, so the bend follows it.
- At holds nothing changes, and criterion 9 still holds there.

## The four hand-offs (a first design, shown to you as a contact sheet before polishing)

1. **arrival → lattice (rings → chequerboard), staged out from the mass.** The rings square off: their measure of distance runs from round to square. A second, crossing set of bands then splits the square rings into the board. The mass disc shrinks into the board's swelling.
2. **lattice → orbit (board → discs), staged as a diagonal sweep along the board.** The squares round into dots, the dots fall inward under the pull, and they merge into the orbiting discs.
3. **orbit → turn (discs → tunnel), staged from the centre outward: the fall.** The orbits spiral into the centre disc. The disc opens into the tunnel's mouth, and the chequered tunnel unrolls outward from it. The aberration swells here, as colour arrives.
4. **turn → rest (tunnel → rings), staged across the whole frame at once, calmly.** The tunnel's angular bands thin to nothing, which leaves its depth rings. Depth (1/r) relaxes to plain distance (r), and they become the closing rings.

Moving backwards plays the same hand-off in reverse. A jump of several chapters plays each hand-off in turn. Reduced motion still cuts from hold to hold, so no hand-off frame is drawn.

## Acceptance criteria

1. **No seam where a hand-off begins or ends.** The frame just before a transition (the scene program) and its first frame (the hand-off program at t = 0), at the same clock, differ in under 1% of sampled pixels. The same holds at t = 1 against the next chapter's start, for all four pairs.
2. **No jump inside a hand-off.** *(Changed on 2026-12-10, on the user's decision: the first form, a bound P on the share of flipped points per frame, was confounded by travel speed, since the move runs the film at about 3.5x and the plain scenes alone then jump 0.2 to 0.5 a frame.)* At each pair of consecutive frames of a real move (`go(1)`, then `step(1)`), the hand-off's jump is the share of the 16×16 sampled points that flip (by more than 0.5). The scene's jump is the larger of the plain from-scene's and the plain to-scene's jump between the same two moments. The excess is the hand-off's jump less the scene's, and it never exceeds M, for all four hand-offs. M is calibrated by measurement: above the polished hand-offs' largest excess plus the run-to-run wobble, below the smallest largest-excess of a hard cut at t = 0.5. The same excess stepping film time at 1x (positions 1/60 s apart through the hand-off) never exceeds M1, calibrated the same way. **Status:** M1 is written (0.28, `stage.spec.ts`). M cannot be: through a real move the hard cut's excess is 0 for orbit>turn and turn>rest (the scenes' own jump swamps it), below the polished hand-offs' 0.324 (orbit>turn), so no M separates them.
3. **A blend, not a cut.** At t = 0.5, at least 20% of sampled pixels differ from both chapter A's and chapter B's own frames at the same clock.
4. **The pairs are covered.** Validation refuses an adjacent pair with no hand-off, naming it. The site's timeline passes.
5. **Letters melt.** Mid hand-off, the words region differs from both chapters' words alone. At every hold, criterion 9 (the glyphs drawn) still passes.
6. **What still holds:** reduced motion, no script, the hash, the rail and the fuzzer. Criteria 7 and 8 also still hold: arrival and lattice stay black and white through their own hand-off, and turn splits colour on the beat.

## Edge cases

- **Moving backwards:** t runs from 1 to 0. Criterion 1 holds both ways.
- **A jump of several chapters:** plays each hand-off in turn.
- **The last chapter:** has no hand-off.
- **Reordering chapters:** refused by validation until a hand-off is written for the new pair.
- **Context lost and restored:** every program and word texture is rebuilt.
- **Reduced motion:** no hand-off frames.
- **No script, or no WebGL2:** unchanged.
- **A shader:** the `fwidth` floor test covers the new files.
- **Saved:** nothing is saved.

## Performance risk

- **Hand-off frames** evaluate two scene fields plus a bridge in one pass, where today they draw two passes and a masked compose. **Holds** evaluate one field.
- **Compile:** 9 programs against 4 today.
- **How it's measured:** frame cost at holds and mid hand-off, and the time to compile at boot, both against the parent commit, headless. These are relative figures. Bundle size too.

## Test plan

- **Unit:** validation refuses a missing pair; the registry's keys match the hand-off files.
- **End to end:** criteria 1–5 in `stage.spec.ts`, through the test API: seek to t, measure, set glyphs.
- **The fuzzer:** unchanged, but its new pairs are exercised by travel. A page error from a missing program fails it.
- **Look:** each hand-off at t = 0.1, 0.3, 0.5, 0.7 and 0.9, on desk and phone, as a contact sheet. Read every picture.
- **Mutation:** put back a hard cut at t = 0.5 (criteria 2 and 3), offset a hand-off's t = 0 (criterion 1), and delete a registry entry (criterion 4).

## Parts

- [x] 0. Copy the plan to `plans/seamless-handoffs.md`. Check: `sh guardrails/next` reads it.
- [x] 1. Measure today's per-frame jumps (mask transitions and holds) and set P with its figures. Check: the figures recorded in `stage.spec.ts`.
- [x] 2. The field library and the scenes rewritten as field functions, holds unchanged in look. Check: hold pictures match today's by eye; criteria 7–9 pass.
- [x] 3. The hand-off rig: one program per pair, one scene target, compose without the mask, the timeline registry and validation. Check: unit tests (criterion 4), and the old suite green.
- [x] 4. First sketches of the four hand-offs and the word melt, as a contact sheet. Check: the pictures written.
- [x] 5. You approve the contact sheet, or say what to change. Approved 2026-12-10, with the grid→orbit diagonal sweep softened (a curved, feathered front, so it no longer reads as a wipe).
  (Part 6 replaced 2026-12-10 by parts 6a–6f below, on the user's word: the hand-offs read as a warp, not a transformation.) The hand-offs polished, with criteria 1–3 and 5 as tests. Check: e2e green.
- [x] 7. AGENTS.md: model feature "a new hand-off", the field library, the registry. Check: headings complete.
  (The pass moved to part 8 at the end.) The pass: the full check, the fuzzer, mutations, performance against the parent, the look read.

## Verification

Run `npm run check`, the mutations above, and the performance and boot-compile comparison against `ee31175`. I'll read every contact-sheet picture. Nothing is committed until you ask.

Not reachable here: a real GPU, Safari and Firefox.

## Revision, 2026-12-10: transformations, not blends

Agreed 2026-12-10. The full text is below; it replaces part 6 and moves the pass to the end.

### Context

**What you saw.** In the dev server, a hand-off reads as "two wholly separate scenes with a warp between them where one speeds up into the next". You want what Intrinsic Gravity does: a slow, logical progression in which one scene's geometry changes into the next's.

**Why it warps.** There are three causes, all measured or read in the code:

1. **Scene motion is fast-forwarded.** The scenes' time is the ambient clock *plus the playhead position* (`renderer.ts:215`, `uTime = clock + position`). A 2.4 s move covers about 16 beats of position, so every scene's own motion runs at about 3.5×. Measured through a real move, the plain scenes alone flip up to 0.51 of sampled points per frame; at rest the figure is 0.01–0.1.
2. **The move is mostly not the hand-off.** A hold sits mid-chapter. A move from one hold to the next plays the rest of chapter A, then the 4-beat hand-off, then most of chapter B, all inside 2.4 s. The hand-off is a fraction of the move, and B arrives already racing.
3. **The hand-offs mix two moving pictures.** Each blends field A into field B with a bridge in between. Two independent motions overlap, so shapes appear and vanish rather than turning into one another.

**What the demo does.** Frames were taken from the video at 0.5–1 s steps, at 9–21 s, 24–48 s, 60–72 s and 96–120 s. There is no crossfade anywhere. One figure persists, and **one parameter of it changes at a time**, over one to three seconds, often turning on a beat:

- **The cut of the figure changes.** A chequerboard turns 45° (11.5 s), its cells halve (15 s), then it shears into a weave (17–20 s).
- **The measure of distance changes.** Concentric triangles become concentric squares (64 s), then circles (67 s). They are the same bands: only the number of sides changes.
- **A halftone screen encodes a new picture.** A dot screen stays put while the dots' sizes come to draw a disc (27–29 s), then a torus (31–35 s). A front sweeps the lattice into a new tiling (36 s).
- **The camera zooms into one element** until it is the frame (rings dolly in, 103–105 s).

### What changes

### 1. Time: the move is the hand-off, and nothing is fast-forwarded

- **Scenes run on the ambient clock only.** `uTime = clock`. Position only says which chapter, and how far through its hand-off.
- **Position is counted in chapters.** A hold is an integer, and `k + t` is t through the hand-off out of chapter k. So a move from one hold to the next is exactly one hand-off, from t = 0 to 1.
- **Content:** `beats` and `transitionBeats` give way to one `handoffBeats` per chapter (default 8 beats, about 4.3 s at 112 bpm). The beat pulse stays on the clock.
- **The director:**
  - travels one chapter in `handoffBeats`, with a gentler ease (sine in-out), since the staging inside the hand-off sets its own pace;
  - plays a jump of several chapters as each hand-off in turn, quicker, at about 1.6 s each;
  - keeps the lockout, one gesture one chapter, and the 200 ms momentum guard.
- **A side's `local`** is fixed at the chapter's own value, no longer drawn from position.
- **Kept as they are:** `holds()`, `holdPosition`, `chapterStart`, `sceneFrame`, `handoffFrame`, the hash and the rail, with new values where position changes.
- **Files:**
  - `src/timeline/timeline.ts` (`sample`, `holds`, `handoffFrame`, `sceneFrame`, validation);
  - `src/timeline/director.ts`;
  - `src/content/timeline.ts`;
  - `src/gl/renderer.ts` (`uTime`);
  - `src/main.ts` and `src/test-api.ts` (pass-throughs);
  - unit tests rebuilt in `tests/unit/timeline.test.ts` and `director.test.ts`.

### 2. Each hand-off is a chain of single-parameter steps on one figure

Each file in `src/scenes/handoffs/` keeps its contract: `handoff(p, Side a, Side b, t)`, exactly A at t = 0 and B at t = 1. Its inside changes:

- **One figure throughout.** No `mix()` of field A and field B, and no `bridgeWeight`.
- **The steps run one after another.** Each step is its own ramp over a slice of t, so the eye follows one change at a time, as in the demo.
- **A's motion and B's motion converge.** Uniforms that move with the clock (the mass, the swell, rotation) ease from A's values to B's within the steps, so two motions are never overlaid.

The four chains, a first design, shown to you in motion before polishing:

1. **arrival → lattice (rings → chequerboard):**
   - **0–0.25:** the mass settles to the centre and the pull eases off.
   - **0.25–0.55:** the rings' distance measure runs from round to square (sides ∞ → 4, as at 64–67 s). The same bands are now concentric squares.
   - **0.55–0.85:** a crossing family of bands grows from hairlines to half width. Concentric squares xor `stripes(min(|x|, |y|))` is exactly a chequerboard, so the bands divide into cells.
   - **0.85–1:** the board's swell and slow turn ease in.
2. **lattice → orbit (chequerboard → discs), the halftone device:**
   - **0–0.35:** each cell rounds from square to dot, a rounded box from radius 0 to round.
   - **0.35–1:** the dot screen holds still while each dot's size comes to follow the orbit picture. Dots inside a disc swell and merge into it; dots outside shrink away (as at 27–29 s).
3. **orbit → turn (discs → tunnel), the zoom-through:**
   - **0–0.4:** the orbits' radii shrink. The discs fall into the centre disc and merge with it.
   - **0.4–1:** the tunnel lies inside the centre disc, already turning. The camera dollies in until the disc's edge leaves the frame (as at 103–105 s). The aberration swells here.
4. **turn → rest (tunnel → rings):**
   - **0–0.45:** the tunnel's angular cuts thin to hairlines and go, leaving its depth rings.
   - **0.45–0.85:** depth (1/r) relaxes to plain distance (r), so the rings even out.
   - **0.85–1:** the mass rises in and the pull returns.

**Shared machinery** goes in `src/gl/shaders/prelude.glsl`: a polygon or square distance measure (`fNgon`), and a halftone helper (a dot screen whose radius follows a value). The scenes expose their parameters (mass, orbit radii, swell, angular count) as helpers taking explicit values, so a hand-off can drive them. `rings_phase`, `grid_q`, `orbit_field` and `tunnel_field` already do this in part. Each scene's `field_<id>` stays its own, so holds look as they do now.

**The words** keep the melt as it is now: each chapter's letters stay whole near its own end, with the blur only mid-way. They are restaged to the new t.

### 3. Shown in motion, not as stills

Stills could not show the warp, so the review is video. A new look step, `tests/e2e/look.spec.ts` "hand-off films":

1. Through the test API, it steps a real move (`go(1)`, then `step(1)`) from each hold.
2. It writes a PNG every second step (30 fps).
3. ffmpeg (`/opt/homebrew/bin/ffmpeg`, a dev tool, not a dependency) joins them into `test-results/look/film-<from>-<to>.mp4`, desk and phone.

ffmpeg runs from a small script, `scripts/films.sh`, so the e2e run itself does not need ffmpeg. It is run as part 3's check, and the films are sent to you.

### Acceptance criteria

1. **Scene time is the clock.** At the same clock, a scene's time is the same at every position (unit). Mutation: put back `clock + position`.
2. **The move is the hand-off.** From one hold, `go(1)` passes t from 0 to 1 and lands on the next hold. No frame of the move draws a scene other than A, the hand-off or B (unit and e2e).
3. **No seam.** The hand-off at t = 0 and t = 1 equals A's and B's plain pictures at the same clock: under 1% of points differ. This is today's criterion 1, kept.
4. **No speed-up, by a real move.** At every pair of frames in a move, the flip share is no more than the larger of A's and B's plain-scene jumps at the same moment, plus a margin M.
   - Today travel was confounded by fast-forwarding. With scene time on the clock, that confound is gone.
   - M is calibrated first: the polished chains' largest excess plus their wobble, against a hard cut at t = 0.5 (the mutation). If the two overlap, stop and report.
   - The 1× check, M1, is kept as written.
5. **A blend, not a cut.** At t = 0.5, at least 20% of points differ from both A and B (today's criterion 3, kept).
6. **Letters melt.** Mid-way, the glyphs differ from both chapters' by over 1% (today's criterion 5, kept).
7. **Judged by eye, and said so.** "One becomes the next" is judged on the films, by you. No figure stands for it.

### Edge cases

- **Backwards:** t runs from 1 to 0, the same film reversed.
- **A jump:** each hand-off plays in turn, quicker. The lockout holds throughout.
- **The ends:** nothing moves back from the first chapter or forward from the last.
- **Reduced motion:** cuts hold to hold, and the clock is frozen.
- **The hash and the rail:** set on arrival, the same as now.
- **Context restore:** everything is rebuilt.
- **A shader:** the `fwidth` floor test covers the new helpers.
- **The fuzzer:** unchanged in kind. Its moves are now longer, so its step budget is checked to still reach every action.

### Performance risk

- **Frame cost:** each chain draws one figure, no heavier than the present bridge. The halftone step evaluates the orbit field once per dot cell.
- **Measured** at the pass: frame cost at holds and mid hand-off, and boot compile time, against `ee31175`, headless.

### Parts

- [x] 6a. Time: clock-only scene time, position in chapters, the move is the hand-off, `handoffBeats`, the director's ease and jump. Check: criteria 1–2 seen failing first; the old suites rebuilt green. You can feel this one alone in the dev server: no more speed-up.
- [x] 6b. The prelude helpers (`fNgon`, halftone) and scene parameters exposed. Holds unchanged in look. Check: hold pictures against the current set; unit (`fwidth`).
  (Replaced 2026-12-10 by the second revision below.) 6c. The four chains, and the films (`scripts/films.sh`). Check: films written, read frame by frame by me, then sent to you.
  Built 2026-12-10: the four chains in `src/scenes/handoffs/`, `scripts/films.sh`, the "hand-off films" step in `look.spec.ts`; the films are `test-results/look/film-<project>-<from>-<to>.mp4`. Two pops that the 1x check (M1) caught in the first timing (rings>grid 0.37 at t = 0.92, tunnel>rings 0.45 at t = 0.57) were a short last step and a test that moved the move's start every frame; the first is retimed (rings>grid now 0.20) and `Director.seek` no longer moves `moveClock`.
  (Replaced 2026-12-10 by the second revision below.) 6d. **You approve the films**, or say what to change.
  (Replaced 2026-12-10 by the second revision below.) 6e. Polish. Criteria 3–6 as tests, M calibrated, each mutation seen failing. Check: e2e green.
  (Replaced 2026-12-10 by the second revision below.) 6f. AGENTS.md: the time model, position in chapters, the chain rule for a new hand-off, the films. Check: headings complete.
  (The pass moved to the end of the second revision.)

**Models.** I write the plan on Opus. Parts 6a–6c and 6e–6f go to the Sonnet `builder`. I judge the films and run the pass myself.

### Verification

- `npm run check` green.
- The mutations named under each criterion, each seen failing and then restored.
- The films read frame by frame by me, then sent to you.
- Performance and boot compile time measured against `ee31175`, headless.
- The dev server left running for you to try.

Nothing is committed until you ask.

Not reachable here: a real GPU, Safari and Firefox, a real trackpad.

## Second revision, 2026-12-10: five neighbouring scenes

Agreed 2026-12-10, on the user's word: the scenes were too different for a natural transformation.

## Context

**Where we are.** The films are better than the first cut, but still not the quality of the demo's transitions. You diagnosed it: the five scenes are too different, so the transformation between them has to be unnatural to work. The demo's neighbours are near-identical: a checker, then the same checker turned, then finer; triangles, then squares, then circles. Each change is small because the pictures are close.

**Your decisions (2026-12-10):**

- **Keep five scenes, but redesign them** so each is one small change from its neighbours. Separate scene shaders and per-pair hand-offs stay.
- **Flow matters most.** Scenes may lose their present character. The chapter ids and words stay.

**What stays from the tree as committed (8aa6620) plus this round's fixes:**

- the time model: scenes on the clock, position in chapters, a move of 8 beats that is exactly one hand-off;
- the rig: one program per scene and per pair, with the registry and validation;
- the word melt;
- the films (`scripts/films.sh`);
- the tests for criteria 1 and 2 (scene time, the move is the hand-off) and the 1× pop check, M1.

### The design: one vocabulary, five poses

All five scenes are drawn from **one figure in the prelude**, `figure(p, Pose)`. A `Pose` is a handful of numbers, and each scene is the figure at its own pose. Shared through every chapter, so motion never restarts at a hand-off:

- the slow turn;
- the beat pulse;
- the mass and its pull (the words' bend).

**The pose:**

| Parameter | What it does |
|---|---|
| `sides` | the measure of distance: 4 is square, ∞ is round (as the demo's triangles, then squares, then circles) |
| `cross` | duty of a crossing band family: 0 is plain concentric bands; 0.5 cuts them into a board |
| `round` | cells from square (0) to dots (1) |
| `tone` | dot size follows a picture, the bodies (0 is off, 1 is full halftone) |
| `polar` | coordinate map from flat (0) to log-polar (1): a tunnel |
| `scale`, `aspect` | band width, and the angular against radial period in polar |

**The five chapters as poses, each one or two parameters from the last:**

| Chapter (id kept) | Picture | Pose | Hand-off into the next, in order |
|---|---|---|---|
| arrival | round concentric bands, bent by the mass | sides ∞, cross 0 | sides ∞ → 4 (the rings square off), then cross 0 → 0.5 (crossing bands cut them into cells) |
| lattice | a centred board of concentric squares cut into cells, swelling under the mass | sides 4, cross 0.5 | round 0 → 1 (cells become dots), then tone 0 → 1 (the dots come to draw the bodies) |
| orbit | a dot screen whose dots swell where the bodies are; the bodies orbit and overlap | round 1, tone 1 | polar 0 → 1 (the screen wraps into a tunnel of dots, the bodies drawn inward along it); the aberration swells |
| turn | a tunnel of dots falling inward; the first colour | round 1, polar 1 | the dots fuse along the angle into rings (angular gaps close), then depth (log r) relaxes to r |
| rest | round concentric bands, as arrival, with the mass | sides ∞, cross 0, polar 0 | none (the last chapter) |

**Each step is one parameter easing over its own slice of t**, never two at once. Every hand-off is then the figure at a pose interpolated by those slices, so its ends are exact by construction: the pose is A's at t = 0 and B's at t = 1. No hand-off mixes two fields.

**The files keep their shape:**

- `src/scenes/<scene>.frag`: `field_<scene>` = `figure(p, POSE_<SCENE>)` plus that scene's own life: the mass for the rings, the bodies' orbits for orbit and turn.
- `src/scenes/handoffs/<from>-<to>.glsl`: a `stage`, and the slices that interpolate the pose.
- The scenes' ids in the registry may be renamed to match their new pictures, `rings`, `board`, `screen`, `tunnel` and `rings`. Chapter ids never change. The registry, validation and the films follow the scene ids.

**The words:** each chapter's text is an author's draft and stays as written. If a sentence no longer describes its picture, the report says which; changing it is yours.

### Shown before it is built in full

1. **First, the five holds alone**, as one sheet (desk), with nothing in between. You check that each picture is close to its neighbours and still worth stopping on. This is cheap: the figure and five poses.
2. **Then the films** of the four hand-offs, recorded from real moves. Your approval of them is the gate before polish.

### Acceptance criteria

The tests change as follows, said plainly.

- **Kept:**
  - criterion 1 (scene time is the clock);
  - criterion 2 (the move is the hand-off);
  - the seam check (a hand-off's ends equal its chapters' pictures, under 1% of points);
  - the letters melt (glyphs mid-way differ from both chapters' by over 1%);
  - M1 at 1× (0.28), re-measured on the new chains. If the new figures move it, that is said with them.
- **New: one change at a time.** A unit test over each hand-off's slices (a TS table mirrored by the shader, held equal by a test, as with the registry): at every t, at most one pose parameter is mid-change.
- **Dropped, with the reason: "a blend, not a cut"** (20% differs from both at t = 0.5). With neighbours this close, the midpoint of a natural step may differ from one side by less. The test forced the orbit→tunnel zoom to start early, against the look. A hard cut is caught at every frame by the pop checks, M1 and M, so the test adds nothing that they miss.
- **Real-move pop, M:** calibrated as agreed before: the chains' largest excess plus wobble, against a hard cut at t = 0.5. If the two overlap, stop and report.
- **Judged by you:** the holds sheet, then the films.

### Edge cases

The same as the agreed list, unchanged:

- moving backwards (the film reversed);
- a jump (each hand-off in turn, quicker);
- the ends;
- reduced motion (cuts, the clock frozen);
- the hash and the rail;
- context restore;
- the `fwidth` floor on the new figure;
- the fuzzer's step budget;
- no word under the rail, down to 320 px.

### Parts

- [x] 6c. `figure()` and `Pose` in the prelude; the five scenes as poses, each with its own life. The hold sheet is written. Check: unit tests (`fwidth` floor, pose table), the hold sheet read by me, then sent to you.
- [x] 6d. **You approve the five holds**, or say what to change. Approved 2026-12-10; turn's tunnel keeps orbit's dot density, so the wrap is the only change.
- [x] 6e. The four hand-offs as pose slices, one parameter at a time; the "one change at a time" test; the films. Check: films read by me at 10 fps, then sent to you.
- [x] 6f. **You approve the films.** Approved 2026-12-10: "Amazing. Love this. Polish it now."
- [x] 6g. Polish; M calibrated; criteria as tests, each seen failing under its mutation; criterion 3 removed from `stage.spec.ts` with the reason in the commit. Check: e2e green. M set 2026-12-10, one per hand-off (0.25, 0.27, 0.27, 0.44), midway between each polished most and its hard cut, since one M could not separate them; desk only, as phone's orbit>turn cut reads 0.195. Seen failing under the cut on desk and phone.
- [x] 6h. AGENTS.md: the figure and poses, "a new scene" (a pose one step from its neighbours) and "a new hand-off" (pose slices), the films. Check: headings complete.
- [x] 8. The pass: full check, fuzzer, mutations, performance and boot compile against `ee31175`, the look and the films read.

**Build note, 6g (2026-12-10).** Criterion 3, "a blend, not a cut", is removed from `stage.spec.ts`: with neighbours this close it holds nothing the pop checks do not. Polish done: the crossing bands' hairlines (a gap under a pixel and a half is drawn that wide and let in by as much, so it fades in as a line and no longer breaks into shimmering dashes), the bodies (shown only through cells the words' push has not stretched and that are not part-wrap giants; a smooth body outline closes the dots that fuse into it; dots held in size mid-wrap), and the unused prelude helpers (`liftBand`, `fIntersect`, `fChecker`, `bridgeWeight`, `converge`) removed. **Open: M.** The real-move excess was measured (three identical runs) at 0.055, 0.074, 0.211, 0.395 for the four hand-offs and 0.441, 0.461, 0.320, 0.488 under a hard cut at t = 0.5: they overlap (turn>rest's 0.395 is above orbit>turn's cut 0.320), so no single M separates them. The test is written and held out (`test.fixme`) until M, a per-hand-off M, or a calmer turn>rest unwrap is chosen. 6g stays open for it.

**Models.** I write the plan on Opus. 6c, 6e, 6g and 6h go to the Sonnet `builder`. I judge the sheet and films and run the pass.

### Verification

- `npm run check` green.
- Each criterion's mutation seen failing and then restored.
- The hold sheet and films read frame by frame by me, then sent to you.
- Performance and boot compile time against `ee31175`, headless.
- The dev server left running at http://localhost:5173 for you to try.

Nothing is committed until you ask.

Not reachable here: a real GPU, Safari and Firefox, a real trackpad.

**The pass, 2026-12-10, in progress.** The full check (`npm run check`, 6 workers) gave 69 passed, 6 skipped and 1 failed: the phone seam check (hand-offs criterion 1) timed out at 30 s waiting for the page's load event, in 2 of 3 runs, at the same place in the run. It passes alone (8 of 8, 3.5 s), twelve at once (12 of 12), in file order on one worker (3 of 3), and in every 4-worker run. Cause not yet found. Fixed in the pass: the fuzzer's time limit (seeds take 21 to 30 s, against the default 30 s) and the check's stated time in AGENTS.md. Performance against ee31175 (SwiftShader, desk, 5 rounds in turn): frames at holds 23 to 28 ms against 25 to 29, mid hand-off 32 to 36 against 32 to 35; the first draw of every program 1021 ms against 766 (9 programs against 5), so the first play of each hand-off may hitch. Films read at 10 fps, desk and phone: the turn>rest spokes close into rings in about a frame.

**The timeout's cause, found 2026-12-10.** The test API's `step` drew without waiting, and paused, `moved()` drew too, so a test that stepped many frames without reading any left them queued on the GPU: 1,032 steps returned in 3 ms and the next read waited 23 s. That drawing outlived the test, and the next test's page stalled mid-parse behind it; under six workers, past 30 s. "A move of one chapter is exactly one hand-off" (1,032 steps) ran just before every timeout traced. Fixed at the cause: `step` draws once, through the renderer's new `finish()` (a one-pixel read, since `gl.finish()` returns at once in Chromium), and `step(n, false)` advances without drawing, for tests that read only state; `settle` and that test use it, and the wheel test's wall-clock window no longer waits on a frame. Held by "a step leaves no drawing queued" (`stage.spec.ts`), seen failing with each half of the fault put back (3,968 ms and 1,123 ms against 24 to 36 at rest). The full check then: 72 passed, 6 skipped, 8.2 min; fuzzer seeds 22 to 24 s. Then the stage tests three times over at six workers: 153 of 153, where before the fix the seam check timed out in 2 of 6.
