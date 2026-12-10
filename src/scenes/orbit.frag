// Discs in orbit about a centre, each flipping what it passes over, so the
// figure keeps rewriting itself.

// How far the text block bends the frame, in frame units.
const float PULL_ORBIT = 0.18;

vec2 orbit_bend(vec2 p, Side s) {
  return p + s.pull * PULL_ORBIT;
}

float orbit_centreRadius() {
  return 0.14 + 0.02 * (1.0 - uBeatPhase);
}

// Where orbiting disc i is, how far from the centre it runs (before `shrink`
// takes it inwards, 0 to 1), and its radius.
vec2 orbit_pos(int i, Side s, float shrink) {
  float fi = float(i);
  float a = uTime * (0.25 + 0.07 * fi) * (mod(fi, 2.0) * 2.0 - 1.0) + fi * 2.4 + s.seed * TAU;
  float radius = (0.22 + 0.13 * fi * (0.6 + 0.4 * s.local)) * (1.0 - shrink);
  return radius * vec2(cos(a), sin(a));
}

float orbit_size(int i, Side s) {
  return 0.1 + 0.08 * hash11(float(i), s.seed);
}

// The figure at a bent point, with the orbiting discs drawn in by `shrink`
// (0 as the scene has them, 1 all at the centre) and their sizes scaled by
// `grow` (1 as they are, 0 gone, leaving the centre disc).
float orbit_fieldWith(vec2 p, Side s, float shrink, float grow) {
  float f = fDisc(p, vec2(0.0), orbit_centreRadius());
  for (int i = 0; i < 7; i++) {
    f = fXor(f, fDisc(p, orbit_pos(i, s, shrink), orbit_size(i, s) * grow));
  }
  return f;
}

float orbit_field(vec2 p, Side s, float shrink) {
  return orbit_fieldWith(p, s, shrink, 1.0);
}

float field_orbit(vec2 p0, Side s) {
  return orbit_field(orbit_bend(p0, s), s, 0.0);
}
