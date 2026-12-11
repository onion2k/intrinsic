// lagoon > spiral: the ripple stills, then the crossing bands thin away, leaving the spiral bands. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_LAGOON;
  Pose B = POSE_SPIRAL;
  Pose P = A;
  P.inks = mix(A.inks, B.inks, ramp(t, 0.0, 0.12));
  P.inkBy = mix(A.inkBy, B.inkBy, ramp(t, 0.12, 0.15));
  P.wobble = mix(A.wobble, B.wobble, ramp(t, 0.15, 0.45));
  P.cross = mix(A.cross, B.cross, ramp(t, 0.45, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
