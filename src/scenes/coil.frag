// The dots closed into a chequerboard of spiral cells, turning. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, fall, mass, swell, flow, spiral, echo, solid, skin, tilt
const Pose POSE_COIL = Pose(0.0, 0.5, 0.0, 0.0, 1.0, 8.0, 24.0, 0.0, 0.0, 1.0, 1.0, 1.0, 0.0, 0.0, 0.0, 0.0);

float field_coil(vec2 p0, Side s) {
  return figure(p0 + s.pull * PULL, POSE_COIL, s);
}
