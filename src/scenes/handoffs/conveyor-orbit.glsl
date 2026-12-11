// conveyor > orbit: the cells settle into squares, stop, round into dots and lose their colours. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_CONVEYOR;
  Pose B = POSE_ORBIT;
  Pose P = A;
  P.morph = mix(A.morph, B.morph, ramp(t, 0.0, 0.3));
  P.travel = mix(A.travel, B.travel, ramp(t, 0.3, 0.55));
  P.rounding = mix(A.rounding, B.rounding, ramp(t, 0.55, 0.8));
  P.inks = mix(A.inks, B.inks, ramp(t, 0.8, 0.97));
  P.inkBy = mix(A.inkBy, B.inkBy, ramp(t, 0.97, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
