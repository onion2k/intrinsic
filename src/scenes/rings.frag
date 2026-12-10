// Concentric rings pulled out of true by a moving mass, which flips what
// lies under it. The opening and closing figure. A field, no main(): the
// renderer's program for a hold or a hand-off calls field_rings().

// How far the text block bends the frame, in frame units.
const float PULL_RINGS = 0.35;

vec2 rings_bend(vec2 p, Side s) {
  return p + s.pull * PULL_RINGS;
}

vec2 rings_mass(Side s) {
  return 0.45 * vec2(cos(uTime * 0.37 + s.seed * TAU), sin(uTime * 0.29));
}

// How far the mass bends the rings at distance r from it: the bands lean in.
float rings_gravity(float r, float local) {
  return 0.35 / (r + 0.3) * (1.0 + 3.0 * local);
}

// The bands slide outward at 0.6 of a band a second.
const float RINGS_SCROLL = 0.6;

// The ring phase for a distance measure d from the centre (round or not),
// in units where the bands are 1 apart, bent in by the mass at distance r
// from it. `gravity` and `scroll` are 1 as the scene has them; a hand-off
// eases either to 0 (and `scrollShift` takes up the clock, see converge()).
float rings_phaseOf(float d, float r, float local, float gravity, float scroll, float scrollShift) {
  return d - gravity * rings_gravity(r, local) - scroll * RINGS_SCROLL * uTime + scrollShift;
}

float rings_phase(float d, float r, Side s) {
  return rings_phaseOf(d * 7.0, r, s.local, 1.0, 1.0, 0.0);
}

float rings_pulse() {
  return 0.03 * (1.0 - uBeatPhase);
}

// The mass's disc at `mass`, closed by `shrink` (0 as the scene has it, 1 gone
// altogether: by then its radius is below nothing, which fXor() leaves out,
// where a disc of radius 0 would still be a dot).
float rings_disc(vec2 p, vec2 mass, float shrink) {
  return fDisc(p, mass, (0.22 + rings_pulse()) * (1.0 - shrink) - 0.6 * shrink * shrink * shrink);
}

float field_rings(vec2 p0, Side s) {
  vec2 p = rings_bend(p0, s);
  vec2 mass = rings_mass(s);
  float r = length(p - mass);
  float x = rings_phase(length(p), r, s);
  return fXor(fStripes(x, 0.5), rings_disc(p, mass, 0.0));
}
