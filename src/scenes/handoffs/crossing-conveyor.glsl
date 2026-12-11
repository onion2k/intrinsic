// crossing > conveyor: the second board goes, the bands break into a screen of cells, which are carried off on the diagonal and begin to change shape. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_CROSSING;
  Pose B = POSE_CONVEYOR;
  Pose P = A;
  P.glide = mix(A.glide, B.glide, ramp(t, 0.0, 0.15));
  P.echo = mix(A.echo, B.echo, ramp(t, 0.15, 0.4));
  P.inkBy = mix(A.inkBy, B.inkBy, ramp(t, 0.4, 0.45));
  P.tone = mix(A.tone, B.tone, ramp(t, 0.45, 0.65));
  P.travel = mix(A.travel, B.travel, ramp(t, 0.65, 0.8));
  P.morph = mix(A.morph, B.morph, ramp(t, 0.8, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
