// rings > grid (arrival > lattice): the one figure, a parameter at a time. The mass lets go
// (the bands settle, its disc closes), the round bands square off, then the crossing bands
// cut them into the board. Each slice is the only thing changing while it runs, so each end
// is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_RINGS;
  Pose B = POSE_GRID;
  Pose P = A;
  P.mass = mix(A.mass, B.mass, ramp(t, 0.0, 0.3));
  P.shape = mix(A.shape, B.shape, ramp(t, 0.3, 0.65));
  P.cross = mix(A.cross, B.cross, ramp(t, 0.65, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0 + s.pull * PULL, P, s);
}
