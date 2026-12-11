// The lattice laid flat as a floor below the eye and a ceiling above, meeting at a
// horizon across the middle and spinning slowly, after the chequered floors of the
// demoscene. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, swell, flow, spiral, echo, solid, skin, tilt, persp, twirl, wobble, kaleido,
// inks, inkBy, border, slide, travel, morph, arcs, glide
const Pose POSE_FLOOR = Pose(1.0, 0.5, 0.0, 0.0, 0.0, 8.0, 24.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);

float field_floor(vec2 p0, Side s) {
  return figure(p0, POSE_FLOOR, s);
}
