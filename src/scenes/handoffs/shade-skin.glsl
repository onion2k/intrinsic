// shade > skin (shade > skin): the screen's cells come to lie on the torus they were shading. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_SHADE;
  Pose B = POSE_SKIN;
  Pose P = A;
  P.skin = mix(A.skin, B.skin, ramp(t, 0.0, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0 + s.pull * PULL, P, s);
}
