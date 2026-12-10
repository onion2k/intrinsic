# The torus: halftone to a solid, onto its skin, and back to geometry

State: landed on main at 013471a, 2026-12-10.
## Context

You asked for something after the demo's halftone turning into a 3D torus and back to geometry, "maybe more than one thing". Your choices (2026-12-10):
- **Ideas:** all three:
  - the halftone shading a torus;
  - the screen wrapping onto it;
  - rings as its slices.
- **Placement:** new chapters after orbit, replacing the orbit → turn hand-off.

The film goes from ten chapters to thirteen:

arrival → lattice → orbit → **shade → skin → slice** → turn → drift → … → rest

Orbit (a flat dot screen whose dots swell over the orbiting bodies) is the halftone the torus grows out of. Turn (the screen wrapped into a tunnel) is the geometry it goes back to.

## The torus in the figure (`prelude.glsl`)

One torus, drawn inside `figure()`:
- **Position:** about the centre, its ring 0.55 frame units across and its tube 0.22 thick.
- **Pose:** it is held at a tilt and spins with the shared slow turn, so it turns with the rest of the film and never restarts at a hand-off.
- **How it is drawn:** it is ray-marched orthographically, straight into the screen, in at most 40 steps, and only where a pose asks for it, so other chapters pay nothing.
- **What it gives at each pixel:**
  - its light: a Lambert light from the upper left, between 0 and 1;
  - its surface coordinates (u round the ring, v round the tube), in cells, taken twice with the seam on opposite sides as the tunnel's angle is, so `fwidth` never sees a seam;
  - a soft coverage: 1 on the torus, falling to 0 over about two cells outside its edge, from the march's closest approach. Nothing in it is a hard edge.

Three new pose fields, 13 → 16, each mixed into a measure or into the coordinates, never as a blend of finished fields:

| Field | 0 | 1 | Where it is mixed in |
|---|---|---|---|
| `solid` | the dots follow the bodies | the dots follow the torus's light: a doughnut appears in halftone, as in print | the dots' target size |
| `skin` | the screen is flat | the screen's cells lie on the torus's surface, riding round it in perspective, and come back off it outside, through the coverage | the coordinates `q`, as `polar` is |
| `tilt` | three-quarter view | face-on, down its axis, where the bands of its tube read as concentric rings: the slices | the torus's own rotation |

Every existing pose gets `solid 0, skin 0, tilt 0`, so the ten chapters are unchanged. This is held, as before, by the hold sheet compared pixel for pixel.

## The three chapters

| Chapter (id = scene id) | Picture | Changes from the previous chapter | Move |
|---|---|---|---|
| shade | orbit's flat dot screen, the bodies gone; the dots' sizes draw a lit torus turning slowly | `solid` 0 → 1 | 8 beats |
| skin | the same dots now lying on the torus's surface, wrapped round it, still lit | `skin` 0 → 1 | 8 beats |
| slice | the torus turned face-on, its dots closed into bands round the tube: concentric rings | `tilt`, then `rounding` 1 → 0 | 8 beats |
| turn (kept) | the tunnel | `skin` → 0 while `polar` → 1 (a face-on torus and a tunnel are both rings and spokes, so this is the closest pair), then `rounding`, `solid` → 0, `fall`, `flow`, `shape` | 12 beats, likely |

- **Hand-offs:** four new ones (orbit>shade, shade>skin, skin>slice, slice>turn). `orbit-tunnel.glsl` goes, as `tunnel-rings.glsl` did.
- **Aberration:** a starting value for each new chapter, held to the chromatic-share test.
- **Words:** a one-line draft for each new section, in the house's "Draft. …" form, yours to rewrite.

## Shown before it is built in full

1. **A prototype sheet**, desk and phone: orbit, the three new holds and turn, with each hold's frame cost on SwiftShader against orbit's.
   - If a torus hold costs more than about twice orbit's, I stop and bring you options before going on.
   - Options would be fewer march steps, the analytic orthographic torus, or a lower resolution for the torus pass.
2. **You approve the holds**, or say what to change: the tilt, the light, the thickness, how dense the cells are on the skin.
3. **The four films**, from real moves. You approve them before the polish.

## Acceptance criteria

1. The film has thirteen chapters in the order above. Ids are the same in the timeline and in `index.html`; the rail, keys, hash and Home/End reach every one; `#turn` and every other id keep opening their chapter.
2. Each new hold draws a figure: not a blank, and different from both neighbours.
3. Each hand-off changes one pose parameter at a time, and the slices in `poses.ts` match the shaders (the existing unit tests).
4. Seams: each hand-off's ends equal its chapters' pictures, with under 1% of points differing.
5. No pop at film speed: under M1 = 0.28 for every hand-off.
6. No pop through a real move: under a per-hand-off M, midway between its polished most and its hard cut, with each new cut seen failing. If one can't be separated from its cut, I stop and report.
7. The letters melt in every new hand-off.
8. The colour stays within the chroma and chromatic-share thresholds at every new hold.
9. The words sit clear of the rail with thirteen ticks; the rail scrolls on short windows, as it does now.
10. The fuzzer is clean on seeds 1–5 over thirteen chapters.
11. **The torus is a flat field:** every `fwidth` it adds has a floor (the shader test).
12. **The torus is drawn only where asked:** a chapter with `solid` and `skin` at 0 is pixel-identical to before.

## Edge cases

- **The ends:** unchanged. A jump across the torus chapters plays each hand-off in turn; backwards plays each in reverse.
- **Reduced motion:** cuts, with the clock frozen.
- **Hashes:** `#shade`, `#skin` and `#slice` become public addresses. Every old id is kept.
- **Context restore:** rebuilds 24 programs (12 scenes and 12 hand-offs).
- **No WebGL:** thirteen cards.
- **The clock:** the torus turns on the ambient clock alone. Any mixing with something that grows with the clock is held to the bounded-move rule found last round, and measured at late clocks as last round.

## Performance risk, and how it's measured

- **The march:** this is the new cost. It is measured at each torus hold and mid hand-off against the parent commit, five rounds in turn, as before. Holds now cost 22 to 27 ms and mid hand-offs 30 to 35 ms on SwiftShader.
- **First draws:** 18 → 24 programs, so from about 2.2 s to about 3 s on SwiftShader.
- **The full check:** 22 → about 30 min.

## Parts

- [x] 1. The torus in the prelude (`solid`, `skin`, `tilt`; `Pose` 16 fields in prelude, `poses.ts` and every scene), and the three scenes with a temporary hand-off. Check: `npm run quick`; the ten old holds pixel-identical; the prototype sheet and frame costs, read by me.
- [x] 2. **You approve the holds** (the sheet sent to you).
- [x] 3. The four hand-offs, `orbit-tunnel.glsl` removed; chapters, sections, slices, registry, contact sheet and films. Check: unit tests, the seam test, and the films read by me at 10 fps, then sent to you.
- [x] 4. **You approve the films.**
- [x] 5. Polish to M1; M for the four, each cut seen failing; `AGENTS.md` (thirteen chapters, 16 fields, the torus, the check's time); the shader floor test over the new fields. Check: the e2e criteria, each under its mutation.
- [x] 6. The pass: full check green, fuzzer, frames and first draws against the parent commit, the look and films on desk and phone, and real moves at late clocks.

**Models:** I wrote this plan on Opus. I build part 1 myself, since the torus is a matter of taste and of the figure's internals. Parts 3 and 5 suit the Sonnet `builder`, with me judging the films and running the pass.

## Verification

- `npm run check` green from end to end.
- Each new test seen failing under its mutation, then restored.
- The sheet and the films read by me, frame by frame, before they reach you.
- Frame and first-draw times against the parent commit, headless.
- The dev server at http://localhost:5173 for you to try.

Not reachable here: a real GPU, Safari, Firefox, a real phone or trackpad. Nothing is committed until you ask.

## Notes

- **Part 1, 2026-12-10:**
  - **The old holds:** arrival, lattice and orbit are pixel-identical apart from the rail's thirteen ticks (x 1417 to 1439). Turn to rest differ, because a chapter's seed is hashed from its place in the list (`hashSeed(timeline.seed, index)`), and each moved three places. Their figure code is unchanged: with `solid` and `skin` 0 the torus is never marched, and every mix it adds is by exactly 0.
  - **Slice** is a band figure: shape 0, cross 0, tone 0, rounding 0. Face-on it is pure rings, bunching where the tube curves away. A dartboard (cross 0.5) and lit square cells were both tried and lost the torus.
  - **Shade** reads its light at each cell's centre, so the torus's edge falls between dots, never through one.
  - **Frames on SwiftShader, desk:** holds orbit 24.6 ms, shade 28.3, skin 33.4, slice 27.7, all under twice orbit's; mid hand-offs 40 to 46 ms against 30 to 35 for the rest. First draws of every program take 3.2 s.
- **Part 2:** the holds approved as drawn, 2026-12-10 ("I think it's good").
- **Part 3:** the four hand-offs, read in films and measured at film speed (M1 0.28), desk then phone: orbit>shade 0.043, 0.035; shade>skin 0.063, 0.055; skin>slice 0.063, 0.059; slice>turn 0.109, 0.129. Two orders were found by the films and fixed:
  - **skin>slice:** tone comes first, because face-on and lit every dot swells into one white ring. The square measure is kept until the cells are bands, because the screen's board is the square figure's: changing shape first read 0.285.
  - **slice>turn:** the crossing bands come back before the dots.
  - **Dot size:** dots are capped while the screen is half on the skin, as they are half way into the tunnel.
  - **Still open:** shade>skin still shows about a second of stretched stripes mid-way, though it measures low.
  The seams, the melt and the blank check pass over thirteen chapters. The rail and hash tests now look turn up by id.
- **Part 4:** the four films approved as they are, shade>skin's stretch included, 2026-12-10 ("I approve").
- **Part 5:** M for the four set midway between polished and cut (figures beside M in `stage.spec.ts`), each cut above its M. The shader floor test fails on a bare `fwidth` in the torus's band width. `AGENTS.md` describes thirteen chapters and sixteen fields, and says that inserting a chapter reseeds those after it.
- **Part 6, the pass, 2026-12-10:** `npm run check` green: 82 unit; 90 end-to-end with the fuzzer's five seeds, after two tests were moved to the new order (the transition and keys tests); no advisories; 28 min. Frames and first draws were measured on the prototype (part 1), not again after the hand-offs, and real moves at late clocks were not measured. Both are left to the clean-up that follows, which changes every picture: no word gravity, no bodies or mass, and new ideas for orbit and turn.
