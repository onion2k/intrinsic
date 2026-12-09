# Scrolljacked chapters, words in the shader, colour only as RGB split

State: landed on main at bbcdeb9, 2026-12-09.

## Context

You asked for three changes to the Intrinsic site, to bring it closer to Still's demo:

1. It stays black and white, and strays into colour only as chromatic aberration.
2. Scrolling is captured (scrolljacking).
3. The words are part of the shader picture, not HTML cards over a canvas.

Your choices:

- **Scroll model:** one gesture moves one chapter.
- **Words:** the words are the mass that the pattern bends around.
- **Colour:** a true RGB split, with no accent colours.

## What changes, for the reader

- **Moving through the film.** One wheel flick, swipe or key moves to the next or previous chapter. The film then plays to the next resting point (a "hold") in about 2.4 s, eased, through the transition, and rests there. The page itself never scrolls. Trackpad momentum during a move is ignored, so a chapter can't be skipped.
- **The words.** Each chapter's heading and text are drawn inside its scene. The pattern bends away from the text block, as if the block were the mass, and fades to clear black under it. The glyphs flip whatever is beneath them. Transitions, the aberration and the grain act on the words like everything else.
- **Colour.** There is no colour mapping any more. Colour comes only from the red, green and blue channels pulling apart, radially, at edges. Each chapter has an `aberration` amount: 0 for arrival and lattice, 0.25 for orbit, 1 for turn, 0.4 for rest. A beat kick and a swell mid-transition are scaled by it, so the first two chapters are pure black and white.
- **The chapter rail.** A row of ticks on the right edge, one per chapter, each a button named for its chapter. The current one is longer and has `aria-current="step"`. It sits on a solid paper strip with a visible focus ring, so the keyboard reaches every chapter and the rail holds 3:1 contrast.
- **Addresses.** Arriving at a chapter sets `#<chapter-id>` with replaceState. Loading `/#turn` opens at turn. An unknown hash is ignored, and the film opens at arrival.
- **Screen readers.** The words stay in the DOM as visually hidden sections. A polite live region announces "Lattice, chapter 2 of 5" on arrival.
- **Without script, or without WebGL2:** unchanged. The page is a plain document with native scroll and the cards visible.
- **Reduced motion.** Each move cuts straight to the next hold. There is no tween, no beat kick and no ambient clock. The steady aberration stays, because it doesn't move.

## Acceptance criteria

1. With the stage running, the document does not scroll: `scrollY` stays 0 after wheel and keys.
2. One wheel gesture (≥ 60 px of delta) moves exactly one chapter. More wheel input while moving, and within 200 ms of the last wheel event, is ignored.
3. These keys move: ArrowDown, PageDown, Space and Shift+Space; ArrowUp and PageUp; Home and End. A vertical swipe of 40 px or more moves.
4. A move travels in 2.4 s, eased in and out, and lands exactly on the hold. Under reduced motion it lands at once, the transition mix is 0, and the clock is frozen.
5. Each rail button reaches its chapter. The rail's `aria-current` follows arrival, and the live region names the chapter.
6. The hash follows arrival, a valid hash opens at that chapter, and an invalid one opens at arrival.
7. At the arrival and lattice holds, through every beat of a chapter, no sampled pixel has a channel spread above 0.02 (`chroma`).
8. At turn, on a beat, `chroma` is above 0.2, and fewer than 20% of sampled pixels are chromatic: colour sits at edges, not across fields.
9. At each hold, the words region drawn with glyphs differs from the same frame drawn without them (changed in the pass: the mean comparison could not see glyphs where the halo removes as much ink as they add; now the share of 16×16 samples that flip, > 0.01, measured 0.023–0.121 drawn and 0 removed). Inside the text block, the halo leaves the field mostly paper (ink under 35%), apart from the glyphs.
10. Each chapter's words come from its section in `index.html`, said once there: changing the HTML changes the picture.
11. Without script, there are 5 visible cards, native scroll and no rail.

## Edge cases (from AGENTS.md)

- **The timeline:** you can't move back from the first hold or forward from the last. The last chapter has no transition.
- **A transition:** the words of both chapters are drawn, each in its own scene target, so the transition shape carries them.
- **Reduced motion:** see above.
- **No script, or no WebGL2:** a document, as now.
- **Context lost and restored:** the word textures are rebuilt in `build()`.
- **A shader:** the `fwidth` floor test still covers new code.
- **The words:** section ids against chapter ids stay held equal.
- **A new kind of address:** chapter ids become public `#` addresses, so AGENTS.md records that an id, once given out, is kept.
- **Resize, DPR, phone, 320px:** the word textures are laid out again on resize and on `document.fonts.ready`. The layout is a column at the left at a desk's width and full width on a phone. At 320px and 200% zoom the text wraps inside the canvas. These are pictured.
- **Saved:** nothing is saved.
- **Scale:** one word texture per chapter (5), freed and rebuilt on resize, so there is no growth.

## Test plan

- **Unit** (`tests/unit/`):
  - the timeline's `aberration` interpolation and `holds()`
  - the gesture gate: threshold, lockout while moving, quiet window, swipe, mapping keys to directions
  - the director: travel easing and exact arrival, the ends clamped, input ignored while moving, reduced motion instant, `goTo`
  - the hash parse, which refuses unknown ids
- **End to end** (`tests/e2e/stage.spec.ts`, paused and stepped, real input through Playwright's `mouse.wheel` and `keyboard`, swipe through synthetic TouchEvents): criteria 1–11.
- **Fuzzer** (new, `tests/e2e/fuzz.spec.ts`): seeded with `createRandom`, 300 actions a seed (wheel ±, keys, rail clicks, steps of 1–150), seeds 1–5 in the pass.
  - Invariants after each action: the position is within the film; the hold index is valid; when not moving, the position equals that hold; the hash agrees with the hold; no page errors.
  - A failure prints the seed and step.
- **Look** (`tests/e2e/look.spec.ts`): every hold plus a frame mid-transition, at desk and phone widths and at 320px. Before and after for turn, on the parent commit. I'll read every picture.
- **Mutation:** put back a bare transition kick (chroma in lattice), drop the lockout (double move), drop the halo (ink under the text block), and see each test fail.

## Performance risk

- **Frame cost:** each scene pass gains one texture fetch, plus three for the bend's gradient. The compose pass loses the colour mapping.
- **Main thread:** words are rasterised with Canvas2D once per resize and on font load, never per frame.
- **How it's measured:** the main-thread time of `draw()` over 300 frames, headless, against the parent commit. On SwiftShader that is a relative figure only, since there is no GPU gate. Bundle size against 6.4 KB gzipped. No budget exists yet, so the report gives the figures and proposes one.

## Files

- `src/timeline/timeline.ts`: `colour` becomes `aberration`, and `holds()` reuses `restPoint()`.
- `src/timeline/director.ts`: rewritten around holds. `go(dir)`, `goTo(index)`, `travelling`, `hold`, `seek` kept for tests, `STEP` kept.
- `src/timeline/gesture.ts` (new, pure, clock handed in): the wheel and touch gate, `keyIntent(key, shift)`.
- `src/timeline/address.ts` (new, pure): parses a hash against the chapter ids.
- `src/gl/words.ts` (new): reads the sections' text and computed styles. It draws the glyphs into red and a blurred, padded block halo into green, one RGBA texture per chapter at canvas size, and gives each block's rect.
- `src/gl/shaders/prelude.glsl`: adds `uWords`, `words()`, `field()` and `wordsPull()` (a gradient of the halo). `emit()` clears ink under the halo and flips the glyphs, so every scene shows legible words even if it doesn't bend.
- `src/scenes/*.frag`: each bends its coordinates by `wordsPull()`.
- `src/gl/renderer.ts`: binds the right chapter's word texture per scene pass. In compose, the palette and colour go and the radial RGB split comes in. `measure()` adds `chroma` and `chromaticShare`, and there is `measureRect()`.
- `src/palette.ts` and `src/styles/tokens.css`: only paper and ink remain.
- `src/content/timeline.ts`: `aberration` per chapter.
- `src/main.ts`: wires the gesture gate, keys, the rail, the live region, the hash and arrival. Native scroll is off while the stage runs.
- `src/styles/site.css`: hidden sections and the rail. `overflow: hidden` and `overscroll-behavior: none` apply only under `.has-stage`.
- `index.html`: the rail container and live region. The draft footer goes.
- `src/test-api.ts`: `go`, `goTo`, `setWords`, and state gains `hold`, `travelling` and `aberration`; `measure` gains chroma; `wordsRect(id)`.
- Tests as above. AGENTS.md updated: layout, model features, test API, edge cases, the fuzzer under Gates and Done.

## Parts

- [x] 0. Copy this plan to `plans/scrolljack-words-aberration.md`. Check: `sh guardrails/next` reads it.
- [x] 1. Timeline `aberration` and `holds()`. Check: unit tests, seen failing first.
- [x] 2. Gesture gate and key mapping. Check: unit tests.
- [x] 3. Director travel between holds. Check: unit tests.
- [x] 4. Address parse. Check: unit tests.
- [x] 5. Compose: RGB split only, accents gone. Check: e2e criteria 7–8.
- [x] 6. Words textures and prelude integration, scenes bending. Check: e2e criteria 9–10, pictures.
- [x] 7. Page wiring: scrolljack, rail, live region, hash, CSS. Check: e2e criteria 1–6 and 11.
- [x] 8. Test API additions and the fuzzer. Check: seeds 1–5 clean, and a lockout mutation caught.
- [x] 9. AGENTS.md updated. Check: headings still complete.
- [x] 10. The pass: full check, fuzzer, mutations, performance against the parent, the look read.

## Verification

Run `npm run check` (quick, audit, e2e including the fuzzer), the mutation hand checks above, and the performance comparison against commit 81a4961. I'll read the pictures in `test-results/look/`. Nothing is committed until you ask.

Not reachable here: Safari, Firefox, real GPUs and real trackpad momentum. Playwright's wheel events have no momentum, so the lockout is tested with synthetic bursts.
