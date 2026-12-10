// grid > orbit (lattice > orbit), the halftone device: the board stays put as
// a screen of dots, and the dots' sizes come to draw the next picture.
//   0 to 0.25    each cell rounds from a square to a dot, as the screen stops turning
//   0.1 to 0.5   the screen grows finer, so that the orbit's discs span several cells
//   0.45 to 0.7  each dot's size comes to follow the orbit picture where it stands:
//                dots inside a disc swell and merge into it
//   0.6 to 0.85  and those outside shrink away
//   0.8 to 1     the screen's grading sharpens to nothing, and the discs' edges are the orbit's own
// The cells are the board's own (a chequerboard's ink cells are every other
// cell of a screen with a dot in each), so at t = 0 the screen is the board.
// Nothing is mixed: at t = 1 every dot that is to be ink is a whole cell and the
// rest are none, the sizes following the orbit field at the pixel itself, with
// no grading left, so the figure is the orbit's.

const float CELL = 2.0;       // screen cells to a band of the board
const float FINER = 1.8;      // how much finer the screen grows

float stage(vec2 p, float t) {
  return ramp(t, 0.15, 0.8);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  float rounding = ramp(t, 0.0, 0.25);
  float finer = ramp(t, 0.1, 0.5);
  // Dots that are to swell begin first and those that are to shrink go a little later, so the screen is
  // never half emptied before the discs have begun to fill.
  float swell = ramp(t, 0.45, 0.7);
  float shrink = ramp(t, 0.6, 0.85);
  float sharpen = ramp(t, 0.8, 1.0);

  vec2 p = p0 + mix(a.pull * PULL_GRID, b.pull * PULL_ORBIT, ramp(t, 0.3, 1.0));

  // The screen's turn is the board's, slowed to a stop as the cells round: its rate eased
  // to nothing, so it holds the angle it had by the end of that.
  float turn = GRID_TURN_RATE * (uTime - rounding * (uTime - uClock0)) + a.seed;
  // The screen's scale grows finer the same way at every point (a continuous zoom of the
  // board's picture, each cell keeping its place in it), in steps of equal ratio.
  float scale = GRID_SCALE * pow(FINER, finer);
  vec2 q = grid_qWith(p, a, 1.0, turn, scale);
  vec2 u = CELL * q + 0.5;

  // Whether the board had ink in this cell (a chessboard), and the orbit picture at the pixel,
  // seen through a grading as wide as a cell and then as wide as a pixel.
  vec2 cell = floor(u);
  float inked = 1.0 - mod(abs(cell.x + cell.y), 2.0);
  float value = orbit_field(p0 + b.pull * PULL_ORBIT, b, 0.0);
  float grading = mix(1.2 / (CELL * GRID_SCALE * FINER), 0.5 * pixelSize(), sharpen);
  // A dot that fills its cell is 0.5; one that overflows to merge with its neighbours is 0.72.
  float target = 0.72 * smoothstep(-grading, grading, value);
  float size = mix(0.5 * inked, target, target > 0.5 * inked ? swell : shrink);

  return bound(fHalftone(u, size, rounding));
}
