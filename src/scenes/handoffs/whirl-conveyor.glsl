// whirl > conveyor: the whirlpool unwinds into the board, its squares grow and shrink on a wave into a screen of cells, which are carried off on the diagonal and begin to change shape. The inks stay, three chosen by cell. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_WHIRL;
  Pose B = POSE_CONVEYOR;
  Pose P = A;
  P.twirl = mix(A.twirl, B.twirl, ramp(t, 0.0, 0.45));
  P.tone = mix(A.tone, B.tone, ramp(t, 0.45, 0.65));
  P.travel = mix(A.travel, B.travel, ramp(t, 0.65, 0.8));
  P.morph = mix(A.morph, B.morph, ramp(t, 0.8, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
