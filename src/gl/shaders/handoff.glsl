// The end of a hand-off's program: handoff() drawn in one pass, and nothing over it: the words
// are the window alone, which opens on arrival at a hold. At t = 0 this is chapter A's hold, at
// t = 1 chapter B's.
void main() {
  vec2 p = frameCoord();
  Side a = Side(uLocalA, uSeedA);
  Side b = Side(uLocalB, uSeedB);
  float f = handoff(p, a, b, uT);
  // As at a hold: the ink, which ink, the border, and no line.
  outColor = vec4(clamp(fill(f), 0.0, 1.0), gInk, clamp(fill(f) - fill(f - gEdge), 0.0, 1.0), 0.0);
}
