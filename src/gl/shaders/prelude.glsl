#version 300 es
// Put before every scene program. A scene is a signed field, `float
// field_<scene>(vec2 p, Side s)`: above 0 is ink, in frame units (a unit is
// half the short side), so two fields may be mixed and the result is still a
// shape. fill() turns a field into ink (0 paper, 1 ink) with an
// anti-aliased edge, and the program's main() (generated, see
// hold.glsl and handoff.glsl) writes it to red; the compose pass turns it
// into paper and ink, so no scene chooses a colour.
precision highp float;

uniform vec2 uResolution;
uniform float uTime;      // the ambient clock, seconds: position never adds to it
uniform float uClock0;    // the clock when the move began, seconds: see figure()
uniform float uBeatPhase; // 0 on the beat

// The chapters of this draw. A hold uses A alone; a hand-off, A (the chapter
// it leaves) and B (the one it reaches), with t through the hand-off.
uniform float uLocalA;    // 0..1 through the chapter
uniform float uSeedA;     // 0..1, per chapter
uniform float uLocalB;
uniform float uSeedB;
uniform float uT;         // 0..1 through the hand-off

out vec4 outColor;

const float TAU = 6.28318530718;

// What a scene needs of one chapter, so two chapters can be drawn in one pass.
struct Side {
  float local; // 0..1 through the chapter
  float seed;  // 0..1, per chapter
};

// Centred coordinates in which the short side of the screen runs -1..1.
vec2 frameCoord() {
  return (gl_FragCoord.xy * 2.0 - uResolution) / min(uResolution.x, uResolution.y);
}

// The size of a pixel in frame units.
float pixelSize() {
  return 2.0 / min(uResolution.x, uResolution.y);
}

// ---- fields: signed, positive is ink, roughly in frame units ----

// Ink (0..1) from a field, anti-aliased over one pixel. The width is never
// 0: where a field is flat, smoothstep(0, 0, d) is undefined and some
// drivers return NaN, which shows as hairlines.
float fill(float f) {
  float w = max(fwidth(f), 1e-5);
  return smoothstep(-w, w, f);
}

// Repeating bands along a phase, each `width` of a period wide and centred
// on the whole numbers, as a field in frame units: `dphase` is the change of
// the phase across one pixel (never 0, as with fill()). A width above 1
// fills the frame, which makes the bands vanish from fCheck().
float fStripesW(float phase, float width, float dphase) {
  float dist = 0.5 - abs(fract(phase) - 0.5);
  return (width * 0.5 - dist) * pixelSize() / max(dphase, 1e-5);
}

float fStripes(float phase, float width) {
  return fStripesW(phase, width, max(fwidth(phase), 1e-5));
}

// Ink where either field is.
float fUnion(float a, float b) { return max(a, b); }

// Ink where exactly one of the two is: where one shape crosses another, it flips.
float fXor(float a, float b) {
  return max(min(a, -b), min(-a, b));
}

// A chequerboard from the two sets of bands crossing: ink where both bands
// or neither are (a is bands along x, b along y, each as from fStripes).
float fCheck(float a, float b) {
  return fXor(a, -b);
}

// A disc of radius r at c.
float fDisc(vec2 p, vec2 c, float r) {
  return r - length(p - c);
}

// A box of half-size b with corners rounded by r (r up to the smaller half-size), centred on the origin.
float fRoundBox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return r - (length(max(d, 0.0)) + min(max(d.x, d.y), 0.0));
}

// A slow ease from 0 at `a` to 1 at `b`.
float ramp(float x, float a, float b) {
  return smoothstep(a, b, x);
}

// A field held to a few pixels either side of its edge, so that fields mixed
// or combined are alike in size, whatever slope each began with: mixing a
// steep one with a shallow one is what leaves thin broken strands.
float bound(float f) {
  return clamp(f, -0.08, 0.08);
}

// ---- distance measures and screens, for a hand-off to turn one figure into another ----

// The distance measure of a regular polygon with `sides` sides (a whole
// number, 3 or more) pointing along +x: its iso-lines are nested polygons, so
// a figure built on it (rings, say) is concentric triangles, squares or
// pentagons, and the same bands are circles as the sides run to many. Four
// sides is max(|x|, |y|), the square.
float fNgon(vec2 p, float sides) {
  float a = atan(p.y, p.x);
  float seg = TAU / sides;
  return length(p) * cos(floor(0.5 + a / seg) * seg - a);
}

// A halftone screen over unit cells of q: a box of half-size `size` (0 draws
// nothing, 0.5 fills the cell) at each cell's centre, its corners rounded by
// `roundness` (0 square, 1 a dot), as a field in frame units. The caller sets
// `size` from whatever value it reads at the cell, and `perPixel` is how far q
// runs across one pixel (a caller whose q jumps, as an angle does, says so).
float fHalftone(vec2 q, float size, float roundness, float perPixel) {
  vec2 c = fract(q) - 0.5;
  float h = max(size, 0.0);
  float d = fRoundBox(c, vec2(h), min(roundness, 1.0) * h);
  // A box of no size is nothing at all, where fRoundBox is 0 at its centre point.
  return (d - step(size, 0.0)) * pixelSize() / max(perPixel, 1e-5);
}

mat2 rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float hash11(float n, float seed) {
  return fract(sin(n * 127.1 + seed * 311.7) * 43758.5453);
}

// ---- the figure: every chapter is this one picture at its own pose ----
//
// The five scenes are not five pictures but one, posed five ways, so that each
// is a small step from its neighbours and a hand-off is the pose moving one
// parameter at a time. A scene's file is its pose (a constant, held equal to
// src/scenes/poses.ts by a test). Two things are shared by every
// chapter so that they read the same in each, and never start again at a
// hand-off: the slow turn and the beat's pulse.

struct Pose {
  float shape;    // the measure of distance: 0 round, 1 square, 2 triangle, evenly between
  float cross;    // the crossing bands' duty: 0 none, 0.5 cuts the bands into a board
  float rounding; // cells from square (0) to dots (1); above 0 the figure is a screen of cells
  float tone;     // the dots' sizes follow the wave: 0 not at all, 1 fully
  float polar;    // the coordinates, flat (0) to log-polar (1): a tunnel
  float scale;    // bands to the frame unit (the tunnel's radial density is a sixth of it)
  float aspect;   // the angular bands round a turn, in the tunnel
  float swell;    // the board swelling round its centre
  float flow;     // the tunnel flowing at the clock (1) or standing at where it was when the move began (0)
  float spiral;   // the angle gaining depth, so a tunnel's cells lean into arms: 0 none, 1 clear arms
  float echo;     // the bands again, a little denser, flipped over the first's in moire: 0 absent
  float solid;    // the dots' sizes follow a lit, turning torus in place of the wave: 0 not at all, 1 fully
  float skin;     // the screen's cells lie on the torus's surface: 0 flat, 1 wrapped round it
  float tilt;     // the torus seen three-quarter (0) or face-on, down its axis (1)
  float persp;    // the plane laid as a floor and a ceiling running to a horizon: 0 flat, 1 fully
  float twirl;    // the plane wound into a whirlpool about the centre: 0 none, 1 fully
  float wobble;   // the plane under a moving ripple, as through water: 0 none, 1 fully
  float kaleido;  // the plane folded into six mirrored wedges: 0 none, 1 fully
  float inks;     // how far the figure's ink is chosen by what it draws (inkBy), from the tone's first: 0 one ink
  float inkBy;    // what chooses the ink: 0 rows (three in turn), 1 cells, 2 the halves of each band, 3 the echo's set; mixed between
  float border;   // a border in the tone's edge colour inside every shape's edge: 0 none, 1 its full width
  float slide;    // alternate rows of the plane sliding left and right: 0 still, 1 a row a few seconds
  float travel;   // the whole plane carried on a diagonal, as on a conveyor: 0 still, 1 fully
  float morph;    // each cell's shape following a wave across the board, round to square to diamond: 0 none
  float arcs;     // the board's measure becoming quarter arcs in each cell, flipping, a truchet: 0 none
  float glide;    // the echo's centre gliding to and fro, so its set slides over the first: 0 still
};

const float TURN_RATE = 0.08;       // radians a second
const float CELL = 2.0;             // screen cells to a band

float pulse() {
  return 0.025 * (1.0 - uBeatPhase);
}

// The slow turn, from a seeded angle, the same for every chapter.
float figureTurn(Side s) {
  return TURN_RATE * uTime + s.seed;
}

// The wave the dots' sizes follow (tone): crests of big dots travelling through the screen, read
// at each cell's centre (`qc`, the cell's own coordinates) so a dot is one size. Flat it is a
// broad sweep crossing the screen on the diagonal; wrapped into the tunnel (polar) the crests
// lean round its angle into three spiral arms running down it. They swell a little on the beat.
const float WAVE_LEN = 3.0;   // bands from crest to crest
const float WAVE_RATE = 0.25; // crests a second

float waveAt(vec2 qc, float polar) {
  float flatM = dot(qc, vec2(0.7071));
  // Three arms round the tunnel: its angle runs `aspect` (24) bands round, and 24 x 0.375 is
  // three crests, a whole number, so the arms meet across the angle's seam.
  float deepM = qc.x + 0.375 * qc.y;
  float c = cos(TAU * (mix(flatM, deepM, polar) / WAVE_LEN - uTime * WAVE_RATE));
  return smoothstep(-0.3, 0.9, c);
}

// The tunnel: depth runs in cells of the screen, an e-fold of radius being `aspect` over
// a turn of them, so a cell is as tall as it is wide at every radius (a screen wrapped
// round the centre). It flows outward at this many cells a second.
const float TUNNEL_RATE = 0.5;
// Whole bands added to the depth, so that where the rings relax from the tunnel's spacing to
// the flat one they sweep the fewest bands (the two agree near a radius of 0.6). A whole number
// of bands, so the cells' checker is the same.
const float TUNNEL_SHIFT = 7.0;
// The inked rims of the face-on torus: half their width, and how far their middle sits out from
// the torus's edge (towards the cover's half cell, 0.031, which is where the rings crowd most).
const float RIM_HALF = 0.026;
const float RIM_OUT = 0.012;
// Cells of angle the tunnel's angle gains for each cell of depth at spiral 1: the arms' lean.
const float SPIRAL_K = 1.5;
// The triangle's measure runs from the corners, so its bands are scaled to be about as dense
// along an edge as the square's.
const float TRI_SCALE = 1.0;
// The echo is the figure again about the same centre, a little denser, so the two beat in
// fringes shaped like the figure (a moire). A second centre instead was tried: a triangle's
// bands are straight, so two centres beat in flat wedges with hard seams, not fringes. The
// ratio breathes slowly, so the fringes travel.
const float ECHO_RATIO = 1.12;
const float ECHO_BEAT = 0.03;
const float ECHO_RATE = 0.4;

// The torus: a ring TORUS_R from the centre, its tube TORUS_TUBE thick, in frame units. Seen
// straight on (orthographic) and ray-marched, it gives each pixel its light, the coordinates of
// its surface in bands, and how near the pixel's ray came to it (the cover), so the screen can
// shade it, lie on it, and come back off it with no hard edge.
const float TORUS_R = 0.55;
const float TORUS_TUBE = 0.25;
// Radians off face-on at tilt 0: a three-quarter view, the hole still open.
const float TORUS_TILT = 1.05;
// Cells round the ring and round the tube: even counts, so a cell's ink every other cell meets
// itself across the seam, and about the flat screen's size on the surface (a cell is a
// sixteenth of a frame unit: 2 pi 0.55 / 56 and 2 pi 0.25 / 24 are within a few percent).
const float TORUS_U = 56.0;
const float TORUS_V = 24.0;
// Radians a second it turns about its own axis: the surface's cells ride round the ring.
const float TORUS_SPIN = 0.12;
// The light, from the upper left and in front (rays run into the screen, +z).
const vec3 TORUS_LIGHT = vec3(-0.45, 0.55, -0.7);

struct Torus {
  float light; // 0 off it, its lit share on it (never quite 0: a shadow is still the torus)
  vec2 q;      // the surface's coordinates in bands, the seam behind the ring
  vec2 q2;     // the same with the seams opposite, for an honest fwidth
  float cover; // 1 on it, to 0 over half a cell outside its edge
};

// The torus as it stands at a point of the frame. `turn` is the figure's slow turn, so the
// torus turns with the screen, and `tilt` its pose.
Torus torusAt(vec2 ps, float turn, float tilt) {
  vec2 pp = rot(turn) * ps;
  float a = TORUS_TILT * (1.0 - tilt);
  float c = cos(a), sn = sin(a);
  // The view's ray, taken into the torus's own frame (its axis z).
  vec3 ro = vec3(pp.x, c * pp.y - 3.0 * sn, -sn * pp.y - 3.0 * c);
  vec3 rd = vec3(0.0, sn, c);
  float t = 0.0, best = 1e9;
  vec3 at = ro;
  bool hit = false;
  for (int i = 0; i < 40; i++) {
    vec3 x = ro + rd * t;
    float d = length(vec2(length(x.xy) - TORUS_R, x.z)) - TORUS_TUBE;
    if (d < best) {
      best = d;
      at = x;
    }
    if (d < 1e-4) {
      hit = true;
      break;
    }
    t += d;
    if (t > 6.0) break;
  }
  float ring = length(at.xy) - TORUS_R;
  float spin = uTime * TORUS_SPIN;
  float u = atan(at.y, at.x) + spin, v = atan(at.z, ring);
  float u2 = atan(-at.y, -at.x) + spin, v2 = atan(-at.z, -ring);
  vec2 cells = vec2(TORUS_U, TORUS_V) / (TAU * CELL);
  vec3 n = normalize(vec3(at.xy - TORUS_R * normalize(at.xy), at.z));
  vec3 nw = vec3(rot(-turn) * vec2(n.x, c * n.y + sn * n.z), -sn * n.y + c * n.z);
  float lit = max(dot(nw, normalize(TORUS_LIGHT)), 0.0);
  float cell = 1.0 / (CELL * 8.0);
  return Torus(hit ? 0.15 + 0.85 * lit : 0.0, vec2(u, v) * cells, vec2(u2, v2) * cells, hit ? 1.0 : 1.0 - smoothstep(0.0, 0.5 * cell, best));
}

// The distance measure of the flat figure at `fq`: round to square as the shape runs 0 to 1
// (sq), and from square to triangle as it runs 1 to 2 (tri). The shape was a count of sides
// (64 round, 4 square, 3 triangle); eased evenly, that spent all but a sixtieth of a hand-off
// between round and square and made the triangle in a jump.
float flatMeasure(vec2 fq, float sq, float tri) {
  float m = mix(length(fq), fNgon(fq, 4.0), sq);
  return mix(m, TRI_SCALE * fNgon(fq, 3.0), tri);
}

// Bands along `phase` (changing by `dphase` across a pixel) cut by a crossing set along `across`
// (by `dacross`) whose duty is `gap`: the board. The crossing bands leave a gap (a share of the
// period) of 1.04 less their width, so a width over 1 leaves none. A gap under a pixel and a half
// cannot be drawn: it breaks into dashes and shimmers as it moves. So a gap is drawn at least
// that wide, and where it is narrower the plain bands are let back in by as much (k), so it fades
// in as a line instead of flickering.
float board(float phase, float dphase, float across, float dacross, float gap) {
  float gapMin = min(1.5 * dacross, 0.5);
  float k = gap > 0.0 ? clamp(gap / gapMin, 0.0, 1.0) : 0.0;
  float plain = fCheck(fStripesW(phase, 0.5, dphase), fStripesW(across, 1.04, dacross));
  float f = fCheck(fStripesW(phase, 0.5, dphase), fStripesW(across, gap > 0.0 ? 1.0 - max(gap, gapMin) : 1.04, dacross));
  float edge = pixelSize();
  return f + (1.0 - k) * (clamp(plain, -edge, edge) - clamp(f, -edge, edge));
}

// The four warps of the plane, each mixed into the position by its own amount, so a hand-off
// moves the plane and never blends two pictures: the kaleidoscope's fold, the whirlpool, the
// ripple, then the floor. Each is the identity at 0.
const float KALEIDO_WEDGES = 6.0;
const float KALEIDO_REACH = 2.0;   // past the corner of any screen, in frame units, so kaleido 1 folds all of it
const float KALEIDO_RING = 0.3;    // the width of the ring the fold spreads by
const float TWIRL_TURNS = 1.1;     // turns the whirlpool winds at its centre, at twirl 1
const float TWIRL_REACH = 1.4;     // how fast the winding dies away with the radius
const float WOBBLE_SIZE = 0.05;    // the ripple's height, in frame units
const float WOBBLE_WAVES = 7.0;    // its waves across a frame unit
const float WOBBLE_RATE = 0.9;     // radians of its phase a second
const float FLOOR_DEPTH = 0.55;    // the floor's distance below the eye: how big its near cells are

// What the figure says besides its field, for the main to store beside the ink: which of the
// tone's inks a point is drawn in (0 the first, 0.5 the second, 1 the third), and how wide a
// border in the tone's edge colour runs inside every shape's edge, in frame units. Set by
// figure(), which a program calls exactly once.
float gInk = 0.0;
float gEdge = 0.0;

// The ink chosen by the four ways (rows, cells, band halves, the echo's set), each way's choice
// weighted by how near inkBy is to it. Between two ways it is a mix of their choices: a colour
// between, never a jump, so a hand-off may change the way at any point.
float chooseInk(float by, float rows, float cells, float halves, float set) {
  vec4 w = max(1.0 - abs(by - vec4(0.0, 1.0, 2.0, 3.0)), 0.0);
  return dot(w, vec4(rows, cells, halves, set));
}

// The tiles' own motions, none of them a turn about the centre. Each moves the figure's flat
// coordinates and not its picture, and each is still at 0.
const float SLIDE_REACH = 1.0;     // how far a row slides either way, in bands (a band is two squares)
const float SLIDE_RATE = 0.45;     // radians of its swing a second
const float TRAVEL_RATE = 0.35;    // bands a second the plane is carried, on the diagonal
const float MORPH_LEN = 5.0;       // cells from crest to crest of the wave a cell's shape follows
const float MORPH_RATE = 0.2;      // crests a second
const float GLIDE_REACH = 0.6;     // how far the echo's centre glides either way, in bands
const float GLIDE_RATE = 0.35;     // radians of its swing a second
const float BORDER_WIDTH = 0.022;  // a border at its full width, in frame units: a few pixels
const float ARC_STRETCH = 1.5;     // the truchet's measure, stretched: its arcs a third of a tile wide

vec2 warpPlane(vec2 ps, Pose P) {
  if (P.kaleido > 0.0) {
    float wedge = TAU / KALEIDO_WEDGES;
    float a = atan(ps.y, ps.x);
    float f = abs(mod(a + 0.5 * wedge, wedge) - 0.5 * wedge);
    // The fold spreads out from the centre as a ring: inside it the plane is folded, outside it
    // is not, and only the ring's narrow width is between. Mixed evenly everywhere, every point
    // half way across a mirror smeared into a torn blob.
    float r = length(ps);
    float reach = P.kaleido * (KALEIDO_REACH + KALEIDO_RING);
    float folded = 1.0 - smoothstep(reach - KALEIDO_RING, reach, r);
    ps = mix(ps, r * vec2(cos(f), sin(f)), folded);
  }
  if (P.twirl > 0.0) {
    float r = length(ps);
    float wind = P.twirl * TWIRL_TURNS * TAU * exp(-TWIRL_REACH * r) * (1.0 + 0.15 * sin(uTime * 0.5));
    ps = rot(wind) * ps;
  }
  if (P.wobble > 0.0) {
    vec2 w = vec2(sin(ps.y * WOBBLE_WAVES * 1.3 + uTime * WOBBLE_RATE), sin(ps.x * WOBBLE_WAVES - uTime * WOBBLE_RATE * 0.8));
    ps += P.wobble * WOBBLE_SIZE * w;
  }
  if (P.persp > 0.0) {
    // A floor below the eye and a ceiling above, meeting at the horizon across the middle: the
    // plane's point seen at ps. Near the horizon its cells are smaller than a pixel, and the
    // figure's floors on fwidth turn them to an even grey.
    float z = FLOOR_DEPTH / max(abs(ps.y), 0.02);
    ps = mix(ps, vec2(ps.x * z, z), P.persp);
  }
  return ps;
}

// ---- The figure, in the steps it is drawn in -------------------------------------------------
// Every chapter is figure() at a pose (src/scenes/poses.ts; docs/figure.md says what each field
// does). It is drawn in steps, each handing its coordinates to the next. A field is only ever
// mixed into coordinates or a measure, never as a blend of two finished pictures, which half way
// has edges everywhere and pops:
//   figurePlane()    the frame's point on the plane: the swell, warpPlane(), the turn, the
//                    scale, the rows' slide and the travel
//   figureWrap()     the plane wrapped about the centre into the tunnel (polar), its flow, the
//                    spiral
//   figureTorus()    the coordinates laid on the torus's surface, where solid or skin ask for it
// then one of
//   figureCells()    a screen: a dot or a square at each cell, sized by the wave or the light
//   figureBands()    bands by the measure (shape), cut by a crossing set (cross) into a board,
//                    bent into arcs, echoed, inked; the floor's horizon and the torus's rims

// The frame's point on the flat plane.
struct Plane {
  vec2 ps;       // the point after the swell and the warps, in frame units
  vec2 flatQ;    // the flat screen's coordinates, in bands: turned, scaled, slid and carried
  float turn;    // the figure's slow turn
  float row;     // the board's row the point is in, before the slide
  vec2 carried;  // how far the travel has carried the plane
  float horizon; // 1 on the floor's horizon, 0 away from it
};

Plane figurePlane(vec2 p, Pose P, Side s) {
  Plane pl;
  // The board's swell around its centre.
  vec2 ps = p / (1.0 + P.swell * (0.6 + 1.4 * s.local) * exp(-dot(p, p) * 2.2));
  // The floor's horizon: its cells there are smaller than a pixel and alias into bars, so the
  // plane fades to paper across it, a dark line where floor and ceiling meet (figureBands()).
  pl.horizon = P.persp * (1.0 - smoothstep(0.02, 0.11, abs(ps.y)));
  ps = warpPlane(ps, P);
  float turn = figureTurn(s);
  vec2 flatQ = rot(turn) * ps * P.scale;
  // The rows, two squares tall and edged where the board's crossing bands are, slide to and fro,
  // each against its neighbours. Bounded and on the clock, so a move never sweeps faster for a
  // film long played.
  float row = floor(flatQ.y + 0.25);
  if (P.slide > 0.0) flatQ.x += P.slide * SLIDE_REACH * (2.0 * mod(row, 2.0) - 1.0) * sin(uTime * SLIDE_RATE);
  // The plane carried on the diagonal. While the travel stands still it stands where the move
  // began (as the tunnel's flow does), and the whole cells travelled before the move began are
  // taken away, so the speed of a move into it never grows with the clock. A whole cell on the
  // diagonal keeps every cell's ink, so the picture at rest is the clock's alone.
  vec2 carried = vec2(0.0);
  if (P.travel > 0.0) {
    float travelTime = uTime - (1.0 - P.travel) * min(uTime - uClock0, 4.5);
    carried = vec2(P.travel * (travelTime * TRAVEL_RATE - floor(uClock0 * TRAVEL_RATE * CELL) / CELL));
    flatQ += carried;
  }
  pl.ps = ps;
  pl.flatQ = flatQ;
  pl.turn = turn;
  pl.row = row;
  pl.carried = carried;
  return pl;
}

// The figure's own coordinates, in bands: the flat screen's, the tunnel's or the torus's.
struct Coords {
  vec2 q;          // the coordinates
  vec2 q2;         // the same with the angle's seam on the opposite side
  vec2 dq;         // their change across a pixel: the smaller of the two, the seamless one
  float bandDepth; // the tunnel's depth, less the whole bands flowed before the move began
  float onSkin;    // how far the coordinates lie on the torus's surface
  float perCell;   // a pixel's size, in the coordinates
  Torus T;         // the torus at the point, where the pose draws one
};

// The flat screen, or the same screen wrapped about the centre into the tunnel (polar), and every
// step between, by mixing the coordinates themselves. A wrap has a seam: the angle is taken two
// ways, with the cut on opposite sides, and the smaller change across a pixel is the true one.
Coords figureWrap(Plane pl, Pose P, Side s) {
  Coords c;
  vec2 ps = pl.ps;
  float rad = max(length(ps), 1e-3);
  // While the flow stands still it stands where the move began; a move is at most a few seconds
  // long, and the bound keeps a stale move clock (a jump of several chapters) from making the
  // easing back to the clock fast.
  float flowTime = uTime - (1.0 - P.flow) * min(uTime - uClock0, 4.5);
  float depth = log(rad) * P.aspect / TAU + TUNNEL_SHIFT - flowTime * TUNNEL_RATE;
  float twist = 0.06 * depth * s.local;
  // The flow grows with the clock without end, and a wrap or an unwrap mixes the depth with the
  // flat screen, so mid-way the bands swept at polar's rate times it: the longer the film had
  // played, the rougher the move (measured: orbit>turn's worst jump rose with each later run).
  // The screen and the bands repeat every whole band (a cell's ink every two cells, which is one
  // band), so the whole bands flowed before the move began are taken away: the same picture
  // wherever the figure rests, and through a move a drift of at most a few bands.
  c.bandDepth = depth + floor(uClock0 * TUNNEL_RATE);
  // The spiral: the angle gains the depth, so a cell (and a band) of the tunnel leans into an arm.
  // The tunnel's depth without its flow: the flow grows with the clock, and through a hand-off
  // the arms move at the spiral's rate times it, so the longer the film had played the faster
  // they whirled (measured: the worst jump rose with each later run). So the arms stand, turning
  // with the figure, and the flowing rings crawl out along them.
  float spin = P.spiral * SPIRAL_K * (log(rad) * P.aspect / TAU + TUNNEL_SHIFT);
  float ang = (atan(ps.y, ps.x) + pl.turn) / TAU * P.aspect + twist + spin;
  float ang2 = (atan(-ps.y, -ps.x) + pl.turn) / TAU * P.aspect + twist + spin;
  c.q = mix(pl.flatQ, vec2(c.bandDepth, ang), P.polar);
  c.q2 = mix(pl.flatQ, vec2(c.bandDepth, ang2), P.polar);
  c.dq = vec2(0.0);
  c.onSkin = 0.0;
  c.perCell = 0.0;
  c.T = Torus(0.0, vec2(0.0), vec2(0.0), 0.0);
  return c;
}

// The torus, only where the pose asks for it: the march is the dearest thing in the figure.
// Its surface's coordinates are mixed into the screen's as the tunnel's are, through its cover,
// so off it the screen stays flat and at its edge the two meet over a couple of cells.
void figureTorus(inout Coords c, Plane pl, Pose P) {
  if (P.solid > 0.0 || P.skin > 0.0) c.T = torusAt(pl.ps, pl.turn, P.tilt);
  // The screen (dots, or square cells) does not slide from flat onto the surface: mixed, a cell
  // is stretched between the two across the whole torus and through its hole. The dots on the
  // torus shrink to nothing (skinDip, in figureCells()), the coordinates change over the tenth
  // of the move where nothing is drawn, and the dots grow back lying on it. The bands mix as
  // before.
  bool screen = P.rounding > 0.0 || P.tone > 0.0;
  c.onSkin = (screen ? smoothstep(0.45, 0.55, P.skin) : P.skin) * c.T.cover;
  c.q = mix(c.q, c.T.q, c.onSkin);
  c.q2 = mix(c.q2, c.T.q2, c.onSkin);
  c.dq = min(max(fwidth(c.q), vec2(1e-5)), max(fwidth(c.q2), vec2(1e-5)));
  c.perCell = max(max(c.dq.x, c.dq.y), 0.1 * P.scale * pixelSize());
}

// A screen: a dot (or a square cell) at each cell's centre, ink on every other cell as in a
// board, its size coming to follow the wave (or the torus's light) where it stands.
float figureCells(Plane pl, Coords c, Pose P) {
  vec2 u = CELL * c.q + 0.5;
  vec2 cell = floor(u);
  float inked = 1.0 - mod(abs(cell.x + cell.y), 2.0);
  float cellFrame = pixelSize() / (CELL * c.perCell);
  // The wave shows only through cells not much bigger than a cell of the flat screen (as the
  // wrap makes them part way): there the dots keep their plain size.
  float shown = 1.0 - smoothstep(2.4, 3.2, cellFrame * CELL * P.scale);
  // The wave is read where the cell stands on the screen, so a carried cell passes through it.
  vec2 standing = cell / CELL - pl.carried;
  float w = waveAt(standing, P.polar);
  float target = mix(0.15, 0.48 + pulse(), w * shown);
  // The torus's light in place of the wave: big dots where it is lit, small in its shadow,
  // smaller off it, so a doughnut stands out of the screen as in print.
  // On the flat screen the light is read at the cell's centre, as a halftone is made: a dot is
  // one size, and the torus's edge falls between dots, never through one. On its skin the
  // cells are the torus's own, so its light at the pixel is the cell's.
  float light = c.T.light;
  if (P.solid > 0.0 && c.onSkin < 1.0) {
    vec2 centre = mix(rot(-pl.turn) * (cell / CELL) / P.scale, pl.ps, P.polar);
    light = mix(torusAt(centre, pl.turn, P.tilt).light, c.T.light, c.onSkin);
  }
  // Off the torus the dots are small; on it they are never as small, even in its shadow, so
  // its whole outline stands out, and they grow with its light.
  float torusDot = light > 0.0 ? 0.28 + 0.6 * (light - 0.15) / 0.85 : 0.1;
  target = mix(target, mix(0.2, torusDot, shown), P.solid);
  float size = mix(0.5 * inked, target, P.tone);
  // A cell under a few pixels is a grey haze, not a dot: it goes, as a far end does.
  float haze = smoothstep(3.0, 8.0, cellFrame / pixelSize());
  size *= haze;
  // Empty on the torus half way onto its skin (figureTorus()), full at both ends.
  float skinDip = smoothstep(0.15, 0.9, abs(2.0 * P.skin - 1.0));
  size *= mix(1.0, skinDip, P.skin > 0.0 && P.skin < 1.0 ? c.T.cover : 0.0);
  // Part way through the wrap some cells are huge, and a plain dot in one is a big white egg: a dot
  // is held to about three cells' worth of the flat screen while the coordinates are mid-wrap, into
  // the tunnel or onto the torus's skin.
  float wrap = smoothstep(0.0, 0.4, 4.0 * max(P.polar * (1.0 - P.polar), c.onSkin * (1.0 - c.onSkin)));
  size = min(size, mix(1.0, 0.04 / cellFrame, wrap));
  // A cell's shape follows its own wave, square to round, standing on the screen as the cells
  // pass through it.
  float rounding = P.rounding;
  if (P.morph > 0.0) {
    float m = 0.5 + 0.5 * cos(TAU * (dot(standing, vec2(0.6, 0.8)) * CELL / MORPH_LEN - uTime * MORPH_RATE));
    rounding = mix(rounding, m, P.morph);
  }
  // The inks by row, or by the cell's wave (which stands for every other way in a screen).
  gInk = P.inks * chooseInk(P.inkBy, mod(floor(cell.y / CELL + 0.25), 3.0) * 0.5, w, w, w);
  return bound(fHalftone(u, size, rounding, CELL * c.perCell));
}

// The bands' measure of distance at the point, and what crosses it.
struct Measure {
  float phase;   // the measure: round to square to triangular, flat to the tunnel's depth, arcs
  float dphase;  // its change across a pixel
  float across;  // the crossing set's measure
  float acrossW; // its change across a pixel
  float sq;      // the shape's square share
  float tri;     // the shape's triangular share
};

// The measure of distance (round to square to triangle, flat to the tunnel's depth, onto the
// torus), bent into the truchet's arcs where the pose asks.
Measure figureMeasure(Plane pl, Coords c, Pose P, Side s) {
  Measure m;
  vec2 flatQ = pl.flatQ;
  float sq = clamp(P.shape, 0.0, 1.0);
  float tri = clamp(P.shape - 1.0, 0.0, 1.0);
  // On the torus the rings are its own coordinate, T.q.y, and not q.y: by here q.y is already
  // mixed with the tunnel's angle, which jumps by a whole turn at nine o'clock, and part way
  // off the skin a part of that jump is a part of a band: the rings broke along a line there.
  float measure = mix(mix(flatMeasure(flatQ, sq, tri), c.bandDepth, P.polar), c.T.q.y, c.onSkin);
  // The truchet: in each band's square tile a quarter arc about one corner and one about the
  // other, the tile's pair turned by its own hash, so the arcs run on from tile to tile in
  // winding paths. Mixed into the measure: the bands bend into arcs.
  float arcsPer = 0.0;
  float plainMeasure = measure;
  if (P.arcs > 0.0) {
    vec2 g = flatQ + 0.25;
    vec2 id = floor(g), f = fract(g);
    if (hash11(id.x * 57.0 + id.y, s.seed) > 0.5) f.x = 1.0 - f.x;
    // Stretched by half again, so the band about the arc is a third of the tile and no other
    // band reaches into it: the corners stay paper.
    float arc = (min(length(f), length(f - 1.0)) - 0.5) * ARC_STRETCH;
    // Each tile's arcs carry its own count of bands from the centre, a whole number (which moves
    // no band): mixed with the board's measure, which reaches ten bands at the screen's edge, a
    // point moves a band or so, not ten. Mixed with the bare arcs the bands streamed inward
    // as fast as a cut however slow the move (2026-12-11).
    float count = floor(flatMeasure(id + 0.25, sq, tri) + 0.5);
    measure = mix(measure, count + arc, P.arcs);
    // The arcs' change across a pixel is the flat plane's: the tile's edges are seams of the
    // measure, and an fwidth across one is a grey line.
    arcsPer = ARC_STRETCH * P.scale * pixelSize();
  }
  float phase = measure;
  vec2 q = c.q;
  float across = mix(mix(min(abs(q.x), abs(q.y)), q.y, P.polar), q.x, c.onSkin);
  float acrossW = mix(mix(max(fwidth(across), 1e-5), c.dq.y, P.polar), c.dq.x, c.onSkin);
  // On the torus the bands run round its tube, whose angle has a seam: the pixel's change is
  // the seamless one.
  float dphase = mix(max(fwidth(phase), 1e-5), c.dq.y, c.onSkin);
  // Measured on the board's own measure: the tiles' whole counts step at their edges, part way
  // through, and an fwidth across a step is a grey line.
  if (P.arcs > 0.0) dphase = mix(max(fwidth(plainMeasure), 1e-5), arcsPer, P.arcs);
  m.phase = phase;
  m.dphase = dphase;
  m.across = across;
  m.acrossW = acrossW;
  m.sq = sq;
  m.tri = tri;
  return m;
}

// The board: the bands cut by a crossing set, whose duty (cross) makes the board; at cross 0 the
// bands alone.
float figureBoard(Measure m, Coords c, Pose P) {
  float gap = 1.08 * P.cross - 0.04;
  // In the spiral the board's two sets change places, the arms the bands and the rings the
  // crossing set, so that where the crossing set goes (cross 0) what is left is the arms, a
  // spiral, and not rings. The two are the same board where the crossing set is half (cross
  // 0.5, a gap of 0.5). So between the two the crossing set grows to half and the sets change
  // places there, unseen: arms, then a board, then rings. Blending the two fields instead
  // showed a ragged grey chequer half way.
  float armed = P.spiral * P.polar;
  float f;
  if (armed > 0.0 && armed < 1.0) {
    float gapE = mix(gap, 0.5, 1.0 - abs(2.0 * armed - 1.0));
    f = armed < 0.5 ? board(m.phase, m.dphase, m.across, m.acrossW, gapE) : board(c.q.y, c.dq.y, m.phase, m.dphase, gapE);
  } else {
    f = armed > 0.0 ? board(c.q.y, c.dq.y, m.phase, m.dphase, gap) : board(m.phase, m.dphase, m.across, m.acrossW, gap);
  }
  return f;
}

// Bands: the measure, the board, the echo and the inks, then the floor's horizon and the
// torus's rims drawn over them.
float figureBands(Plane pl, Coords c, Pose P, Side s) {
  Measure m = figureMeasure(pl, c, P, s);
  float f = figureBoard(m, c, P);
  // The echo: the same bands again, a little denser, flipped over the first's. Its bands grow
  // from nothing to half (echo 0 to 1), so it comes in as hairlines that thicken; blending the
  // plain field with the flipped one instead flashed edges everywhere half way.
  // The inks: by row, by the board's cell, or by the half of a band (split bands), each read
  // where the ink is; the echo's set chooses its own, below.
  float byRow = 0.0, byCell = 0.0, byHalf = 0.0, bySet = 0.0;
  if (P.inks > 0.0) {
    byRow = mod(pl.row, 3.0) * 0.5;
    byCell = floor(hash11(floor(m.phase + 0.5) + 31.0 * floor(m.across + 0.25), s.seed) * 3.0) * 0.5;
    byHalf = clamp(0.5 + (fract(m.phase + 0.5) - 0.5) / max(m.dphase, 1e-5), 0.0, 1.0);
  }
  if (P.echo > 0.0) {
    // Its centre glides to and fro, so its set slides across the first's.
    vec2 glide = vec2(P.glide * GLIDE_REACH * sin(uTime * GLIDE_RATE), 0.0);
    vec2 flatQ2 = pl.flatQ * (ECHO_RATIO + ECHO_BEAT * sin(uTime * ECHO_RATE)) + glide;
    float phase2 = mix(flatMeasure(flatQ2, m.sq, m.tri), c.bandDepth, P.polar);
    float second = fStripesW(phase2, 0.5 * P.echo, max(fwidth(phase2), 1e-5));
    f = fXor(f, second);
    if (P.inks > 0.0) bySet = fill(second);
  }
  gInk = P.inks * chooseInk(P.inkBy, byRow, byCell, byHalf, bySet);
  // Face-on, the torus's rims are circles (radius TORUS_R - TORUS_TUBE and + TORUS_TUBE), and at
  // each the rings meet badly: its cover mixes the flat rings' measure into its own over half a
  // cell outward, and inside, the tube turns away from the eye, where the march's coordinate is
  // noisy at a grazing angle, so the rings crowd into speckled hairlines. Each rim is inked
  // instead, as print outlines a solid: a ring a little wider than that strip, grown from
  // nothing as the torus comes face-on, so it never appears in a jump.
  f = mix(f, -0.02, pl.horizon);
  float face = P.skin * P.solid * smoothstep(0.9, 1.0, P.tilt);
  if (face > 0.0) {
    float r = length(pl.ps);
    float inner = TORUS_R - TORUS_TUBE - RIM_OUT, outer = TORUS_R + TORUS_TUBE + RIM_OUT;
    f = fUnion(f, face * RIM_HALF - min(abs(r - inner), abs(r - outer)));
  }
  return bound(f);
}

// The figure at a point of the frame in a pose: above 0 is ink, in frame units. It also writes
// gInk (which ink) and gEdge (a border's width) for the program's main().
float figure(vec2 p, Pose P, Side s) {
  gInk = 0.0;
  gEdge = P.border * BORDER_WIDTH;
  Plane pl = figurePlane(p, P, s);
  Coords c = figureWrap(pl, P, s);
  figureTorus(c, pl, P);
  if (P.rounding > 0.0 || P.tone > 0.0) return figureCells(pl, c, P);
  return figureBands(pl, c, P, s);
}

// The two chapters' sides a hand-off draws one figure through: the turn's seed and the
// scene's course run from one to the other, so neither restarts.
Side sideBetween(Side a, Side b, float t) {
  return Side(mix(a.local, b.local, t), mix(a.seed, b.seed, t));
}
