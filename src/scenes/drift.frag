// The tunnel of dots with the wave gone, the dots twisting into spiral arms. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, swell, flow, spiral, echo, solid, skin, tilt, persp, twirl, wobble, kaleido,
// inks, inkBy, border, slide, travel, morph, arcs, glide
const Pose POSE_DRIFT = Pose(0.0, 0.5, 1.0, 0.0, 1.0, 8.0, 24.0, 1.0, 1.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);

float field_drift(vec2 p0, Side s) {
  return figure(p0, POSE_DRIFT, s);
}
