// The triangles again, a little denser, the two beating in fringes of moire. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, swell, flow, spiral, echo, solid, skin, tilt, persp, twirl, wobble, kaleido,
// inks, inkBy, border, slide, travel, morph, arcs, glide
const Pose POSE_ECHO = Pose(2.0, 0.0, 0.0, 0.0, 0.0, 8.0, 24.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);

float field_echo(vec2 p0, Side s) {
  return figure(p0, POSE_ECHO, s);
}
