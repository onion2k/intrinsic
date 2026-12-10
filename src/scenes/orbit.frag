// The board's cells made dots, and the dots' sizes following the bodies that
// orbit the centre: where a body is, the dots swell and run together into it,
// and where two overlap they flip. The bodies are drawn by the screen, not
// over it. A field, no main().

// shape, cross, rounding, tone, polar, scale, aspect, fall, mass, swell, flow, spiral, echo, solid, skin, tilt
const Pose POSE_ORBIT = Pose(1.0, 0.5, 1.0, 1.0, 0.0, 8.0, 24.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);

float field_orbit(vec2 p0, Side s) {
  return figure(p0 + s.pull * PULL, POSE_ORBIT, s);
}
