# The figure

Every chapter of the film is one function, `figure(p, Pose, Side)` in
[src/gl/shaders/prelude.glsl](../src/gl/shaders/prelude.glsl), drawn at a pose of its own: 26
numbers saying what the figure does. A hand-off between two chapters is the same function with
the pose moving from one chapter's to the next's, one number at a time, so the reader sees one
drawing change, never two pictures blended. This page is the map: the steps the figure is drawn
in, what each number does, and each chapter's few numbers.

The poses and the hand-offs are written once, in [src/scenes/poses.ts](../src/scenes/poses.ts).
Each scene is `NEUTRAL` and its differences; each hand-off is a row of slices. The shader text
for both is written from those tables by [src/gl/sources.ts](../src/gl/sources.ts): there are no
scene or hand-off shader files. The tables below are held equal to `poses.ts` by
`tests/unit/figure-doc.test.ts`.

## The steps

`figure()` runs these in order, each handing its coordinates to the next. A number is only ever
mixed into coordinates or a measure, never as a blend of two finished pictures: half way, a
blend has edges everywhere and pops.

1. **`figurePlane()`**: where the frame's point stands on a flat plane. The swell round the
   centre, then `warpPlane()` (the fold into wedges, the whirlpool, the ripple, the floor), the
   figure's slow turn, the scale, the rows' slide and the travel on the diagonal.
2. **`figureWrap()`**: the plane wrapped about the centre into a tunnel, by mixing the flat
   coordinates with (depth, angle); the tunnel's flow; the spiral, where the angle gains depth.
3. **`figureTorus()`**: where `solid` or `skin` ask for it, a ray-marched torus, and the
   coordinates laid on its surface.

Then one of two:

4. **`figureCells()`**, when `rounding` or `tone` is above 0: a screen, a dot or a square at each
   cell, sized by a wave (`waveAt()`) or the torus's light, shaped by `rounding` and `morph`.
5. **`figureBands()`**, otherwise: bands by a measure of distance (`figureMeasure()`, round,
   square or triangular, bent into arcs), cut by a crossing set into a board (`figureBoard()`),
   echoed, inked; then the floor's horizon and the face-on torus's rims drawn over them.

`figure()` returns a signed field (above 0 is ink, in frame units), and writes `gInk` (which of
three inks) and `gEdge` (a border's width) for the program's `main()`. The palette, the RGB
split and the grain come after, in `shaders/compose.frag`.

## The numbers

`NEUTRAL` is round concentric bands, cut by a crossing set into a round board (cross 0.5), flat,
eight bands to the frame unit (scale 8, aspect 24), swelling round the centre (swell 1); every
other number 0. Each is commented where the struct is declared in the prelude.

| Number | What it does |
| --- | --- |
| `shape` | the measure of distance: `ROUND` 0, `SQUARE` 1, `TRIANGLE` 2, evenly between |
| `cross` | the crossing bands' duty: 0 none (bands alone), 0.5 cuts the bands into a board |
| `rounding` | cells from square (0) to dots (1); above 0 the figure is a screen of cells |
| `tone` | the cells' sizes following the wave: 0 not at all, 1 fully |
| `polar` | the coordinates flat (0) or wrapped into a tunnel (1) |
| `scale` | bands to the frame unit |
| `aspect` | bands round a turn, in the tunnel |
| `swell` | the board swelling round its centre |
| `flow` | the tunnel flowing on the clock (1), or standing where it was when the move began (0) |
| `spiral` | the tunnel's cells leaning into spiral arms |
| `echo` | the bands again, a little denser, over the first in moire |
| `solid` | the dots' sizes following a lit, turning torus in place of the wave |
| `skin` | the screen lying on the torus's surface |
| `tilt` | the torus three-quarter (0) or face-on (1) |
| `persp` | the plane laid as a floor and a ceiling running to a horizon |
| `twirl` | the plane wound into a whirlpool |
| `wobble` | the plane under a moving ripple |
| `kaleido` | the plane folded into six mirrored wedges, spreading out as a ring |
| `inks` | how far the ink is chosen by what is drawn (`inkBy`): 0 one ink |
| `inkBy` | what chooses the ink: `ROWS` 0, `CELLS` 1, `BAND_HALVES` 2, `ECHO` 3 (the echo's set) |
| `border` | a border in the tone's edge colour inside every shape's edge |
| `slide` | alternate rows sliding to and fro |
| `travel` | the whole plane carried on the diagonal, as on a conveyor |
| `morph` | each cell's shape following a wave, square to round |
| `arcs` | the bands bent into a truchet's quarter arcs, tile to tile |
| `glide` | the echo's centre gliding to and fro |

`inks`, `inkBy` and `border` colour without changing a shape. The chapter's colours (its `tone`)
and its aberration are not in the pose: they are the chapter's, in
[src/content/timeline.ts](../src/content/timeline.ts).

## The chapters

![Every chapter at rest, in order](figure-chapters.jpg)

| # | Chapter | Scene | Its settings | What it is |
| -: | --- | --- | --- | --- |
| 01 | arrival | `rings` | cross 0 | round concentric bands, swelling round the centre |
| 02 | lattice | `grid` | shape SQUARE | concentric squares cut across into a chequerboard, swelling |
| 03 | shift | `shift` | shape SQUARE, inks 1, slide 1 | the board in rows two squares tall, each row sliding against its neighbours, in three inks by row |
| 04 | weave | `weave` | shape SQUARE, cross 0, inks 1, slide 1, arcs 1 | the sliding rows bent into quarter arcs, winding from tile to tile, printed out of register |
| 05 | floor | `floor` | shape SQUARE, persp 1 | the board laid as a floor and a ceiling running to a horizon, spinning slowly |
| 06 | whirl | `whirl` | shape SQUARE, twirl 1, inks 1, inkBy CELLS | the board wound into a whirlpool about its centre |
| 07 | conveyor | `conveyor` | shape SQUARE, tone 1, inks 1, inkBy CELLS, travel 1, morph 1 | a screen of square cells carried on the diagonal, each cell rounding and squaring as a wave passes |
| 08 | orbit | `orbit` | shape SQUARE, rounding 1, tone 1 | the cells made dots, sized by a wave sweeping across the screen |
| 09 | shade | `shade` | shape SQUARE, rounding 1, tone 1, solid 1 | orbit's screen, the dots drawing a lit torus in place of the wave |
| 10 | skin | `skin` | shape SQUARE, rounding 1, tone 1, solid 1, skin 1 | the screen lying on the torus's surface |
| 11 | slice | `slice` | cross 0, solid 1, skin 1, tilt 1 | the torus face-on, the screen closed into bands: rings, its slices |
| 12 | turn | `tunnel` | rounding 1, tone 1, polar 1, flow 1 | the same screen wrapped into a tunnel, the wave in spiral arms down it |
| 13 | kaleido | `kaleido` | rounding 1, tone 1, polar 1, flow 1, kaleido 1, border 0.6 | the tunnel of dots folded into six mirrored wedges |
| 14 | drift | `drift` | rounding 1, polar 1, flow 1, spiral 1 | the tunnel's dots with the wave gone, twisting into spiral arms |
| 15 | coil | `coil` | polar 1, flow 1, spiral 1 | the dots closed into a board of spiral cells |
| 16 | lagoon | `lagoon` | polar 1, flow 1, spiral 1, wobble 1, inks 1 | coil's spiral board under a moving ripple, as through water |
| 17 | spiral | `spiral` | cross 0, polar 1, flow 1, spiral 1, inkBy BAND_HALVES | the crossing gone: spiral bands alone |
| 18 | vortex | `vortex` | cross 0, polar 1, flow 1, spiral 1, twirl 0.35, inks 1, inkBy BAND_HALVES | the spiral bands wound tighter into a whirlpool |
| 19 | prism | `prism` | shape TRIANGLE, cross 0 | the spiral unwound and flat: concentric triangles |
| 20 | bloom | `bloom` | shape TRIANGLE, cross 0, kaleido 1, border 1 | the triangles folded into six mirrored wedges, a flower |
| 21 | echo | `echo` | shape TRIANGLE, cross 0, echo 1 | the triangles again, a little denser, the two beating in moire |
| 22 | tide | `tide` | shape TRIANGLE, cross 0, echo 1, wobble 1, inks 1 | the beating triangles under a moving ripple |
| 23 | moire | `moire` | shape TRIANGLE, cross 0, echo 1, glide 1 | the beating triangles, the second set gliding over the first: a moire that travels |
| 24 | rest | `rings` | cross 0 | round concentric bands, swelling round the centre |

## The hand-offs

A slice is one number moving from the first chapter's value to the second's over a stretch of the
hand-off's t (0 to 1). No two overlap, and a number that differs between the two poses has
exactly one, so each end is exactly its chapter's own picture. Some are short because what they
change cannot be seen at that point (the shape in a screen of dots, the tilt with no torus).

| Hand-off | What happens | Its slices, in order |
| --- | --- | --- |
| arrival > lattice | The round bands square off, then the crossing bands cut them into the board. | shape 0–0.5, cross 0.5–1 |
| lattice > shift | The rows of the board begin to slide, each against its neighbours, and take three inks. | slide 0–0.6, inks 0.6–1 |
| shift > weave | The crossing bands go, and the rows bend into quarter arcs that wind from tile to tile. | cross 0–0.3, arcs 0.3–1 |
| weave > floor | The arcs straighten, the board is cut across again and stops sliding, and lies down as a floor. | arcs 0–0.4, cross 0.4–0.48, slide 0.48–0.56, inks 0.56–0.62, persp 0.62–1 |
| floor > whirl | The floor stands up flat again, then the board winds into a whirlpool. | persp 0–0.4, inkBy 0.4–0.41, inks 0.41–0.47, twirl 0.47–1 |
| whirl > conveyor | The whirlpool unwinds into the board, its squares grow and shrink on a wave into a screen of cells, which are carried off on the diagonal and begin to change shape. The inks stay, three chosen by cell. | twirl 0–0.45, tone 0.45–0.65, travel 0.65–0.8, morph 0.8–1 |
| conveyor > orbit | The cells settle into squares, stop, round into dots and lose their colours. | morph 0–0.3, travel 0.3–0.55, rounding 0.55–0.8, inks 0.8–0.97, inkBy 0.97–1 |
| orbit > shade | The dots' sizes come to follow a lit torus in place of the wave. | solid 0–1 |
| shade > skin | The screen's cells come to lie on the torus they were shading. | skin 0–1 |
| skin > slice | The shaded dots give way to a board on the torus, which turns face-on, then the board closes into bands: its slices. The board first, because face-on and lit every dot swells into one white ring; the square measure kept until the cells are bands, because the screen's board is the square figure's, not the round one's. | tone 0–0.25, tilt 0.25–0.65, rounding 0.65–0.75, shape 0.75–0.88, cross 0.88–1 |
| slice > turn | The face-on torus's rings become the tunnel's, then the board, the dots and the wave come back. The crossing bands come before the dots: a screen at rounding 0 is the board, and the bands with no crossing set are not. | flow 0–0.03, polar 0.03–0.3, skin 0.3–0.5, solid 0.5–0.52, tilt 0.52–0.54, cross 0.54–0.62, rounding 0.62–0.72, tone 0.72–0.85 |
| turn > kaleido | The tunnel folds into six mirrored wedges. | kaleido 0–0.75, border 0.75–1 |
| kaleido > drift | The wedges open out again, the wave lets go of the dots, then the dots lean into arms. | border 0–0.1, kaleido 0.1–0.35, tone 0.35–0.5, spiral 0.5–1 |
| drift > coil | The leaning dots square off and close into a spiral board. | rounding 0–1 |
| coil > lagoon | A ripple comes over the spiral board. | wobble 0–0.7, inks 0.7–1 |
| lagoon > spiral | The ripple stills, then the crossing bands thin away, leaving the spiral bands. | inks 0–0.12, inkBy 0.12–0.15, wobble 0.15–0.45, cross 0.45–1 |
| spiral > vortex | The spiral bands wind tighter into a whirlpool. | twirl 0–0.75, inks 0.75–1 |
| vortex > prism | The whirlpool unwinds, the arms straighten, the tunnel unwraps flat, and the rings take corners. | inks 0–0.08, inkBy 0.08–0.1, twirl 0.1–0.2, spiral 0.2–0.5, polar 0.5–0.88, flow 0.88–0.9, shape 0.9–1 |
| prism > bloom | The triangles fold into six mirrored wedges. | kaleido 0–0.75, border 0.75–1 |
| bloom > echo | The wedges open out, then the second set of triangles comes in as hairlines that thicken. | border 0–0.15, kaleido 0.15–0.45, echo 0.45–1 |
| echo > tide | A ripple comes over the beating triangles. | wobble 0–0.7, inks 0.7–1 |
| tide > moire | The water stills, the colour goes, and the second set of triangles begins to glide. | wobble 0–0.5, inks 0.5–0.7, glide 0.7–1 |
| moire > rest | The glide stops, the second set thins away, and the triangles round into rings. | glide 0–0.2, echo 0.2–0.55, shape 0.55–1 |

## Adding to it

- **A chapter:** a pose one or two numbers from its neighbours, as a line in `poses` in
  `src/scenes/poses.ts`; a chapter naming it in `src/content/timeline.ts`; its section in
  `index.html`; a row of slices into it and out of it; a row in each table here.
- **A new ability of the figure:** a field at the end of `struct Pose` in the prelude and of
  `poseFields` in `poses.ts` (0 in `NEUTRAL`, so no chapter changes), the code in the step it
  belongs to, and a line in the numbers' table here.
