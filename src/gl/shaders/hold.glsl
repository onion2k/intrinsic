// The end of a hold's program: one chapter's field, under its words. FIELD
// is replaced by the scene's function name. Nothing is mixed at a hold.
void main() {
  Side a = Side(uLocalA, uSeedA, wordsPull(uWordsA));
  float ink = fill(FIELD(frameCoord(), a)) * (1.0 - halo(uWordsA));
  outColor = vec4(clamp(flip(ink, glyphs(uWordsA)), 0.0, 1.0), 0.0, 0.0, 1.0);
}
