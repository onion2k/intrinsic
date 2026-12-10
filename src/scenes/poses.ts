// The five scenes' poses, as numbers: the figure in src/gl/shaders/prelude.glsl
// drawn at each. The shader files (src/scenes/<scene>.frag) hold the same
// numbers as `const Pose POSE_<SCENE>`, and a test holds the two equal, so a
// hand-off table written in TypeScript can be checked against what is drawn.
// The fields are the figure's, in the order the shader's struct has them.

export const poseFields = ["shape", "cross", "rounding", "tone", "polar", "scale", "aspect", "fall", "mass", "swell", "flow", "spiral", "echo", "solid", "skin", "tilt"] as const;
export type PoseField = (typeof poseFields)[number];
export type Pose = Readonly<Record<PoseField, number>>;

/** The pose of each scene, by scene id. */
export const poses: Readonly<Record<string, Pose>> = {
  // round concentric bands, bent by the mass, which breathes them
  rings: { shape: 0, cross: 0, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, fall: 0, mass: 1, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0 },
  // concentric squares cut across into a chequerboard, swelling
  grid: { shape: 1, cross: 0.5, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, fall: 0, mass: 0, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0 },
  // the cells made dots, sized by the orbiting bodies
  orbit: { shape: 1, cross: 0.5, rounding: 1, tone: 1, polar: 0, scale: 8, aspect: 24, fall: 0, mass: 0, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0 },
  // orbit's screen, the bodies gone, the dots drawing a lit torus
  shade: { shape: 1, cross: 0.5, rounding: 1, tone: 1, polar: 0, scale: 8, aspect: 24, fall: 0, mass: 0, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 1, skin: 0, tilt: 0 },
  // the screen lying on the torus's surface
  skin: { shape: 1, cross: 0.5, rounding: 1, tone: 1, polar: 0, scale: 8, aspect: 24, fall: 0, mass: 0, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 1, skin: 1, tilt: 0 },
  // the torus face-on, the screen closed into bands: rings, its slices
  slice: { shape: 0, cross: 0, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, fall: 0, mass: 0, swell: 1, flow: 0, spiral: 0, echo: 0, solid: 1, skin: 1, tilt: 1 },
  // the same screen wrapped into a tunnel, the bodies falling along it
  tunnel: { shape: 0, cross: 0.5, rounding: 1, tone: 1, polar: 1, scale: 8, aspect: 24, fall: 1, mass: 0, swell: 1, flow: 1, spiral: 0, echo: 0, solid: 0, skin: 0, tilt: 0 },
  // the tunnel's dots with the bodies gone, twisting into spiral arms
  drift: { shape: 0.0, cross: 0.5, rounding: 1.0, tone: 0.0, polar: 1.0, scale: 8.0, aspect: 24.0, fall: 0.0, mass: 0.0, swell: 1.0, flow: 1.0, spiral: 1.0, echo: 0.0, solid: 0, skin: 0, tilt: 0 },
  // the dots closed into a board of spiral cells
  coil: { shape: 0.0, cross: 0.5, rounding: 0.0, tone: 0.0, polar: 1.0, scale: 8.0, aspect: 24.0, fall: 0.0, mass: 0.0, swell: 1.0, flow: 1.0, spiral: 1.0, echo: 0.0, solid: 0, skin: 0, tilt: 0 },
  // the crossing gone: spiral bands alone
  spiral: { shape: 0.0, cross: 0.0, rounding: 0.0, tone: 0.0, polar: 1.0, scale: 8.0, aspect: 24.0, fall: 0.0, mass: 0.0, swell: 1.0, flow: 1.0, spiral: 1.0, echo: 0.0, solid: 0, skin: 0, tilt: 0 },
  // the spiral unwound and flat: concentric triangles
  prism: { shape: 2.0, cross: 0.0, rounding: 0.0, tone: 0.0, polar: 0.0, scale: 8.0, aspect: 24.0, fall: 0.0, mass: 0.0, swell: 1.0, flow: 0.0, spiral: 0.0, echo: 0.0, solid: 0, skin: 0, tilt: 0 },
  // the triangles again, a little denser, the two beating in moire
  echo: { shape: 2.0, cross: 0.0, rounding: 0.0, tone: 0.0, polar: 0.0, scale: 8.0, aspect: 24.0, fall: 0.0, mass: 0.0, swell: 1.0, flow: 0.0, spiral: 0.0, echo: 1.0, solid: 0, skin: 0, tilt: 0 },
};

/** One parameter easing over `from` to `to` of a hand-off's t (0 to 1). */
export type Slice = { param: PoseField; from: number; to: number };

/**
 * What each hand-off changes, in order, over which stretch of t. The slices
 * never overlap, so one parameter is mid-change at any t, and a parameter that
 * differs between the two poses has exactly one slice. The hand-off's shader
 * says the same in `P.<param> = mix(A.<param>, B.<param>, ramp(t, from, to))`
 * lines, and a test holds the two equal. Some slices are short because what
 * they change cannot be seen at that point (shape in a screen of dots, fall
 * with no bodies drawn).
 */
export const slices: Readonly<Record<string, readonly Slice[]>> = {
  "rings>grid": [
    { param: "mass", from: 0, to: 0.3 },
    { param: "shape", from: 0.3, to: 0.65 },
    { param: "cross", from: 0.65, to: 1 },
  ],
  "grid>orbit": [
    { param: "rounding", from: 0, to: 0.5 },
    { param: "tone", from: 0.5, to: 1 },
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
    { param: "fall", from: 0.85, to: 1 },
  ],
  "tunnel>drift": [
    { param: "tone", from: 0, to: 0.3 },
    { param: "fall", from: 0.3, to: 0.32 },
    { param: "spiral", from: 0.32, to: 1 },
  ],
  "drift>coil": [{ param: "rounding", from: 0, to: 1 }],
  "coil>spiral": [{ param: "cross", from: 0, to: 1 }],
  "spiral>prism": [
    { param: "spiral", from: 0, to: 0.33 },
    { param: "polar", from: 0.33, to: 0.85 },
    { param: "flow", from: 0.85, to: 0.87 },
    { param: "shape", from: 0.87, to: 1 },
  ],
  "prism>echo": [{ param: "echo", from: 0, to: 1 }],
  "echo>rings": [
    { param: "echo", from: 0, to: 0.45 },
    { param: "shape", from: 0.45, to: 0.8 },
    { param: "mass", from: 0.8, to: 1 },
  ],
};
