// A chequerboard swelling around a sphere that is not there, after
// Vasarely's Vega pieces.

// How far the text block bends the frame, in frame units.
const float PULL_GRID = 0.35;

vec2 grid_bend(vec2 p, Side s) {
  return p + s.pull * PULL_GRID;
}

// How much the board swells at a bent point, `amount` 1 as the scene has it, 0 flat.
float grid_swellBy(vec2 p, float local, float amount) {
  float r = length(p);
  return 1.0 + amount * (0.6 + 1.4 * local) * exp(-r * r * 2.2);
}

float grid_swell(vec2 p, Side s) {
  return grid_swellBy(p, s.local, 1.0);
}

// The board's turn: slowly, at 0.08 of a radian a second from a seeded angle.
const float GRID_TURN_RATE = 0.08;

float grid_turn(Side s) {
  return GRID_TURN_RATE * uTime + s.seed;
}

// Bands across the board are 1 apart in its own coordinates, 5 to the frame unit.
const float GRID_SCALE = 5.0;

// The board's own coordinates at a bent point, with its swell, its turn (an
// angle in radians) and its scale as a hand-off may set them. A turn of a
// quarter circle leaves a chequerboard as it was.
vec2 grid_qWith(vec2 p, Side s, float swellAmount, float turn, float scale) {
  return rot(turn) * (p / grid_swellBy(p, s.local, swellAmount)) * scale;
}

// The board's own coordinates at a bent point: cells half a unit wide.
vec2 grid_q(vec2 p, Side s) {
  return grid_qWith(p, s, 1.0, grid_turn(s), GRID_SCALE);
}

float field_grid(vec2 p0, Side s) {
  return fChecker(grid_q(grid_bend(p0, s), s));
}
