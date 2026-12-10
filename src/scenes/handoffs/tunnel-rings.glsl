// tunnel > rings (turn > rest): the dots stop following the bodies, fuse into squares, the
// angular cuts close and leave the depth rings, depth relaxes to distance, and the mass returns.
// The short second slice is the bodies' fall, which no dot is drawn to show by then. The table
// is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_TUNNEL;
  Pose B = POSE_RINGS;
  Pose P = A;
  P.tone = mix(A.tone, B.tone, ramp(t, 0.0, 0.09));
  P.fall = mix(A.fall, B.fall, ramp(t, 0.09, 0.11));
  P.rounding = mix(A.rounding, B.rounding, ramp(t, 0.11, 0.22));
  P.cross = mix(A.cross, B.cross, ramp(t, 0.22, 0.33));
  P.polar = mix(A.polar, B.polar, ramp(t, 0.33, 0.87));
  P.flow = mix(A.flow, B.flow, ramp(t, 0.87, 0.9));
  P.mass = mix(A.mass, B.mass, ramp(t, 0.9, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0 + s.pull * PULL, P, s);
}
