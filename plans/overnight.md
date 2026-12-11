# Overnight: free scrolling, the torus wrap, checkerboards, colour, eight new chapters, words that move

State: built, on the local branch overnight, not pushed: waiting on the user to look and say whether it lands.

## Context

Your notes for the night (2026-12-10), with "You can work on these without my input. I accept your choices.":

- Scrolling between scenes isn't clear, and it's the whole scene or nothing. You'd like a "normal scrolling" mode where scrolling moves through the scenes.
- The wrap onto the torus (shade > skin) stretches the texture across the torus and in its centre.
- The original's early checkerboard effects are missing: add scenes that mimic them.
- The text block is boring: maybe it should move and transition too.
- Another 8 to 10 effects, with a little colour like the original's later parts, scattered through the film. Bold; not bound to the original.

Built on a local branch, `overnight`, from the crisp commit, a commit for each part. Nothing is pushed: that waits on your word.

## Choices made (yours to overturn in the morning)

1. **Free scrolling is an option, not the new default.** A toggle at the foot of the rail ("Chapters" / "Free"), and `?scroll=free` in the address. In free mode the wheel and a swipe scrub the playhead (a chapter for 600 px of wheel, or a screen's height of swipe), a hand-off is played as far as you scroll, and 0.4 s after the last input the film settles to the nearest chapter, eased, so the words are always read at rest. Keys and the rail still move a chapter at a time. Reduced motion keeps chapter moves. Nothing is saved.
2. **The rail shows where the playhead is** in both modes: a marker that slides between the ticks as the film moves, so a move reads as a move.
3. **The wrap onto the torus empties and refills:** through shade > skin the dots on the torus shrink to nothing, the screen changes from flat to the torus's surface while nothing is drawn there, and the dots grow back lying on it. No cell is ever drawn stretched between the two.
4. **Four new parameters of the figure,** each mixed into its coordinates, never as a blend of fields: `persp` (the board laid as a floor running to a horizon), `twirl` (the board wound into a whirlpool), `wobble` (the board under a moving ripple, as through water) and `kaleido` (the picture folded into mirrored wedges). The pose goes from 14 to 18 numbers.
5. **Colour by chapter, as a tone:** a paper and an ink (or two inks, inner and outer) per chapter, named in `tokens.css` and chosen in the timeline; mixed through a hand-off as the aberration is. The first chapters stay black and white, and so does every chapter that already exists.
6. **Eight new chapters,** each one or two parameters from its neighbours. Three are checkerboards after the original's early part, and five are colour:

| After | New | Pose | Tone |
|---|---|---|---|
| lattice | **floor** | lattice + persp | black and white |
| floor | **whirl** | lattice + twirl | ember |
| whirl | **dazzle** | lattice + echo (a board beating against its own squares) | black and white |
| turn | **kaleido** | the tunnel folded into six mirrored wedges | violet |
| coil | **lagoon** | coil's board under a ripple | sea |
| spiral | **vortex** | spiral + twirl | acid |
| prism | **bloom** | prism folded into wedges | rose |
| echo | **tide** | echo under a ripple | dusk |

7. **The words move:** each chapter's block has a place of its own (top or bottom, left or right of the rail, or the middle on a desk), so the block moves from chapter to chapter. Through a hand-off the outgoing words drift towards the incoming block's place as they melt, and the incoming ones drift in from where the old ones were. Each block gains the chapter's number ("04 / 21") above its heading, which is set larger.

## Parts

- [x] 1. The torus wrap empties and refills. Check: the pop checks for orbit>shade, shade>skin and skin>slice; the film read.
- [x] 2. Free scrolling and the rail's marker: the director's `scrub()` and settle (unit tests first), the toggle, `?scroll=free`, the fuzzer's scrub action, the e2e (wheel and swipe scrub a hand-off part way, then settle). Check: quick, e2e for input, fuzzer.
- [x] 3. The four parameters, and the tone (frame, compose, palette, tokens). Check: unit tests (poses, shaders, timeline), holds pictured.
- [x] 4. Eight chapters and their hand-offs; Ms calibrated for every new pair (polished against a cut at t = 0.5); films read. Check: seams, glyphs, pop checks.
  Built and the desk films read (the fold first smeared, and now spreads as a ring from the centre; vortex's twirl eased to 0.35). The Ms wait for part 5, whose moving words change what the pop checks read.
- [x] 5. Words that move. Check: the words tests (clear of the rail, 35% ink, glyphs), a new test that each block sits in its place, the films.
  Built without the chapter number: the house rules for websites name numbered section labels as a default to avoid. The glyph test found the tones' edge inks under 7:1 on their paper; they were lifted, and a unit test holds 7:1.
- [x] 6. The pass: full check, fuzzer, frames against the crisp commit, look at desk and phone; AGENTS.md.

## Not reachable here

A real GPU, Safari, Firefox, a real phone or trackpad; your eye. Anything I could not settle by measurement I say in the morning's report.

## The pass, 2026-12-11

- Ms calibrated on desk, polished then cut at t = 0.5 for all twenty (figures beside M in
  stage.spec.ts). floor>whirl, whirl>dazzle and vortex>prism first read as much as their cuts (a
  whole plane winding fast), so floor and whirl move over 14 beats, vortex 16, and two were re-sliced.
- The full check found: the words vanishing mid-move (the melt mixed two blocks now apart; each has
  its own weight now), eight input tests naming orbit as the third chapter (now floor), a glyph test
  measuring one box round both blocks (now each block where it has drifted to), and turn's colour
  test reading a faint edge among its smallest dots as none (an edge is now a 12 px range over 0.25;
  the tint mutation still fails it). Then green but for the glyph test's 30 s default, given two
  minutes; run alone, it passes.
- Frames on SwiftShader against 3fcf982, three rounds in turn: holds and mid hand-offs 1 to 3 ms
  dearer; shade's hold 36.7 to 49.8 ms, steadily (its angle is new, its seed following its place;
  the cause is not proved). First draws 2.2 s to 3.8 s (41 programs from 25).
- Films read on desk and phone. Vortex's centre is an even olive where its bands are finer than a pixel.
