// moire > rings: the glide stops, the second set thins away, and the triangles round into rings. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_MOIRE;
  Pose B = POSE_RINGS;
  Pose P = A;
  P.glide = mix(A.glide, B.glide, ramp(t, 0.0, 0.2));
  P.echo = mix(A.echo, B.echo, ramp(t, 0.2, 0.55));
  P.shape = mix(A.shape, B.shape, ramp(t, 0.55, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
