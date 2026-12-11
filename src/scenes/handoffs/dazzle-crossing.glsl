// dazzle > crossing: the second board glides off its centre, and each board takes its own ink. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_DAZZLE;
  Pose B = POSE_CROSSING;
  Pose P = A;
  P.inkBy = mix(A.inkBy, B.inkBy, ramp(t, 0.0, 0.05));
  P.glide = mix(A.glide, B.glide, ramp(t, 0.05, 0.5));
  P.inks = mix(A.inks, B.inks, ramp(t, 0.5, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
