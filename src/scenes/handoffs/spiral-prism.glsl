// spiral > prism: the arms unwind (the crossing set grows across them into a board, then the
// board gives way to the tunnel's rings), the tunnel unwraps into flat rings, its flow is
// stilled where nothing flat shows it, and the rings square off and close into triangles.
// Each slice is the only thing changing while it runs, so each end is exactly its chapter's own
// picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_SPIRAL;
  Pose B = POSE_PRISM;
  Pose P = A;
  P.spiral = mix(A.spiral, B.spiral, ramp(t, 0.0, 0.33));
  P.polar = mix(A.polar, B.polar, ramp(t, 0.33, 0.85));
  P.flow = mix(A.flow, B.flow, ramp(t, 0.85, 0.87));
  P.shape = mix(A.shape, B.shape, ramp(t, 0.87, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0 + s.pull * PULL, P, s);
}
