// The torus turned face-on, down its axis, and the screen closed into bands: round its tube
// they are concentric rings, bunching where the tube curves away, and off it the flat
// figure's rings carry on, so the torus is read as its own slices. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, swell, flow, spiral, echo, solid, skin, tilt, persp, twirl, wobble, kaleido,
// inks, inkBy, border, slide, travel, morph, arcs, glide
const Pose POSE_SLICE = Pose(0.0, 0.0, 0.0, 0.0, 0.0, 8.0, 24.0, 1.0, 0.0, 0.0, 0.0, 1.0, 1.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);

float field_slice(vec2 p0, Side s) {
  return figure(p0, POSE_SLICE, s);
}
