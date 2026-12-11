// Echo's two sets of triangles beating in moire, seen through moving water. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, swell, flow, spiral, echo, solid, skin, tilt, persp, twirl, wobble, kaleido,
// inks, inkBy, border, slide, travel, morph, arcs, glide
const Pose POSE_TIDE = Pose(2.0, 0.0, 0.0, 0.0, 0.0, 8.0, 24.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);

float field_tide(vec2 p0, Side s) {
  return figure(p0, POSE_TIDE, s);
}
