// The end of a hold's program: one chapter's field, under its words. FIELD
// is replaced by the scene's function name. Nothing is mixed at a hold.
// Red is the ink (the glyphs flipped into it, so a measure of the drawing sees
// the words), green which of the tone's inks, blue the border, alpha the glyphs,
// which compose draws in the words' own colour. On arrival the window opens:
// the picture is seen only through the heading's big letters, and the block of
// words comes in as it closes.
void main() {
  Side a = Side(uLocalA, uSeedA);
  float f = FIELD(frameCoord(), a);
  float words = 1.0 - uWindow;
  float clear = (1.0 - halo(uWordsA) * words) * mix(1.0, bigLetters(uWordsA), uWindow);
  float ink = fill(f) * clear;
  float border = (fill(f) - fill(f - gEdge)) * clear;
  float glyph = glyphs(uWordsA) * words;
  outColor = vec4(clamp(flip(ink, glyph), 0.0, 1.0), gInk, clamp(border, 0.0, 1.0), glyph);
}
