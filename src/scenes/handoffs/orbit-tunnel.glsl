// orbit > tunnel (orbit > turn): the screen of dots wraps about the centre into a tunnel (the
// coordinates themselves turn), then it starts to flow, and then the bodies fall inward along it. The short first
// slice is the distance measure, which a screen of dots does not use. The table is in
// src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_ORBIT;
  Pose B = POSE_TUNNEL;
  Pose P = A;
  P.sides = mix(A.sides, B.sides, ramp(t, 0.0, 0.05));
  P.flow = mix(A.flow, B.flow, ramp(t, 0.05, 0.08));
  P.polar = mix(A.polar, B.polar, ramp(t, 0.08, 0.7));
  P.fall = mix(A.fall, B.fall, ramp(t, 0.7, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0 + s.pull * PULL, P, s);
}
