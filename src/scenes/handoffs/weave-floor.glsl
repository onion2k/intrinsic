// weave > floor: the arcs straighten, the board is cut across again and stops sliding, and lies down as a floor. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_WEAVE;
  Pose B = POSE_FLOOR;
  Pose P = A;
  P.arcs = mix(A.arcs, B.arcs, ramp(t, 0.0, 0.4));
  P.cross = mix(A.cross, B.cross, ramp(t, 0.4, 0.48));
  P.slide = mix(A.slide, B.slide, ramp(t, 0.48, 0.56));
  P.inks = mix(A.inks, B.inks, ramp(t, 0.56, 0.62));
  P.persp = mix(A.persp, B.persp, ramp(t, 0.62, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
