// The spiral bands wound again into a whirlpool, their arms bending tighter
// towards the centre. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, swell, flow, spiral, echo, solid, skin, tilt, persp, twirl, wobble, kaleido,
// inks, inkBy, border, slide, travel, morph, arcs, glide
const Pose POSE_VORTEX = Pose(0.0, 0.0, 0.0, 0.0, 1.0, 8.0, 24.0, 1.0, 1.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.35, 0.0, 0.0, 1.0, 2.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);

float field_vortex(vec2 p0, Side s) {
  return figure(p0, POSE_VORTEX, s);
}
