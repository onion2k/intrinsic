// The tunnel of dots with the bodies gone, the dots twisting into spiral arms. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, fall, mass, swell, flow, spiral, echo, solid, skin, tilt
const Pose POSE_DRIFT = Pose(0.0, 0.5, 1.0, 0.0, 1.0, 8.0, 24.0, 0.0, 0.0, 1.0, 1.0, 1.0, 0.0, 0.0, 0.0, 0.0);

float field_drift(vec2 p0, Side s) {
  return figure(p0 + s.pull * PULL, POSE_DRIFT, s);
}
