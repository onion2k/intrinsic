// echo > rings (echo > rest): the second set thins away, the triangles round off through
// squares into rings, then the mass takes hold of them again.
// Each slice is the only thing changing while it runs, so each end is exactly its chapter's own
// picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_ECHO;
  Pose B = POSE_RINGS;
  Pose P = A;
  P.echo = mix(A.echo, B.echo, ramp(t, 0.0, 0.45));
  P.shape = mix(A.shape, B.shape, ramp(t, 0.45, 0.8));
  P.mass = mix(A.mass, B.mass, ramp(t, 0.8, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0 + s.pull * PULL, P, s);
}
