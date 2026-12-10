// orbit > shade (orbit > shade): the dots' sizes come to follow a lit torus in place of the bodies. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_ORBIT;
  Pose B = POSE_SHADE;
  Pose P = A;
  P.solid = mix(A.solid, B.solid, ramp(t, 0.0, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0 + s.pull * PULL, P, s);
}
