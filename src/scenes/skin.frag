// The shaded torus's screen lying on its surface: the dots ride round the ring in perspective,
// still sized by its light, and come back off it flat outside. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, swell, flow, spiral, echo, solid, skin, tilt, persp, twirl, wobble, kaleido,
// inks, inkBy, border, slide, travel, morph, arcs, glide
const Pose POSE_SKIN = Pose(1.0, 0.5, 1.0, 1.0, 0.0, 8.0, 24.0, 1.0, 0.0, 0.0, 0.0, 1.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);

float field_skin(vec2 p0, Side s) {
  return figure(p0, POSE_SKIN, s);
}
