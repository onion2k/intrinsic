// The end of a hand-off's program: handoff() drawn in one pass, under both
// chapters' words melted by the hand-off's own staging, stage(p, t), and carried
// from one's place towards the other's (uDrift). At
// t = 0 every part of this is chapter A's hold, and at t = 1 chapter B's.
void main() {
  vec2 p = frameCoord();
  Side a = Side(uLocalA, uSeedA);
  Side b = Side(uLocalB, uSeedB);
  float s = stage(p, uT);
  // The words travel as they melt: A's block leaves along the drift, B's arrives along it from
  // behind, eased so neither starts or stops with a jolt, and each is still at its own end.
  float go = smoothstep(0.0, 1.0, s);
  vec2 shiftA = uDrift * go, shiftB = -uDrift * (1.0 - go);
  float haloMix = mix(halo(uWordsA, shiftA), halo(uWordsB, shiftB), s);
  float ink = fill(handoff(p, a, b, uT)) * (1.0 - haloMix);
  outColor = vec4(clamp(flip(ink, meltGlyphs(uWordsA, uWordsB, s, shiftA, shiftB)), 0.0, 1.0), 0.0, 0.0, 1.0);
}
