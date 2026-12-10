// slice > tunnel (slice > turn): the face-on torus's rings become the tunnel's, then the board, the dots and the bodies come back. The crossing bands come before the dots: a screen at rounding 0 is the board, and the bands with no crossing set are not. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_SLICE;
  Pose B = POSE_TUNNEL;
  Pose P = A;
  P.flow = mix(A.flow, B.flow, ramp(t, 0.0, 0.03));
  P.polar = mix(A.polar, B.polar, ramp(t, 0.03, 0.3));
  P.skin = mix(A.skin, B.skin, ramp(t, 0.3, 0.5));
  P.solid = mix(A.solid, B.solid, ramp(t, 0.5, 0.52));
  P.tilt = mix(A.tilt, B.tilt, ramp(t, 0.52, 0.54));
  P.cross = mix(A.cross, B.cross, ramp(t, 0.54, 0.62));
  P.rounding = mix(A.rounding, B.rounding, ramp(t, 0.62, 0.72));
  P.tone = mix(A.tone, B.tone, ramp(t, 0.72, 0.85));
  P.fall = mix(A.fall, B.fall, ramp(t, 0.85, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0 + s.pull * PULL, P, s);
}
