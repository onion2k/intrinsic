// Concentric rings pulled out of true by a moving mass, which flips what
// lies under it. The opening and closing figure.
// How far the text block bends the frame, in frame units.
const float PULL = 0.35;

void main() {
  vec2 p = frameCoord() + wordsPull() * PULL;
  float t = uTime;
  vec2 mass = 0.45 * vec2(cos(t * 0.37 + uSeed * TAU), sin(t * 0.29));
  float r = length(p - mass);
  float pull = 0.35 / (r + 0.3);
  float x = length(p) * 7.0 - pull * (1.0 + 3.0 * uLocal) - t * 0.6;
  float ink = stripes(x, 0.5);
  float pulse = 0.03 * (1.0 - uBeatPhase);
  ink = flip(ink, fill(r - 0.22 - pulse));
  emit(ink, x * 0.08);
}
