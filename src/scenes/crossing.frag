// The dazzle with its second board gliding to and fro across the first, each in its own ink. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, swell, flow, spiral, echo, solid, skin, tilt, persp, twirl, wobble, kaleido,
// inks, inkBy, border, slide, travel, morph, arcs, glide
const Pose POSE_CROSSING = Pose(1.0, 0.5, 0.0, 0.0, 0.0, 8.0, 24.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 3.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0);

float field_crossing(vec2 p0, Side s) {
  return figure(p0, POSE_CROSSING, s);
}
