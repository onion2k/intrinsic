// tunnel > drift (turn > drift): the wave lets go of the screen (its dots fall back to the
// plain board of dots), then the dots lean into arms
// as the tunnel's angle gains its depth.
// Each slice is the only thing changing while it runs, so each end is exactly its chapter's own
// picture. The table is in src/scenes/poses.ts, held equal by a test.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  Pose A = POSE_TUNNEL;
  Pose B = POSE_DRIFT;
  Pose P = A;
  P.tone = mix(A.tone, B.tone, ramp(t, 0.0, 0.3));
  P.spiral = mix(A.spiral, B.spiral, ramp(t, 0.32, 1.0));
  Side s = sideBetween(a, b, t);
  return figure(p0, P, s);
}
