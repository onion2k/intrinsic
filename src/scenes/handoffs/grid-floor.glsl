// grid > floor: the board tips over into a floor and a ceiling running to a horizon. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_GRID;
  Pose B = POSE_FLOOR;
  Pose P = A;
  P.persp = mix(A.persp, B.persp, ramp(t, 0.0, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
