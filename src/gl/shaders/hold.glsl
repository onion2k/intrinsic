// The end of a hold's program: one chapter's field. FIELD is replaced by the scene's function
// name. Nothing is mixed at a hold. Red is the ink, green which of the tone's inks, blue the
// border, alpha the line round the window's letters, which compose draws in the words' own
// colour. On arrival the window opens: the picture is seen only through the heading's big
// letters, each edged in paper with a line in the words' colour round it, so the letters read
// where the picture inside them is black; as the window closes the picture is whole, and there
// are no other words.
void main() {
  Side a = Side(uLocalA, uSeedA);
  float f = FIELD(frameCoord(), a);
  float clear = mix(1.0, bigLetters(uWordsA) * (1.0 - letterEdge(uWordsA)), uWindow);
  float ink = fill(f) * clear;
  float border = (fill(f) - fill(f - gEdge)) * clear;
  float line = letterLine(uWordsA) * uWindow;
  // The line flipped into the ink, so a measure of the drawing sees the letters.
  outColor = vec4(clamp(flip(ink, line), 0.0, 1.0), gInk, clamp(border, 0.0, 1.0), line);
}
