// tunnel > kaleido: the tunnel folds into six mirrored wedges. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_TUNNEL;
  Pose B = POSE_KALEIDO;
  Pose P = A;
  P.kaleido = mix(A.kaleido, B.kaleido, ramp(t, 0.0, 0.75));
  P.border = mix(A.border, B.border, ramp(t, 0.75, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
