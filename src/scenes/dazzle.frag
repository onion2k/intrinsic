// The lattice with its concentric squares drawn again a little denser and flipped
// over it, so the board shimmers into dazzle fringes. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, swell, flow, spiral, echo, solid, skin, tilt, persp, twirl, wobble, kaleido,
// inks, inkBy, border, slide, travel, morph, arcs, glide
const Pose POSE_DAZZLE = Pose(1.0, 0.5, 0.0, 0.0, 0.0, 8.0, 24.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);

float field_dazzle(vec2 p0, Side s) {
  return figure(p0, POSE_DAZZLE, s);
}
