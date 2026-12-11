// kaleido > drift: the wedges open out again, the wave lets go of the dots, then the dots lean into arms. Each slice is the only thing changing while it runs, so each
// end is exactly its chapter's own picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_KALEIDO;
  Pose B = POSE_DRIFT;
  Pose P = A;
  P.border = mix(A.border, B.border, ramp(t, 0.0, 0.1));
  P.kaleido = mix(A.kaleido, B.kaleido, ramp(t, 0.1, 0.35));
  P.tone = mix(A.tone, B.tone, ramp(t, 0.35, 0.5));
  P.spiral = mix(A.spiral, B.spiral, ramp(t, 0.5, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
