// The rings squared off and cut across into cells: a centred board of
// concentric squares, turning slowly and swelling around the weight at its
// centre, after Vasarely's Vega pieces. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, swell, flow, spiral, echo, solid, skin, tilt, persp, twirl, wobble, kaleido,
// inks, inkBy, border, slide, travel, morph, arcs, glide
const Pose POSE_GRID = Pose(1.0, 0.5, 0.0, 0.0, 0.0, 8.0, 24.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);

float field_grid(vec2 p0, Side s) {
  return figure(p0, POSE_GRID, s);
}
