// A chequered tunnel falling away from the viewer. The chapter where
// the colour splits.
// How far the text block bends the frame, in frame units.
const float PULL = 0.15;

void main() {
  vec2 p = frameCoord() + wordsPull() * PULL;
  float r = max(length(p), 1e-3);
  float a = atan(p.y, p.x) / TAU;
  float depth = 0.45 / r + uTime * 0.9;
  float spin = depth * 0.35 * uLocal;
  float around = a * 12.0 + spin;
  // atan jumps by a whole turn on the left axis, which would make fwidth huge
  // there. The same angle measured from the other way round jumps on the right
  // axis instead, and 12 turns of it is a whole number of bands, so the
  // smaller of the two widths is right everywhere.
  float around2 = atan(-p.y, -p.x) / TAU * 12.0 + spin;
  float aw = min(max(fwidth(around), 1e-5), max(fwidth(around2), 1e-5));
  float sx = stripes(depth * 1.5, 0.5) * 2.0 - 1.0;
  float sy = stripesAA(around, 0.5, aw) * 2.0 - 1.0;
  float ink = (0.5 + 0.5 * sx * sy) * smoothstep(0.04, 0.3, r);
  emit(ink, depth * 0.12);
}
