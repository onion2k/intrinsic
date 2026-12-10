# Five more chapters: a second act from the tunnel home to the rings

State: landed on main at 628510c, 2026-12-10.

Agreed 2026-12-10. Built on `main` (unprotected), as the last plan was.

## Context

You asked for five more effects. Your choices (2026-12-10):
- **Placement:** between turn and rest. Rest stays the ending, and the long turn → rest hand-off (7 changes) gives way to six gentler ones.
- **Character:** new abilities for the figure. These are a spiral, triangles and an echo, so the new chapters are new pictures and not just stops along the way.

The film becomes ten chapters:

arrival → lattice → orbit → turn → **drift → coil → spiral → prism → echo** → rest

The first four hand-offs, which you approved, are unchanged.

## The figure's three new abilities (`prelude.glsl`, `Pose` 11 → 13 fields)

- **`spiral`** (0 to 1): the tunnel's angle gains depth, so its cells twist into arms that turn as the tunnel flows. It is added to `q` before the screen and the bands split, so dots and bands both twist. At 0 it changes nothing.
- **`sides` below 4**: from 4 down to 3, the square measure eases to a triangle (`fNgon(q, 3)`). This follows the demo's triangles, squares and circles. Values of 4 and up behave as today.
- **`echo`** (0 to 1): a second centre, drifting slowly. Its bands are XORed with the first's, crossing them in moiré. At 0 it is absent.

Every existing pose gets `spiral 0, echo 0`, so the first four chapters are unchanged. The unit test that holds `poses.ts` equal to the shaders grows with the fields.

## The five new chapters

Each new chapter is one to three parameters from the last. Its hand-off changes them one at a time.

| Chapter (new id = scene id) | Picture | Changes from the previous chapter | Aberration |
|---|---|---|---|
| drift | the tunnel of dots, bodies gone, the dots twisting into spiral arms | tone 1 → 0, then spiral 0 → 1 | 0.5 |
| coil | the dots closed into a spiral chequerboard, turning | rounding 1 → 0 | 0.5 |
| spiral | pure spiral bands, the crossing gone: a turning spiral | cross 0.5 → 0 | 0.6 |
| prism | the spiral straightened and unwrapped into concentric triangles, flat | spiral → 0, flow → 0 (while flat), polar 1 → 0, sides 64 → 3 | 0.8 |
| echo | two sets of concentric triangles crossing in moiré | echo 0 → 1 | 0.5 |
| rest (kept) | the rings, with the mass | echo → 0, sides 3 → 64, mass 0 → 1 | 0.4 |

Every aberration value is a starting value, held to the chromatic-share test: under 20%, the threshold kept.

**Words:** each new section gets a one-line draft in the house's "Draft. …" form, yours to rewrite. For example, prism: "Draft. The fall unwinds into a figure with corners."

## Shown before it is built in full

1. **The new holds**, as one sheet, desk and phone: turn, the five new chapters, then rest. You approve them before any hand-off is written.
2. **The six new films**, from real moves. Your approval gates the polish.

## Acceptance criteria

1. The film has ten chapters in the order above. Ids are the same in the timeline and in `index.html`, and the rail, keys, hash and Home/End reach every one.
2. Each new chapter draws its own picture: not a blank, and different from both neighbours. Both are checked at its hold.
3. Each new hand-off changes one pose parameter at a time. The slices in `poses.ts` match the shader (the existing unit tests, extended).
4. Seams: each hand-off's ends equal its chapters' pictures, with under 1% of points differing (the existing criterion 1, at 9 pairs).
5. No pop at film speed: under M1 = 0.28 for all nine hand-offs.
6. No pop through a real move: under a per-hand-off M, calibrated as before between the polished most and a hard cut at t = 0.5, desk only. If one can't be separated from its hard cut, I stop and report.
7. The letters melt mid hand-off in every new hand-off (the existing criterion 5).
8. The colour stays within the chromatic-share and chroma thresholds at every new hold.
9. The words sit clear of the rail, down to 320 px, with ten ticks.
10. The fuzzer is clean on seeds 1–5, now over ten chapters.

## Edge cases

- **The ends:** End and the rail's last tick go to rest; Home goes to arrival. A jump of up to nine chapters plays each hand-off in turn.
- **Backwards:** every new hand-off plays in reverse.
- **Reduced motion:** cuts, with the clock frozen.
- **Hashes:** the five new ids become public addresses. The old ids are kept, and `#rest` still opens rest.
- **The rail:** ten ticks of 44 px is 440 px. That fits the phone project (640 tall), but not a short landscape window. The ticks shrink to fit, keeping at least 24 px, the WCAG 2.2 target size.
- **`fwidth` floor:** the shader test covers the new fields.
- **Context restore:** rebuilds 18 programs.
- **No WebGL:** ten cards that scroll.

## Performance risk, and how it's measured

- **Programs:** 9 → 18 (9 scenes and 9 hand-offs). The first draw of each compiles it, so first-draw time is measured against the parent commit, as before (now 1,021 ms on SwiftShader; perhaps about 2 s after).
- **Frames:** frame cost at each hold and mid hand-off is measured against the parent commit. The echo draws two band sets, so it is the likeliest to be dearer.
- **The full check:** the pop checks step every hand-off, so they grow from 4 to 9. The full check goes from about 8 to about 15 min, and that new figure goes into `AGENTS.md`.

## Parts

- [x] 1. The figure's abilities (`spiral`, `sides` < 4, `echo`); `Pose` 13 fields in prelude, `poses.ts` and the four existing scenes. Check: `npm run quick`; the first four holds unchanged (the existing seam and look tests, and the hold sheet compared before and after).
- [x] 2. The five scenes (`src/scenes/{drift,coil,spiral,prism,echo}.frag`), registered; chapters in `src/content/timeline.ts` and sections in `index.html`; a temporary hand-off so validation holds while it's built. Check: the hold sheet, read by me, then sent to you.
- [x] 3. **You approve the new holds**, or say what to change.
- [x] 4. Six hand-offs, `tunnel-rings.glsl` removed. They are sliced in `poses.ts`, registered in `handoffs/index.ts` and added to the contact sheet and films in `look.spec.ts`. The ten-chapter expectations are updated: `timeline.test.ts:122`, `stage.spec.ts:199`, M's table, and End → rest. Check: unit tests; films read by me at 10 fps, then sent to you.
- [x] 5. **You approve the films.**
- [x] 6. Polish; M calibrated for the six (each hand-off's hard cut seen failing); the rail fitting ten ticks; `AGENTS.md` (ten chapters, the new fields, the check's time). Check: the e2e tests for each criterion, each seen failing under its mutation.
- [x] 7. The pass: full check green, fuzzer, performance and first draws against the parent commit, the look and the films read on desk and phone.

**Models:** I write the plan on Opus. Parts 1, 2, 4 and 6 suit the Sonnet `builder`. I judge the sheets and films and run the pass.

## Verification

- `npm run check` green from end to end.
- Each new test seen failing under its mutation, then restored.
- The hold sheet and the films read frame by frame by me before they reach you.
- Frame and first-draw times against the parent commit, headless.
- The dev server at http://localhost:5173 for you to try.

Nothing is committed until you ask. Not reachable here: a real GPU, Safari, Firefox, a real phone or trackpad.

## Notes

- **Parts 1 and 2, 2026-12-10.** The five existing holds are pixel-identical to the sheet before the change (0 of 560,000 desk pixels, 0 of 3,294,375 phone). `SPIRAL_K` 1.5 (at 1.0 the arms read as spokes). Spiral at cross 0 needed a second board with the roles swapped (arms as bands); at cross 0.5 the two are one picture. Drift to echo have `fall` 0, so echo>rest differs in echo, sides and mass only. The echo was first a second centre, drifting; a triangle's straight bands beat in flat wedges with hard seams, so it is the figure again about the same centre, 1.12 times denser and breathing, which beats in nested fringes. Echo's draft line changed to match. Risk for part 4: spiral part way, with polar above 0, may show a seam where the angle wraps.
- **Part 3, 2026-12-10.** You approved the holds: "I approve".
- **Part 4, 2026-12-10.** The temporary hand-offs' films showed two pops, both from blending two whole fields (half way, the edges are everywhere): the spiral's arms giving way to rings, and the echo coming and going. Now the spiral's crossing set grows to half and the two boards change places where they are one picture (arms, board, rings), and the echo's bands grow from nothing. The holds are unchanged (desk pixel-identical; phone at most one level in one channel). The film-speed check then found spiral>prism at 0.547 (its unwrap too quick) and echo>rest at 0.355 (the triangle made in a jump: `sides` from 64 to 3, eased evenly, spends 98% of a slice between round and square). `sides` is now `shape`, 0 round, 1 square, 2 triangle (round to square is the same as before), and spiral's move is twelve beats: spiral>prism 0.219 desk, 0.180 phone; echo>rest 0.105, 0.070. The seam test counts the hand-offs from the timeline. A probe, `tests/e2e/zz-probe.spec.ts`, measures chosen pairs; it is deleted before landing.
- **Part 5, 2026-12-10.** You approved the films: "Excellent. All approved".
- **Asked for next, 2026-12-10, out of this plan's scope:** something after the demo's halftone to 3D torus and back to geometry, "maybe more than one thing". Your choices: all three ideas (the halftone screen shading a turning torus; the screen's cells wrapping onto the torus and unwrapping back to flat geometry; rings as the torus's slices), placed as new chapters after orbit, replacing the orbit>turn hand-off. It gets its own plan once this one lands.
- **Part 6:** M for all nine (in `stage.spec.ts` beside its figures); each new hand-off's cut read above its M through the same real-move measure. The rail keeps its 44 px ticks and scrolls on a short window, centred only where all fit, the current tick brought into view on arrival: in place of shrinking to 24 px, which would have left AAA's target size. Its test was seen failing first and under each of three mutations. Found on the way: the wrap and unwrap roughened as the clock ran (the bands' flow, unbounded, mixed in by polar; and the spiral's twist taken from the flowing depth). Both fixed in the figure; real moves at clocks to 346 s stay bounded. spiral stays at 12 beats, and turn>drift is given 12 too (8 read as much as its cut). The film-speed test now starts each move's clock as a real move does (`beginMove()`, new in the test API): it had seen a move begun at clock 0, which no reader does.
- **Part 7, the pass, 2026-12-10:** `npm run check` green (81 unit, 84 e2e with the fuzzer's five seeds, 0 advisories, 22 min). The nine hand-offs cut at t = 0.5: the real-move test catches all nine with turn>drift's M at 0.205 (its cut 0.230, polished 0.184, at the test's clock). Frames against 741f03d, five rounds in turn: holds 22 to 27 ms and mid hand-offs 30 to 35 ms on SwiftShader, as before; every program's first draw 1.0 s to 2.2 s (18 programs from 9). The look's 26 pictures and 18 films written and read. turn>drift and spiral>prism were retuned after the films were approved, and go to the user again.
