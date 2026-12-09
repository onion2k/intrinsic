// A chequered tunnel falling away from the viewer. The chapter where
// colour first arrives.
void main() {
  vec2 p = frameCoord();
  float r = max(length(p), 1e-3);
  float a = atan(p.y, p.x) / TAU;
  float depth = 0.45 / r + uTime * 0.9;
  float around = a * 12.0 + depth * 0.35 * uLocal;
  float sx = stripes(depth * 1.5, 0.5) * 2.0 - 1.0;
  float sy = stripes(around, 0.5) * 2.0 - 1.0;
  float ink = (0.5 + 0.5 * sx * sy) * smoothstep(0.04, 0.3, r);
  emit(ink, depth * 0.12);
}
