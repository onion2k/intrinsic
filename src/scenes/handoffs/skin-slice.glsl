// skin > slice (skin > slice): the shaded dots give way to a board on the torus, which turns face-on, then the board closes into bands: its slices. The board first, because face-on and lit every dot swells into one white ring; the square measure kept until the cells are bands, because the screen's board is the square figure's, not the round one's. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_SKIN;
  Pose B = POSE_SLICE;
  Pose P = A;
  P.tone = mix(A.tone, B.tone, ramp(t, 0.0, 0.25));
  P.tilt = mix(A.tilt, B.tilt, ramp(t, 0.25, 0.65));
  P.rounding = mix(A.rounding, B.rounding, ramp(t, 0.65, 0.75));
  P.shape = mix(A.shape, B.shape, ramp(t, 0.75, 0.88));
  P.cross = mix(A.cross, B.cross, ramp(t, 0.88, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0 + s.pull * PULL, P, s);
}
