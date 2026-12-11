// vortex > prism: the whirlpool unwinds, the arms straighten, the tunnel unwraps flat, and the rings take corners. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_VORTEX;
  Pose B = POSE_PRISM;
  Pose P = A;
  P.inks = mix(A.inks, B.inks, ramp(t, 0.0, 0.08));
  P.inkBy = mix(A.inkBy, B.inkBy, ramp(t, 0.08, 0.1));
  P.twirl = mix(A.twirl, B.twirl, ramp(t, 0.1, 0.2));
  P.spiral = mix(A.spiral, B.spiral, ramp(t, 0.2, 0.5));
  P.polar = mix(A.polar, B.polar, ramp(t, 0.5, 0.88));
  P.flow = mix(A.flow, B.flow, ramp(t, 0.88, 0.9));
  P.shape = mix(A.shape, B.shape, ramp(t, 0.9, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
