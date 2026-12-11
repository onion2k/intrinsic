// shift > weave: the crossing bands go, and the rows bend into quarter arcs that wind from tile to tile. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_SHIFT;
  Pose B = POSE_WEAVE;
  Pose P = A;
  P.cross = mix(A.cross, B.cross, ramp(t, 0.0, 0.3));
  P.arcs = mix(A.arcs, B.arcs, ramp(t, 0.3, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
