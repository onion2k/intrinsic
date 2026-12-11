// floor > whirl: the floor stands up flat again, then the board winds into a whirlpool. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_FLOOR;
  Pose B = POSE_WHIRL;
  Pose P = A;
  P.persp = mix(A.persp, B.persp, ramp(t, 0.0, 0.4));
  P.inkBy = mix(A.inkBy, B.inkBy, ramp(t, 0.4, 0.41));
  P.inks = mix(A.inks, B.inks, ramp(t, 0.41, 0.47));
  P.twirl = mix(A.twirl, B.twirl, ramp(t, 0.47, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
