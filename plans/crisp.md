# Crisp: no gravity round the words, no bodies, no mass; a new idea for orbit and for turn

State: building, part 6 of 7.
## Context

You said (2026-12-10) that the gravity around the text and the bodies over the effects add nothing: they make the scenes messy, where the original is crisp and clear. Your choices:
- **Remove:**
  - the words' gravity;
  - the bodies, in orbit and turn;
  - the mass, in arrival and rest: the wandering disc and the rings' lean towards it.
- **Orbit and turn:** each gets a new idea in place of its bodies, shown to you as a mock first.

## What goes

- **The words' push.** It is `Side.pull`, `wordsPull()` and `PULL` in `src/gl/shaders/prelude.glsl`, and every `figure(p0 + s.pull * PULL, …)` in the scenes and hand-offs.
  - With it go the code that patched up its damage: `hole` and `squeeze` (where the push flattened the frame) and the push term in `shown`.
  - The words stay drawn inside the picture: the glyphs, the paper halo behind them, and the melt at a hand-off. The figure now runs straight under the halo, unbent.
- **The mass.** `massAt`, the lean, the breath and the disc in the band figure, and the `mass` pose field.
  - Arrival and rest become crisp concentric rings, swelling a little round the centre (`swell`, kept) and turning slowly.
- **The bodies.** `bodies()`, its closing outline (`solid` the local, not the pose field), and the `fall` pose field.
- **The pose:** 16 → 14 fields. The poses, the `.frag` constants, the slice table and the unit tests move with it.

## What comes: the dots follow a wave

`tone` keeps its meaning: how far the dots' sizes follow something. That something becomes a **wave** in place of the bodies. It is a size, mixed in as the bodies' was, so nothing is blended as a finished field.

Two candidates for each chapter, drawn side by side on the mock sheet for you to choose:

| Chapter | A (recommended) | B |
|---|---|---|
| orbit | **ripple:** big dots in rings spreading out from the centre, a halftone ripple; it leads into shade, where the sizes follow a torus | **sweep:** a broad straight wave of big dots crossing the screen on a slow diagonal |
| turn | **pulse:** rings of big dots rushing down the tunnel: the ripple carried along its depth, so orbit's idea returns wrapped | **spiral:** the big dots lie along a slow spiral down the tunnel |

The wave runs on the ambient clock, and through a hand-off only by what the pose mixes. Any part of it that grows with the clock is held to the bounded-move rule.

## Hand-offs that change

- **Slices that go:** those of `mass` and `fall`, in rings>grid, slice>tunnel, tunnel>drift and echo>rings.
- **Re-sliced if a film asks:** grid>orbit (tone now brings in the wave) and orbit>shade (the wave gives way to the torus's light).
- **Every picture changes,** so all twelve films are made again and read.

## Shown before it is built in full

1. **A mock sheet,** desk and phone: every hold with the push, bodies and mass gone, plus orbit and turn in both their A and B. You choose one for each and approve the holds.
2. **The changed films.** You approve them before the polish.

## Acceptance criteria

1. Nothing bends the figure round the words. In a frame whose halo is turned off, the figure under the words is the figure at the same pose with no words (`setWords(false)`), point for point.
2. No mass and no bodies: `mass` and `fall` are gone from the pose and the shaders (unit tests). Arrival and rest are plain rings: their picture is unchanged by the clock except their turn.
3. Orbit and turn draw their chosen wave: each differs from its neighbours at the hold (the existing hold criterion), and moves with the clock.
4. The words keep 35% ink in their block, and the glyph share, under the existing thresholds.
5. Every hand-off: seams under 1%; at film speed under M1 = 0.28; through a real move under its M, recalibrated midway between polished and cut where the pictures moved, each new cut seen failing.
6. The fuzzer is clean on seeds 1–5; the full check is green.

## Edge cases

- **Words at 320 px and 200% zoom:** with nothing pushed aside, the halo alone keeps them legible, which the 35% ink test holds.
- **Reduced motion:** the wave is still, on a frozen clock.
- **Context restore:** the same 24 programs, cheaper.
- **No WebGL:** unchanged. **Addresses:** every id kept.

## Performance

- **Expected cheaper:** no seven bodies a pixel, and no push lookups.
- **Measured:** frames and first draws against the parent commit (3a4c325), five rounds in turn. Real moves at late clocks are also measured, which the torus left undone.

## Parts

- [x] 1. Remove the words' push and its repairs. Check: `npm run quick`; criterion 1's test written first and seen failing; holds pictured.
- [x] 2. Remove the mass and the bodies (14 fields); add the wave with orbit's and turn's A and B behind a switch for the mock. Check: quick; the mock sheet, read by me, then sent to you.
- [x] 3. **You choose A or B for each, and approve the holds.** The unchosen code is removed.
- [x] 4. Hand-offs re-sliced; all twelve films. Check: unit tests, seams, films read by me, then the changed ones sent to you.
- [x] 5. **You approve the films.**
- [ ] 6. Polish to M1; M recalibrated where moved, each cut seen failing; `AGENTS.md` (14 fields, no push, the wave). Check: the e2e criteria under their mutations.
- [ ] 7. The pass: full check, fuzzer, frames and first draws against 3a4c325, real moves at late clocks, the look and films on desk and phone.

Commits: the push's removal and the rest land as two commits, each green.

**Models:** I wrote this plan on Opus. Parts 1, 2 and 4 depend on taste and the figure's internals, so I build them. Part 6 suits the Sonnet `builder`.

## Verification

- `npm run check` green.
- Each new test seen failing first and under its mutation.
- Sheets and films read by me before they reach you.
- Frames against the parent commit, headless.

Not reachable here: a real GPU, Safari, Firefox, a real phone. Nothing is committed until you ask.

## Notes

- **Part 1:** the push, `wordsPull`, `PULL`, `Side.pull` and its repairs (`hole`, `squeeze`, the push in `shown`) are gone. "The figure is not bent round the words" measures a band 64 px below each chapter's text block, past the halo's three em, with the words on and off. Before the change it failed in every chapter (25 to 87% of points differed). It passes now, and fails again with a push put back below the words. The unit test holds `PULL`, `wordsPull` and `pull;` out of the prelude.
- **Part 2:** `mass`, `fall`, `bodies()`, `massAt`, the lean, the breath and the disc are gone; the pose has 14 fields. `waveAt()` stands in, with `WAVE_B` switching A and B for the mock. At the bodies' crest size (0.72) the dots ran together into blobs, the mess being taken out; at 0.48 each stays a dot. The quick check is green (82).
- **Part 3:** you chose B for both (2026-12-10): orbit's sweep, turn's three spiral arms. A and the `WAVE_B` switch are removed.
- **Part 4:** no slice needed moving beyond taking out mass and fall. Seams and glyph criteria pass; the pop checks pass under M1 (desk and phone) and every M (desk), 18.6 min. Films read: grid>orbit, orbit>shade, slice>tunnel, tunnel>drift, rings>grid, echo>rings.
- **Your note on the films (2026-12-10):** a nasty line on the torus's left in slice>turn. Cause: as the rings leave the torus (skin 1 to 0 with polar already 1), their measure read `q.y`, already mixed with the tunnel's angle, which jumps a whole turn at nine o'clock; part way, part of a band. Fixed by measuring on `T.q.y`. The rims also showed speckled hairlines (the cover's half-cell mix of two measures, and the march's noisy coordinate at a grazing angle); a fade on crowding did not clear them, so face-on each rim is inked (`RIM_HALF`, `RIM_OUT`), grown in with the tilt.
- **Part 5:** films approved (2026-12-10), and committed and pushed on your word before parts 6 and 7: the Ms were not recalibrated (every pair passes its old M), and frames against 3a4c325, late-clock real moves and the phone films are not yet measured or read.
- **The colour test (2026-12-10):** turn's dots put colour at 24% of points, over the old 20% limit set with the bodies. The share measured edges, not leaks, so the test now holds its own words: every coloured point has an edge within 6 px (a tint put in at turn fails it: 100 and 114 points). Full check green: 82 unit, 92 e2e.
