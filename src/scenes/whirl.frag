// The lattice wound into a whirlpool: the turn grows towards the centre, so the
// chequers spiral down into it, breathing a little. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, swell, flow, spiral, echo, solid, skin, tilt, persp, twirl, wobble, kaleido,
// inks, inkBy, border, slide, travel, morph, arcs, glide
const Pose POSE_WHIRL = Pose(1.0, 0.5, 0.0, 0.0, 0.0, 8.0, 24.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);

float field_whirl(vec2 p0, Side s) {
  return figure(p0, POSE_WHIRL, s);
}
