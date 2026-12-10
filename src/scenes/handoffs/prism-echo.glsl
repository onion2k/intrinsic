// prism > echo: a second set of triangles, a little denser, comes in as hairlines and thickens,
// beating against the first in fringes.
// Each slice is the only thing changing while it runs, so each end is exactly its chapter's own
// picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_PRISM;
  Pose B = POSE_ECHO;
  Pose P = A;
  P.echo = mix(A.echo, B.echo, ramp(t, 0.0, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0 + s.pull * PULL, P, s);
}
