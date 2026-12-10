// Round concentric bands, bent towards a mass that wanders and slides them
// outward, with the mass's own disc flipping what lies under it: the figure
// at its plainest pose. The opening and closing chapter.
// This file is the pose and what the scene adds of its own (the mass, which
// the figure draws from `mass`). A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, fall, mass, swell, flow, spiral, echo, solid, skin, tilt
const Pose POSE_RINGS = Pose(0.0, 0.0, 0.0, 0.0, 0.0, 8.0, 24.0, 0.0, 1.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);

float field_rings(vec2 p0, Side s) {
  return figure(p0 + s.pull * PULL, POSE_RINGS, s);
}
