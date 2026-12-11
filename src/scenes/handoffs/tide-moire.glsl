// tide > moire: the water stills, the colour goes, and the second set of triangles begins to glide. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_TIDE;
  Pose B = POSE_MOIRE;
  Pose P = A;
  P.wobble = mix(A.wobble, B.wobble, ramp(t, 0.0, 0.5));
  P.inks = mix(A.inks, B.inks, ramp(t, 0.5, 0.7));
  P.glide = mix(A.glide, B.glide, ramp(t, 0.7, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
