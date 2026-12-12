// The film, said once: every scene is the figure in src/gl/shaders/prelude.glsl at a pose of its
// own, written here as its differences from NEUTRAL, and every hand-off is a row of slices, the
// fields it moves from one scene's pose to the next's, one at a time. The shaders for both are
// written from these tables (src/gl/sources.ts); there are no scene or hand-off files. The fields
// are the figure's, in the order the shader's struct has them; docs/figure.md says what each does.

export const poseFields = ["shape", "cross", "rounding", "tone", "polar", "scale", "aspect", "swell", "flow", "spiral", "echo", "solid", "skin", "tilt", "persp", "twirl", "wobble", "kaleido", "inks", "inkBy", "border", "slide", "travel", "morph", "arcs", "glide"] as const;
export type PoseField = (typeof poseFields)[number];
export type Pose = Readonly<Record<PoseField, number>>;

/** The measure of distance (`shape`): round, square or triangular bands, evenly between. */
export const ROUND = 0, SQUARE = 1, TRIANGLE = 2;
/** What chooses the ink (`inkBy`): the rows in turn, the board's cells, the halves of each band, or the echo's set. */
export const ROWS = 0, CELLS = 1, BAND_HALVES = 2, ECHO = 3;

/**
 * The figure at rest with nothing asked of it: round bands cut by a crossing set into a round
 * board, flat, eight bands to the frame unit, swelling round the centre, every later ability off.
 * Each scene is this and its differences, so a scene says only what makes it.
 */
export const NEUTRAL: Pose = Object.fromEntries(
  poseFields.map((f) => [f, ({ cross: 0.5, scale: 8, aspect: 24, swell: 1 } as Partial<Pose>)[f] ?? 0]),
) as Pose;

/** A pose: the neutral one with these fields changed. */
export const pose = (differences: Partial<Pose>): Pose => ({ ...NEUTRAL, ...differences });

/** The pose of each scene, by scene id, as its differences from NEUTRAL. */
export const poses: Readonly<Record<string, Pose>> = {
  // round concentric bands, swelling round the centre
  rings: pose({ cross: 0 }),
  // concentric squares cut across into a chequerboard, swelling
  grid: pose({ shape: SQUARE }),
  // the board laid as a floor and a ceiling running to a horizon, spinning slowly
  floor: pose({ shape: SQUARE, persp: 1 }),
  // the board wound into a whirlpool about its centre
  whirl: pose({ shape: SQUARE, twirl: 1, inks: 1, inkBy: CELLS }),
  // the cells made dots, sized by a wave sweeping across the screen
  orbit: pose({ shape: SQUARE, rounding: 1, tone: 1 }),
  // orbit's screen, the dots drawing a lit torus in place of the wave
  shade: pose({ shape: SQUARE, rounding: 1, tone: 1, solid: 1 }),
  // the screen lying on the torus's surface
  skin: pose({ shape: SQUARE, rounding: 1, tone: 1, solid: 1, skin: 1 }),
  // the torus face-on, the screen closed into bands: rings, its slices
  slice: pose({ cross: 0, solid: 1, skin: 1, tilt: 1 }),
  // the same screen wrapped into a tunnel, the wave in spiral arms down it
  tunnel: pose({ rounding: 1, tone: 1, polar: 1, flow: 1 }),
  // the tunnel of dots folded into six mirrored wedges
  kaleido: pose({ rounding: 1, tone: 1, polar: 1, flow: 1, kaleido: 1, border: 0.6 }),
  // the tunnel's dots with the wave gone, twisting into spiral arms
  drift: pose({ rounding: 1, polar: 1, flow: 1, spiral: 1 }),
  // the dots closed into a board of spiral cells
  coil: pose({ polar: 1, flow: 1, spiral: 1 }),
  // coil's spiral board under a moving ripple, as through water
  lagoon: pose({ polar: 1, flow: 1, spiral: 1, wobble: 1, inks: 1 }),
  // the crossing gone: spiral bands alone
  spiral: pose({ cross: 0, polar: 1, flow: 1, spiral: 1, inkBy: BAND_HALVES }),
  // the spiral bands wound tighter into a whirlpool
  vortex: pose({ cross: 0, polar: 1, flow: 1, spiral: 1, twirl: 0.35, inks: 1, inkBy: BAND_HALVES }),
  // the spiral unwound and flat: concentric triangles
  prism: pose({ shape: TRIANGLE, cross: 0 }),
  // the triangles folded into six mirrored wedges, a flower
  bloom: pose({ shape: TRIANGLE, cross: 0, kaleido: 1, border: 1 }),
  // the triangles again, a little denser, the two beating in moire
  echo: pose({ shape: TRIANGLE, cross: 0, echo: 1 }),
  // the beating triangles under a moving ripple
  tide: pose({ shape: TRIANGLE, cross: 0, echo: 1, wobble: 1, inks: 1 }),
  // the board in rows two squares tall, each row sliding against its neighbours, in three inks by row
  shift: pose({ shape: SQUARE, inks: 1, slide: 1 }),
  // the sliding rows bent into quarter arcs, winding from tile to tile, printed out of register
  weave: pose({ shape: SQUARE, cross: 0, inks: 1, slide: 1, arcs: 1 }),
  // a screen of square cells carried on the diagonal, each cell rounding and squaring as a wave passes
  conveyor: pose({ shape: SQUARE, tone: 1, inks: 1, inkBy: CELLS, travel: 1, morph: 1 }),
  // the beating triangles, the second set gliding over the first: a moire that travels
  moire: pose({ shape: TRIANGLE, cross: 0, echo: 1, glide: 1 }),
};

/** One parameter easing over `from` to `to` of a hand-off's t (0 to 1). */
export type Slice = { param: PoseField; from: number; to: number };

/**
 * What each hand-off changes, in order, over which stretch of t. The slices
 * never overlap, so one parameter is mid-change at any t, and a parameter that
 * differs between the two poses has exactly one slice. Each end is so exactly
 * its chapter's own picture. The hand-off's shader is written from this table
 * (src/gl/sources.ts), a `P.<param> = mix(A.<param>, B.<param>, ramp(t, from,
 * to))` line a slice. Some slices are short because what
 * they change cannot be seen at that point (shape in a screen of dots, tilt
 * with no torus drawn).
 */
export const slices: Readonly<Record<string, readonly Slice[]>> = {
  // The round bands square off, then the crossing bands cut them into the board.
  "rings>grid": [
    { param: "shape", from: 0, to: 0.5 },
    { param: "cross", from: 0.5, to: 1 },
  ],
  // The floor stands up flat again, then the board winds into a whirlpool.
  "floor>whirl": [
    { param: "persp", from: 0, to: 0.4 },
    { param: "inkBy", from: 0.4, to: 0.41 },
    { param: "inks", from: 0.41, to: 0.47 },
    { param: "twirl", from: 0.47, to: 1 },
  ],
  // The whirlpool unwinds into the board, its squares grow and shrink on a wave into a screen of
  // cells, which are carried off on the diagonal and begin to change shape. The inks stay, three
  // chosen by cell.
  "whirl>conveyor": [
    { param: "twirl", from: 0, to: 0.45 },
    { param: "tone", from: 0.45, to: 0.65 },
    { param: "travel", from: 0.65, to: 0.8 },
    { param: "morph", from: 0.8, to: 1 },
  ],
  // The dots' sizes come to follow a lit torus in place of the wave.
  "orbit>shade": [{ param: "solid", from: 0, to: 1 }],
  // The screen's cells come to lie on the torus they were shading.
  "shade>skin": [{ param: "skin", from: 0, to: 1 }],
  // The shaded dots give way to a board on the torus, which turns face-on, then the board closes
  // into bands: its slices. The board first, because face-on and lit every dot swells into one white
  // ring; the square measure kept until the cells are bands, because the screen's board is the
  // square figure's, not the round one's.
  "skin>slice": [
    { param: "tone", from: 0, to: 0.25 },
    { param: "tilt", from: 0.25, to: 0.65 },
    { param: "rounding", from: 0.65, to: 0.75 },
    { param: "shape", from: 0.75, to: 0.88 },
    { param: "cross", from: 0.88, to: 1 },
  ],
  // The face-on torus's rings become the tunnel's, then the board, the dots and the wave come back.
  // The crossing bands come before the dots: a screen at rounding 0 is the board, and the bands with
  // no crossing set are not.
  "slice>tunnel": [
    { param: "flow", from: 0, to: 0.03 },
    { param: "polar", from: 0.03, to: 0.3 },
    { param: "skin", from: 0.3, to: 0.5 },
    { param: "solid", from: 0.5, to: 0.52 },
    { param: "tilt", from: 0.52, to: 0.54 },
    { param: "cross", from: 0.54, to: 0.62 },
    { param: "rounding", from: 0.62, to: 0.72 },
    { param: "tone", from: 0.72, to: 0.85 },
  ],
  // The tunnel folds into six mirrored wedges.
  "tunnel>kaleido": [
    { param: "kaleido", from: 0, to: 0.75 },
    { param: "border", from: 0.75, to: 1 },
  ],
  // The wedges open out again, the wave lets go of the dots, then the dots lean into arms.
  "kaleido>drift": [
    { param: "border", from: 0, to: 0.1 },
    { param: "kaleido", from: 0.1, to: 0.35 },
    { param: "tone", from: 0.35, to: 0.5 },
    { param: "spiral", from: 0.5, to: 1 },
  ],
  // The leaning dots square off and close into a spiral board.
  "drift>coil": [{ param: "rounding", from: 0, to: 1 }],
  // A ripple comes over the spiral board.
  "coil>lagoon": [
    { param: "wobble", from: 0, to: 0.7 },
    { param: "inks", from: 0.7, to: 1 },
  ],
  // The ripple stills, then the crossing bands thin away, leaving the spiral bands.
  "lagoon>spiral": [
    { param: "inks", from: 0, to: 0.12 },
    { param: "inkBy", from: 0.12, to: 0.15 },
    { param: "wobble", from: 0.15, to: 0.45 },
    { param: "cross", from: 0.45, to: 1 },
  ],
  // The spiral bands wind tighter into a whirlpool.
  "spiral>vortex": [
    { param: "twirl", from: 0, to: 0.75 },
    { param: "inks", from: 0.75, to: 1 },
  ],
  // The whirlpool unwinds, the arms straighten, the tunnel unwraps flat, and the rings take corners.
  "vortex>prism": [
    { param: "inks", from: 0, to: 0.08 },
    { param: "inkBy", from: 0.08, to: 0.1 },
    { param: "twirl", from: 0.1, to: 0.2 },
    { param: "spiral", from: 0.2, to: 0.5 },
    { param: "polar", from: 0.5, to: 0.88 },
    { param: "flow", from: 0.88, to: 0.9 },
    { param: "shape", from: 0.9, to: 1 },
  ],
  // The triangles fold into six mirrored wedges.
  "prism>bloom": [
    { param: "kaleido", from: 0, to: 0.75 },
    { param: "border", from: 0.75, to: 1 },
  ],
  // The wedges open out, then the second set of triangles comes in as hairlines that thicken.
  "bloom>echo": [
    { param: "border", from: 0, to: 0.15 },
    { param: "kaleido", from: 0.15, to: 0.45 },
    { param: "echo", from: 0.45, to: 1 },
  ],
  // A ripple comes over the beating triangles.
  "echo>tide": [
    { param: "wobble", from: 0, to: 0.7 },
    { param: "inks", from: 0.7, to: 1 },
  ],
  // The rows of the board begin to slide, each against its neighbours, and take three inks.
  "grid>shift": [
    { param: "slide", from: 0, to: 0.6 },
    { param: "inks", from: 0.6, to: 1 },
  ],
  // The crossing bands go, and the rows bend into quarter arcs that wind from tile to tile.
  "shift>weave": [
    { param: "cross", from: 0, to: 0.3 },
    { param: "arcs", from: 0.3, to: 1 },
  ],
  // The arcs straighten, the board is cut across again and stops sliding, and lies down as a floor.
  "weave>floor": [
    { param: "arcs", from: 0, to: 0.4 },
    { param: "cross", from: 0.4, to: 0.48 },
    { param: "slide", from: 0.48, to: 0.56 },
    { param: "inks", from: 0.56, to: 0.62 },
    { param: "persp", from: 0.62, to: 1 },
  ],
  // The cells settle into squares, stop, round into dots and lose their colours.
  "conveyor>orbit": [
    { param: "morph", from: 0, to: 0.3 },
    { param: "travel", from: 0.3, to: 0.55 },
    { param: "rounding", from: 0.55, to: 0.8 },
    { param: "inks", from: 0.8, to: 0.97 },
    { param: "inkBy", from: 0.97, to: 1 },
  ],
  // The water stills, the colour goes, and the second set of triangles begins to glide.
  "tide>moire": [
    { param: "wobble", from: 0, to: 0.5 },
    { param: "inks", from: 0.5, to: 0.7 },
    { param: "glide", from: 0.7, to: 1 },
  ],
  // The glide stops, the second set thins away, and the triangles round into rings.
  "moire>rings": [
    { param: "glide", from: 0, to: 0.2 },
    { param: "echo", from: 0.2, to: 0.55 },
    { param: "shape", from: 0.55, to: 1 },
  ],
};
