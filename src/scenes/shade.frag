// Orbit's dot screen with the bodies gone, the dots' sizes drawing a torus lit from the upper
// left and turning slowly: a solid read out of a flat screen, as a halftone in print. A field,
// no main().

// shape, cross, rounding, tone, polar, scale, aspect, fall, mass, swell, flow, spiral, echo, solid, skin, tilt
const Pose POSE_SHADE = Pose(1.0, 0.5, 1.0, 1.0, 0.0, 8.0, 24.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0);

float field_shade(vec2 p0, Side s) {
  return figure(p0 + s.pull * PULL, POSE_SHADE, s);
}
