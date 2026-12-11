// The spiral unwound and flattened into concentric triangles, standing still. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, swell, flow, spiral, echo, solid, skin, tilt, persp, twirl, wobble, kaleido,
// inks, inkBy, border, slide, travel, morph, arcs, glide
const Pose POSE_PRISM = Pose(2.0, 0.0, 0.0, 0.0, 0.0, 8.0, 24.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);

float field_prism(vec2 p0, Side s) {
  return figure(p0, POSE_PRISM, s);
}
