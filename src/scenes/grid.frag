// A chequerboard swelling around a sphere that is not there, after
// Vasarely's Vega pieces.
// How far the text block bends the frame, in frame units.
const float PULL = 0.35;

void main() {
  vec2 p = frameCoord() + wordsPull() * PULL;
  float r = length(p);
  float swell = 1.0 + (0.6 + 1.4 * uLocal) * exp(-r * r * 2.2);
  vec2 q = rot(0.08 * uTime + uSeed) * (p / swell) * 5.0;
  float sx = stripes(q.x, 0.5) * 2.0 - 1.0;
  float sy = stripes(q.y, 0.5) * 2.0 - 1.0;
  emit(0.5 + 0.5 * sx * sy, r * 0.4 + 0.1 * uTime);
}
