// The end of a hold's program: one chapter's field. FIELD is replaced by the scene's function
// name. Nothing is mixed at a hold. Red is the ink, green which of the tone's inks, blue the
// border. No words are drawn over the picture: the chapter is named in the header band
// (index.html), since 2026-12-12.
void main() {
  Side a = Side(uLocalA, uSeedA);
  float f = FIELD(frameCoord(), a);
  outColor = vec4(clamp(fill(f), 0.0, 1.0), gInk, clamp(fill(f) - fill(f - gEdge), 0.0, 1.0), 0.0);
}
