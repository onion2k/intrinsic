// whirl > dazzle: the whirlpool unwinds, then the board's squares come again over it, a little denser, as hairlines that thicken. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_WHIRL;
  Pose B = POSE_DAZZLE;
  Pose P = A;
  P.twirl = mix(A.twirl, B.twirl, ramp(t, 0.0, 0.5));
  P.inks = mix(A.inks, B.inks, ramp(t, 0.5, 0.58));
  P.inkBy = mix(A.inkBy, B.inkBy, ramp(t, 0.58, 0.6));
  P.echo = mix(A.echo, B.echo, ramp(t, 0.6, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
