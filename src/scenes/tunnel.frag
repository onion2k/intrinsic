// The screen of dots wrapped into a tunnel falling away from the viewer, and
// the same bodies falling inward along it, smaller as they go. The chapter
// where the colour splits. A field, no main().

// sides, cross, rounding, tone, polar, scale, aspect, fall, mass, swell, flow
const Pose POSE_TUNNEL = Pose(64.0, 0.5, 1.0, 1.0, 1.0, 8.0, 24.0, 1.0, 0.0, 1.0, 1.0);

float field_tunnel(vec2 p0, Side s) {
  return figure(p0 + s.pull * PULL, POSE_TUNNEL, s);
}
