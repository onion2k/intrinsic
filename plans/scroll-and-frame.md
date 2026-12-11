# Free scrolling by default, two chapters fewer, the window as the only words, and an angled header and footer

State: landed 2026-12-11 on main.

## Context

The film landed as 06870cc (26 chapters, tiles and colour, the window). You asked (2026-12-11) for four changes:

1. **Free scrolling by default,** about 50% slower. You chose half speed.
2. **Drop dazzle and crossing.** You find them weak.
3. **Remove the text blocks.** The window, where the picture is seen only through the heading's letters, makes them redundant. Where a scene is black inside the letters, the letters vanish, so they need a border. You chose that nothing stays on screen once the window closes.
4. **A sticky, angled header and footer.** They carry the site's title and the credits. You chose this wording: "After Intrinsic Gravity by Still (pixtur, djh0ffman)" and "Made by Chris Neale". The words can change later.

## The approach

### 1. Scrolling

- **`src/main.ts`:** free scrolling is the default. `?scroll=chapters` asks for a chapter at a time, and `?scroll=free` is still accepted. The toggle stays, its pressed state showing free.
- **`src/timeline/gesture.ts`:** `SCRUB_WHEEL_PX` goes from 400 to 800, and a swipe scrubs a chapter for two screens' height. Each figure keeps its reason and date beside it.
- **Unchanged:** reduced motion still moves by chapters, and keys and rail clicks still move a whole chapter.
- **Tests:** the e2e tests that use the wheel or swipes to move by chapters open with `?scroll=chapters`, or click the toggle as a reader does. A new test checks that the page opens free and that a wheel of 800 px is a chapter. The fuzzer starts in the new default.

### 2. Dazzle and crossing

**The film** goes from 26 chapters to 24:

```
arrival, lattice, shift, weave, floor, whirl, conveyor, orbit, …
```

**Removed:**
- the two scenes: `src/scenes/dazzle.frag`, `crossing.frag`;
- their registrations and poses;
- their hand-offs: `whirl-dazzle`, `dazzle-crossing`, `crossing-conveyor`;
- their sections in `index.html` and their chapters in `src/content/timeline.ts`.

**A new hand-off, `whirl-conveyor.glsl`.** The two poses differ in four fields, sliced one at a time: twirl 0–0.45, tone 0.45–0.65, travel 0.65–0.8, morph 0.8–1. The inks stay: both colour three inks by cell. It goes in `slices`, the contact sheet, and the M table (calibrated, polished against a cut).

**The ids are kept as addresses.** "An id once given out is kept", and both ids have been pushed. `src/content/timeline.ts` gains `retired: { dazzle: "conveyor", crossing: "conveyor" }`. `parseAddress()` in `address.ts` looks a hash up there after the live ids, so `#dazzle` opens conveyor. A unit test holds this, and another refuses a retired id that names no chapter.

**Seeds:** every chapter after whirl moves up two places in the list, so each gets a new seed and a new angle. Their M figures are calibrated again.

### 3. The window as the only words, with a border

**The block of words goes from the canvas:**
- **`src/gl/words.ts`:**
  - the glyphs (red) and the halo (green) are no longer drawn;
  - green becomes the heading's border: `strokeText` of the window's letters, `BORDER_PX` wide (about 3 CSS px, scaled by the pixel ratio and the type size);
  - blue stays the letters' fill.

  `placeBlock()`, `driftBetween()`, `data-place`, the block layout and the mips for the melt all go.
- **`hold.glsl`:** inside the letters, the picture shows as now; outside them, paper. The border is drawn in the words' colour (`uWordsDark` on a dark paper, `uWordsLight` on a light one) with strength `uWindow`, so the letters read on a black field. The alpha channel carries the border, and compose's existing words-colour path draws it.
- **`handoff.glsl`:** the words go entirely, the melt and the drift with them. `stage()` is removed from every hand-off file and from the copy guide.
- **`index.html`:** the sections and cards stay, the words for screen readers, for no script and for the rail's names. With the stage running they are visually hidden (an `.sr-only` pattern), as they are now behind the canvas. `data-place` attributes go.

**Tests that go, because their subject goes:**
- hand-offs criterion 5 (glyphs mid hand-off);
- "the words are drawn, the block mostly paper";
- "not bent round the words";
- "each in its own place";
- "clear of the rail";
- the words' unit tests for places and drift.

**Tests that come:**
- At arrival, on a scene black inside the letters (shade), the border's pixels are the words' colour. With the border taken away (the mutation) the test fails.
- After 2 s the picture has no words at all: equal to the plain scene drawn with the words off.
- Changing a heading still changes the window, a test kept.

### 4. Header and footer

- **`index.html`:**
  - a `<header class="masthead">` with the site's title, "Intrinsic";
  - a `<footer class="credits">` with the two lines.

  The arrival chapter's heading becomes `h2`, so the page has one `h1`, in the header.
- **`src/styles/site.css`:**
  - both are `position: fixed`, full width, rotated a few degrees (the angle a token in `tokens.css`), on a solid band in `--ink` with text in `--paper` (or the reverse), 7:1 by the tokens;
  - they sit above the canvas and below the rail and the toggle, never covering either. The rail and the toggle keep their 44 px targets, and the header and footer stop short of the rail.
  - Without script they stand as plain blocks at the top and foot of the scrolling document.
- **The window** stays inside the stage clear of both bands: `windowSize()` gains the bands' heights.

**The look is shown before it is built:** the house rule, a matter of taste. Part 1 makes a sheet of three treatments of the bands, and two of the border, on desk and phone, over a black scene and a bright one (shade, shift). You choose, and only that is built.

## Files

**Scroll:**
- `src/main.ts`
- `src/timeline/gesture.ts`
- `src/timeline/address.ts`

**The film:**
- `src/content/timeline.ts`
- `src/scenes/index.ts`, `poses.ts`
- `src/scenes/handoffs/*` (stage removed; three removed; one new)
- `src/scenes/dazzle.frag` and `crossing.frag`, removed

**The picture and words:**
- `src/gl/words.ts`, `renderer.ts`
- `shaders/hold.glsl`, `handoff.glsl`, `compose.frag`

**The page:**
- `index.html`
- `src/styles/site.css`, `tokens.css`

**Tests:**
- `tests/unit/*`: address, gesture, timeline, poses, handoffs, words
- `tests/e2e/stage.spec.ts`, `fuzz.spec.ts`, `look.spec.ts`

**Docs:**
- `AGENTS.md`: the film's narrative, the words, the edge cases (the window is the only words; retired ids), the commands' timing.

## Out of scope

- The words' text beyond the credits (still drafts).
- The window's timing (1.2 s whole, gone by 2 s).
- Any new scene.

## Parts

- [x] 1. **The look, shown first:**
  - a sheet of the header and footer treatments, and of the letters' border, desk and phone, over shade and shift, made from a scratch page and the existing look harness;
  - your choice.

  Check: you have chosen. Chosen 2026-12-11: the letters' border white with a black edge
  outside it (about 3 px white over 9 px black), and the bold lined bands (black, a white rule
  above and below, the title heavy and larger, tilted about 4 degrees). On a phone they stack:
  the title alone at the top, the credits on two lines at the foot.
- [x] 2. **Scrolling:** free by default, at half speed. Check: the new unit and e2e tests seen failing first, then green; the gesture tests.
- [x] 3. **Retired ids and the two chapters gone,** with whirl>conveyor. Check:
  - address unit tests;
  - timeline tests (24 chapters, 23 hand-offs);
  - slice tests;
  - the seam test (criterion 1) for whirl>conveyor;
  - its film read by eye.
- [x] 4. **The words reduced to the window, with its border.** Check:
  - the border test (fails with no border);
  - the no-words-after-2-s test;
  - the shader test;
  - the stage tests that remain.
- [x] 5. **The header and footer,** as chosen. Check:
  - an e2e test that neither covers a rail button or the toggle at desk or phone;
  - the 7:1 of their colours from the tokens;
  - no script: they show and the document scrolls.
- [x] 6. **Polish:** the M table calibrated again for 23 pairs (polished against a cut at t = 0.5); M1 checked.
- [x] 7. **The pass:**
  - the full check;
  - the fuzzer;
  - frames against 06870cc;
  - the look on desk and phone, sent to you;
  - `AGENTS.md`;
  - commit and push to `main` (you asked for commit and push).

## Edge cases

- **The first chapter:** the page opens free, and arrival's window opens.
- **The last chapter:** past the end, scrubbing stops at rest.
- **Reduced motion:** chapters only; no window, so no words on the picture at all, while the sections and the header remain for reading.
- **A hash:** `#dazzle` and `#crossing` open conveyor; unknown ids open the first chapter.
- **320 px, at 200% zoom:** the bands fit without covering the rail, and the window fits between them.
- **No script, or no WebGL2:** the cards are visible and scroll natively, with the header and footer as plain blocks.
- **The context lost and restored:** the words texture, now only the heading and its border, is built again.

## Verification

- `npm run check` green.
- Every new test seen failing first, and again under its mutation.
- Pictures and films read by me before they reach you.
- Frames on SwiftShader against 06870cc.

**Not reachable:** a real GPU, Safari, Firefox, a real phone or trackpad.

**Models:** Opus wrote this plan. Part 3's hand-off and part 4's shaders depend on taste and on the figure, so they are built on Opus. Part 2 and part 5's CSS suit the Sonnet `builder`.
