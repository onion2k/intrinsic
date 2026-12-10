// coil > spiral: the board's crossing set narrows to nothing, leaving the arms: a spiral.
// Each slice is the only thing changing while it runs, so each end is exactly its chapter's own
// picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_COIL;
  Pose B = POSE_SPIRAL;
  Pose P = A;
  P.cross = mix(A.cross, B.cross, ramp(t, 0.0, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0 + s.pull * PULL, P, s);
}
