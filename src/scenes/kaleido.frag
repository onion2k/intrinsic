// Turn's tunnel of dots folded into six mirrored wedges: a kaleidoscope, its arms
// meeting at the mirrors. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, swell, flow, spiral, echo, solid, skin, tilt, persp, twirl, wobble, kaleido,
// inks, inkBy, border, slide, travel, morph, arcs, glide
const Pose POSE_KALEIDO = Pose(0.0, 0.5, 1.0, 1.0, 1.0, 8.0, 24.0, 1.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.6, 0.0, 0.0, 0.0, 0.0, 0.0);

float field_kaleido(vec2 p0, Side s) {
  return figure(p0, POSE_KALEIDO, s);
}
