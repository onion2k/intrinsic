// dazzle > orbit: the second set of squares thins away, the board's cells round into dots, then the dots' sizes come to follow the wave. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_DAZZLE;
  Pose B = POSE_ORBIT;
  Pose P = A;
  P.echo = mix(A.echo, B.echo, ramp(t, 0.0, 0.3));
  P.rounding = mix(A.rounding, B.rounding, ramp(t, 0.3, 0.65));
  P.tone = mix(A.tone, B.tone, ramp(t, 0.65, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
