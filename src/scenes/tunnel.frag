// A chequered tunnel falling away from the viewer. The chapter where
// the colour splits.

// How far the text block bends the frame, in frame units.
const float PULL_TUNNEL = 0.15;

vec2 tunnel_bend(vec2 p, Side s) {
  return p + s.pull * PULL_TUNNEL;
}

// Rings of the tunnel to each unit of depth, and its depth's own clock (a second's worth of depth).
const float TUNNEL_RINGS = 1.5;
const float TUNNEL_DEPTH0 = 0.45;
const float TUNNEL_RATE = 0.9;

// How far down the tunnel a bent point is: 1/r, falling with time.
float tunnel_depth(float r) {
  return TUNNEL_DEPTH0 / r + uTime * TUNNEL_RATE;
}

// The paper at the mouth: the ink is eaten back a pixel or two near the
// centre, where the cells are a few pixels across, so the board thins to
// nothing there. `open` 0 is the tunnel's own, 1 none.
float tunnel_mouth(float r, float open) {
  float closed = 1.0 - smoothstep(0.04, 0.3, r);
  return -2.5 * pixelSize() * closed * closed * (1.0 - open);
}

// The angle round the tunnel, in bands (12 turns), and how fast it changes
// across a pixel.
float tunnel_around(vec2 p, Side s, float depth, out float width) {
  float a = atan(p.y, p.x) / TAU;
  float spin = depth * 0.35 * s.local;
  float around = a * 12.0 + spin;
  // atan jumps by a whole turn on the left axis, which would make fwidth huge
  // there. The same angle measured from the other way round jumps on the right
  // axis instead, and 12 turns of it is a whole number of bands, so the
  // smaller of the two widths is right everywhere.
  float around2 = atan(-p.y, -p.x) / TAU * 12.0 + spin;
  width = min(max(fwidth(around), 1e-5), max(fwidth(around2), 1e-5));
  return around;
}

// The tunnel at a bent point, as a hand-off may set it: `depth` is how far
// down it the point is (for the angular bands' spin) and `ringPhase` the phase
// of its rings (1 apart; the tunnel's own is depth * TUNNEL_RINGS). Each set
// of bands may be lifted, `ringLift` and `bandLift`, in frame units: raised
// above the largest a band's field runs (about 0.05 for the rings, up to 0.4
// for the angular bands far out) it fills its paper, so the rings alone
// gone leaves the wedges, and both gone leaves solid ink; lowered to 0, it is
// the tunnel's own. The mouth is thinned by `open` (1 is no thinning).
float tunnel_fieldWith(vec2 p, Side s, float depth, float ringPhase, float ringLift, float bandLift, float open) {
  float r = max(length(p), 1e-3);
  float aw;
  float around = tunnel_around(p, s, depth, aw);
  float sx = liftBand(fStripes(ringPhase, 0.5), ringLift, 0.06);
  float sy = liftBand(fStripesW(around, 0.5, aw), bandLift, 0.45);
  return fCheck(sx, sy) + tunnel_mouth(r, open);
}

// The tunnel at a bent point: its depth bands, nudged `shift` down the tunnel
// and its angular bands lifted by `bandLift`, with the mouth thinned by `open`.
float tunnel_field(vec2 p, Side s, float shift, float bandLift, float open) {
  float depth = tunnel_depth(max(length(p), 1e-3)) + shift;
  return tunnel_fieldWith(p, s, depth, depth * TUNNEL_RINGS, 0.0, bandLift, open);
}

float field_tunnel(vec2 p0, Side s) {
  return tunnel_field(tunnel_bend(p0, s), s, 0.0, 0.0, 0.0);
}
