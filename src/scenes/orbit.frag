// Discs in orbit about a centre, each flipping what it passes over, so the
// figure keeps rewriting itself.
// How far the text block bends the frame, in frame units.
const float PULL = 0.18;

void main() {
  vec2 p = frameCoord() + wordsPull() * PULL;
  float ink = fill(length(p) - 0.14 - 0.02 * (1.0 - uBeatPhase));
  float tone = 0.0;
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float a = uTime * (0.25 + 0.07 * fi) * (mod(fi, 2.0) * 2.0 - 1.0) + fi * 2.4 + uSeed * TAU;
    float radius = 0.22 + 0.13 * fi * (0.6 + 0.4 * uLocal);
    vec2 c = radius * vec2(cos(a), sin(a));
    float disc = fill(length(p - c) - (0.1 + 0.08 * hash11(fi)));
    ink = flip(ink, disc);
    tone += disc * fi / 7.0;
  }
  emit(ink, tone);
}
