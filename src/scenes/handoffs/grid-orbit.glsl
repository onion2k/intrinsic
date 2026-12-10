// grid > orbit (lattice > orbit): the board's cells round into dots, and then the dots' sizes
// come to follow the bodies. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_GRID;
  Pose B = POSE_ORBIT;
  Pose P = A;
  P.rounding = mix(A.rounding, B.rounding, ramp(t, 0.0, 0.5));
  P.tone = mix(A.tone, B.tone, ramp(t, 0.5, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0 + s.pull * PULL, P, s);
}
