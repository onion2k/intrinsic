// The five scenes' poses, as numbers: the figure in src/gl/shaders/prelude.glsl
// drawn at each. The shader files (src/scenes/<scene>.frag) hold the same
// numbers as `const Pose POSE_<SCENE>`, and a test holds the two equal, so a
// hand-off table written in TypeScript can be checked against what is drawn.
// The fields are the figure's, in the order the shader's struct has them.

export const poseFields = ["sides", "cross", "rounding", "tone", "polar", "scale", "aspect", "fall", "mass", "swell", "flow"] as const;
export type PoseField = (typeof poseFields)[number];
export type Pose = Readonly<Record<PoseField, number>>;

/** The pose of each scene, by scene id. */
export const poses: Readonly<Record<string, Pose>> = {
  // round concentric bands, bent by the mass, which breathes them
  rings: { sides: 64, cross: 0, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, fall: 0, mass: 1, swell: 1, flow: 0 },
  // concentric squares cut across into a chequerboard, swelling
  grid: { sides: 4, cross: 0.5, rounding: 0, tone: 0, polar: 0, scale: 8, aspect: 24, fall: 0, mass: 0, swell: 1, flow: 0 },
  // the cells made dots, sized by the orbiting bodies
  orbit: { sides: 4, cross: 0.5, rounding: 1, tone: 1, polar: 0, scale: 8, aspect: 24, fall: 0, mass: 0, swell: 1, flow: 0 },
  // the same screen wrapped into a tunnel, the bodies falling along it
  tunnel: { sides: 64, cross: 0.5, rounding: 1, tone: 1, polar: 1, scale: 8, aspect: 24, fall: 1, mass: 0, swell: 1, flow: 1 },
};

/** One parameter easing over `from` to `to` of a hand-off's t (0 to 1). */
export type Slice = { param: PoseField; from: number; to: number };

/**
 * What each hand-off changes, in order, over which stretch of t. The slices
 * never overlap, so one parameter is mid-change at any t, and a parameter that
 * differs between the two poses has exactly one slice. The hand-off's shader
 * says the same in `P.<param> = mix(A.<param>, B.<param>, ramp(t, from, to))`
 * lines, and a test holds the two equal. Some slices are short because what
 * they change cannot be seen at that point (sides in a screen of dots, fall
 * with no bodies drawn).
 */
export const slices: Readonly<Record<string, readonly Slice[]>> = {
  "rings>grid": [
    { param: "mass", from: 0, to: 0.3 },
    { param: "sides", from: 0.3, to: 0.65 },
    { param: "cross", from: 0.65, to: 1 },
  ],
  "grid>orbit": [
    { param: "rounding", from: 0, to: 0.5 },
    { param: "tone", from: 0.5, to: 1 },
  ],
  "orbit>tunnel": [
    { param: "sides", from: 0, to: 0.05 },
    { param: "flow", from: 0.05, to: 0.08 },
    { param: "polar", from: 0.08, to: 0.7 },
    { param: "fall", from: 0.7, to: 1 },
  ],
  "tunnel>rings": [
    { param: "tone", from: 0, to: 0.09 },
    { param: "fall", from: 0.09, to: 0.11 },
    { param: "rounding", from: 0.11, to: 0.22 },
    { param: "cross", from: 0.22, to: 0.33 },
    { param: "polar", from: 0.33, to: 0.87 },
    { param: "flow", from: 0.87, to: 0.9 },
    { param: "mass", from: 0.9, to: 1 },
  ],
};
