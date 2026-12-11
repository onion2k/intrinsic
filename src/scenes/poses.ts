// The five scenes' poses, as numbers: the figure in src/gl/shaders/prelude.glsl
// drawn at each. The shader files (src/scenes/<scene>.frag) hold the same
// numbers as `const Pose POSE_<SCENE>`, and a test holds the two equal, so a
// hand-off table written in TypeScript can be checked against what is drawn.
// The fields are the figure's, in the order the shader's struct has them.

export const poseFields = ["shape", "cross", "rounding", "tone", "polar", "scale", "aspect", "swell", "flow", "spiral", "echo", "solid", "skin", "tilt", "persp", "twirl", "wobble", "kaleido", "inks", "inkBy", "border", "slide", "travel", "morph", "arcs", "glide"] as const;
export type PoseField = (typeof poseFields)[number];
export type Pose = Readonly<Record<PoseField, number>>;

/** The pose of each scene, by scene id. */
export const poses: Readonly<Record<string, Pose>> = {
  // round concentric bands, swelling round the centre
  rings: { shape: 0, cross: 0, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 0, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // concentric squares cut across into a chequerboard, swelling
  grid: { shape: 1, cross: 0.5, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 0, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the board laid as a floor and a ceiling running to a horizon, spinning slowly
  floor: { shape: 1, cross: 0.5, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 1, twirl: 0, wobble: 0, kaleido: 0, inks: 0, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the board wound into a whirlpool about its centre
  whirl: { shape: 1, cross: 0.5, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 1, wobble: 0, kaleido: 0, inks: 1, inkBy: 1, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the board crossed with its own squares again, a little denser: a dazzle
  dazzle: { shape: 1, cross: 0.5, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 1, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 0, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the cells made dots, sized by a wave sweeping across the screen
  orbit: { shape: 1, cross: 0.5, rounding: 1, tone: 1, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 0, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // orbit's screen, the dots drawing a lit torus in place of the wave
  shade: { shape: 1, cross: 0.5, rounding: 1, tone: 1, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 1, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 0, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the screen lying on the torus's surface
  skin: { shape: 1, cross: 0.5, rounding: 1, tone: 1, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 1, skin: 1, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 0, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the torus face-on, the screen closed into bands: rings, its slices
  slice: { shape: 0, cross: 0, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 1, skin: 1, tilt: 1, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 0, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the same screen wrapped into a tunnel, the wave in spiral arms down it
  tunnel: { shape: 0, cross: 0.5, rounding: 1, tone: 1, polar: 1, scale: 8, aspect: 24, swell: 1, flow: 1, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 0, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the tunnel of dots folded into six mirrored wedges
  kaleido: { shape: 0, cross: 0.5, rounding: 1, tone: 1, polar: 1, scale: 8, aspect: 24, swell: 1, flow: 1, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 1, inks: 0, inkBy: 0, border: 0.6, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the tunnel's dots with the wave gone, twisting into spiral arms
  drift: { shape: 0, cross: 0.5, rounding: 1, tone: 0, polar: 1, scale: 8, aspect: 24, swell: 1, flow: 1, spiral: 1, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 0, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the dots closed into a board of spiral cells
  coil: { shape: 0, cross: 0.5, rounding: 0, tone: 0, polar: 1, scale: 8, aspect: 24, swell: 1, flow: 1, spiral: 1, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 0, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // coil's spiral board under a moving ripple, as through water
  lagoon: { shape: 0, cross: 0.5, rounding: 0, tone: 0, polar: 1, scale: 8, aspect: 24, swell: 1, flow: 1, spiral: 1, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 1, kaleido: 0, inks: 1, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the crossing gone: spiral bands alone
  spiral: { shape: 0, cross: 0, rounding: 0, tone: 0, polar: 1, scale: 8, aspect: 24, swell: 1, flow: 1, spiral: 1, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 0, inkBy: 2, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the spiral bands wound tighter into a whirlpool
  vortex: { shape: 0, cross: 0, rounding: 0, tone: 0, polar: 1, scale: 8, aspect: 24, swell: 1, flow: 1, spiral: 1, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0.35, wobble: 0, kaleido: 0, inks: 1, inkBy: 2, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the spiral unwound and flat: concentric triangles
  prism: { shape: 2, cross: 0, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 0, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the triangles folded into six mirrored wedges, a flower
  bloom: { shape: 2, cross: 0, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 1, inks: 0, inkBy: 0, border: 1, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the triangles again, a little denser, the two beating in moire
  echo: { shape: 2, cross: 0, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 1, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 0, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the beating triangles under a moving ripple
  tide: { shape: 2, cross: 0, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 1, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 1, kaleido: 0, inks: 1, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the board in rows two squares tall, each row sliding against its neighbours, in three inks by row
  shift: { shape: 1, cross: 0.5, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 1, inkBy: 0, border: 0, slide: 1, travel: 0, morph: 0, arcs: 0, glide: 0 },
  // the sliding rows bent into quarter arcs, winding from tile to tile, printed out of register
  weave: { shape: 1, cross: 0, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 1, inkBy: 0, border: 0, slide: 1, travel: 0, morph: 0, arcs: 1, glide: 0 },
  // the dazzle with its second board gliding to and fro across the first, each in its own ink
  crossing: { shape: 1, cross: 0.5, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 1, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 1, inkBy: 3, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 1 },
  // a screen of square cells carried on the diagonal, each cell rounding and squaring as a wave passes
  conveyor: { shape: 1, cross: 0.5, rounding: 0, tone: 1, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 1, inkBy: 1, border: 0, slide: 0, travel: 1, morph: 1, arcs: 0, glide: 0 },
  // the beating triangles, the second set gliding over the first: a moire that travels
  moire: { shape: 2, cross: 0, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, swell: 1, flow: 0, spiral: 0, echo: 1, solid: 0, skin: 0, tilt: 0, persp: 0, twirl: 0, wobble: 0, kaleido: 0, inks: 0, inkBy: 0, border: 0, slide: 0, travel: 0, morph: 0, arcs: 0, glide: 1 },
};

/** One parameter easing over `from` to `to` of a hand-off's t (0 to 1). */
export type Slice = { param: PoseField; from: number; to: number };

/**
 * What each hand-off changes, in order, over which stretch of t. The slices
 * never overlap, so one parameter is mid-change at any t, and a parameter that
 * differs between the two poses has exactly one slice. The hand-off's shader
 * says the same in `P.<param> = mix(A.<param>, B.<param>, ramp(t, from, to))`
 * lines, and a test holds the two equal. Some slices are short because what
 * they change cannot be seen at that point (shape in a screen of dots, tilt
 * with no torus drawn).
 */
export const slices: Readonly<Record<string, readonly Slice[]>> = {
  "rings>grid": [
    { param: "shape", from: 0, to: 0.5 },
    { param: "cross", from: 0.5, to: 1 },
  ],
  "floor>whirl": [
    { param: "persp", from: 0, to: 0.4 },
    { param: "inkBy", from: 0.4, to: 0.41 },
    { param: "inks", from: 0.41, to: 0.47 },
    { param: "twirl", from: 0.47, to: 1 },
  ],
  "whirl>dazzle": [
    { param: "twirl", from: 0, to: 0.5 },
    { param: "inks", from: 0.5, to: 0.58 },
    { param: "inkBy", from: 0.58, to: 0.6 },
    { param: "echo", from: 0.6, to: 1 },
  ],
  "orbit>shade": [{ param: "solid", from: 0, to: 1 }],
  "shade>skin": [{ param: "skin", from: 0, to: 1 }],
  "skin>slice": [
    { param: "tone", from: 0, to: 0.25 },
    { param: "tilt", from: 0.25, to: 0.65 },
    { param: "rounding", from: 0.65, to: 0.75 },
    { param: "shape", from: 0.75, to: 0.88 },
    { param: "cross", from: 0.88, to: 1 },
  ],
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
  "tunnel>kaleido": [
    { param: "kaleido", from: 0, to: 0.75 },
    { param: "border", from: 0.75, to: 1 },
  ],
  "kaleido>drift": [
    { param: "border", from: 0, to: 0.1 },
    { param: "kaleido", from: 0.1, to: 0.35 },
    { param: "tone", from: 0.35, to: 0.5 },
    { param: "spiral", from: 0.5, to: 1 },
  ],
  "drift>coil": [{ param: "rounding", from: 0, to: 1 }],
  "coil>lagoon": [
    { param: "wobble", from: 0, to: 0.7 },
    { param: "inks", from: 0.7, to: 1 },
  ],
  "lagoon>spiral": [
    { param: "inks", from: 0, to: 0.12 },
    { param: "inkBy", from: 0.12, to: 0.15 },
    { param: "wobble", from: 0.15, to: 0.45 },
    { param: "cross", from: 0.45, to: 1 },
  ],
  "spiral>vortex": [
    { param: "twirl", from: 0, to: 0.75 },
    { param: "inks", from: 0.75, to: 1 },
  ],
  "vortex>prism": [
    { param: "inks", from: 0, to: 0.08 },
    { param: "inkBy", from: 0.08, to: 0.1 },
    { param: "twirl", from: 0.1, to: 0.2 },
    { param: "spiral", from: 0.2, to: 0.5 },
    { param: "polar", from: 0.5, to: 0.88 },
    { param: "flow", from: 0.88, to: 0.9 },
    { param: "shape", from: 0.9, to: 1 },
  ],
  "prism>bloom": [
    { param: "kaleido", from: 0, to: 0.75 },
    { param: "border", from: 0.75, to: 1 },
  ],
  "bloom>echo": [
    { param: "border", from: 0, to: 0.15 },
    { param: "kaleido", from: 0.15, to: 0.45 },
    { param: "echo", from: 0.45, to: 1 },
  ],
  "echo>tide": [
    { param: "wobble", from: 0, to: 0.7 },
    { param: "inks", from: 0.7, to: 1 },
  ],
  "grid>shift": [
    { param: "slide", from: 0, to: 0.6 },
    { param: "inks", from: 0.6, to: 1 },
  ],
  "shift>weave": [
    { param: "cross", from: 0, to: 0.3 },
    { param: "arcs", from: 0.3, to: 1 },
  ],
  "weave>floor": [
    { param: "arcs", from: 0, to: 0.4 },
    { param: "cross", from: 0.4, to: 0.48 },
    { param: "slide", from: 0.48, to: 0.56 },
    { param: "inks", from: 0.56, to: 0.62 },
    { param: "persp", from: 0.62, to: 1 },
  ],
  "dazzle>crossing": [
    { param: "inkBy", from: 0, to: 0.05 },
    { param: "glide", from: 0.05, to: 0.5 },
    { param: "inks", from: 0.5, to: 1 },
  ],
  "crossing>conveyor": [
    { param: "glide", from: 0, to: 0.15 },
    { param: "echo", from: 0.15, to: 0.4 },
    { param: "inkBy", from: 0.4, to: 0.45 },
    { param: "tone", from: 0.45, to: 0.65 },
    { param: "travel", from: 0.65, to: 0.8 },
    { param: "morph", from: 0.8, to: 1 },
  ],
  "conveyor>orbit": [
    { param: "morph", from: 0, to: 0.3 },
    { param: "travel", from: 0.3, to: 0.55 },
    { param: "rounding", from: 0.55, to: 0.8 },
    { param: "inks", from: 0.8, to: 0.97 },
    { param: "inkBy", from: 0.97, to: 1 },
  ],
  "tide>moire": [
    { param: "wobble", from: 0, to: 0.5 },
    { param: "inks", from: 0.5, to: 0.7 },
    { param: "glide", from: 0.7, to: 1 },
  ],
  "moire>rings": [
    { param: "glide", from: 0, to: 0.2 },
    { param: "echo", from: 0.2, to: 0.55 },
    { param: "shape", from: 0.55, to: 1 },
  ],
};
