// The screen of dots wrapped into a tunnel falling away from the viewer, and
// orbit's wave wrapped with it: three spiral arms of big dots running down it.
// The chapter where the colour splits. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, swell, flow, spiral, echo, solid, skin, tilt, persp, twirl, wobble, kaleido,
// inks, inkBy, border, slide, travel, morph, arcs, glide
const Pose POSE_TUNNEL = Pose(0.0, 0.5, 1.0, 1.0, 1.0, 8.0, 24.0, 1.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);

float field_tunnel(vec2 p0, Side s) {
  return figure(p0, POSE_TUNNEL, s);
}
