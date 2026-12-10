// The end of a hand-off's program: handoff() drawn in one pass, under both
// chapters' words melted by the hand-off's own staging, stage(p, t). At
// t = 0 every part of this is chapter A's hold, and at t = 1 chapter B's.
void main() {
  vec2 p = frameCoord();
  Side a = Side(uLocalA, uSeedA, wordsPull(uWordsA));
  Side b = Side(uLocalB, uSeedB, wordsPull(uWordsB));
  float s = stage(p, uT);
  float haloMix = mix(halo(uWordsA), halo(uWordsB), s);
  float ink = fill(handoff(p, a, b, uT)) * (1.0 - haloMix);
  outColor = vec4(clamp(flip(ink, meltGlyphs(uWordsA, uWordsB, s)), 0.0, 1.0), 0.0, 0.0, 1.0);
}
