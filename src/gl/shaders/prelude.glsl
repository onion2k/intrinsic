#version 300 es
// Put before every scene program. A scene is a signed field, `float
// field_<scene>(vec2 p, Side s)`: above 0 is ink, in frame units (a unit is
// half the short side), so two fields may be mixed and the result is still a
// shape. fill() turns a field into ink (0 paper, 1 ink) with an
// anti-aliased edge, and the program's main() (generated, see
// hold.glsl and handoff.glsl) writes it to red; the compose pass turns it
// into paper and ink, so no scene chooses a colour.
// The chapter's words come in as a texture: red is the glyphs, green a
// halo over the text block. main() clears the ink under the halo and flips
// it under the glyphs, so a scene that ignores the words still shows them.
precision highp float;

uniform vec2 uResolution;
uniform float uTime;      // the ambient clock, seconds: position never adds to it
uniform float uClock0;    // the clock when the move began, seconds: see figure()
uniform float uBeatPhase; // 0 on the beat
uniform float uGlyphs;    // 1 draws the glyphs; 0 only for a test that isolates them

// The chapters of this draw. A hold uses A alone; a hand-off, A (the chapter
// it leaves) and B (the one it reaches), with t through the hand-off.
uniform float uLocalA;    // 0..1 through the chapter
uniform float uSeedA;     // 0..1, per chapter
uniform sampler2D uWordsA; // red: glyphs, green: halo over the text block
uniform float uLocalB;
uniform float uSeedB;
uniform sampler2D uWordsB;
uniform float uT;         // 0..1 through the hand-off

out vec4 outColor;

const float TAU = 6.28318530718;

// What a scene needs of one chapter, so two chapters can be drawn in one pass.
struct Side {
  float local; // 0..1 through the chapter
  float seed;  // 0..1, per chapter
  vec2 pull;   // the text block's push on the frame, from wordsPull()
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

// Where two masks (0..1) overlap, the flip of them: for words over ink.
float flip(float a, float b) {
  return a + b - 2.0 * a * b;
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

// ---- words ----

vec2 wordsUv() {
  return gl_FragCoord.xy / uResolution;
}

// The glyphs of a chapter's words, 0..1, at this pixel.
float glyphs(sampler2D w) {
  return texture(w, wordsUv()).r * uGlyphs;
}

// The halo over the text block: 1 well inside it, 0 well outside.
float halo(sampler2D w) {
  return texture(w, wordsUv()).g;
}

// Which way, and how hard, the text block pushes the frame: the slope of
// the halo from four samples a good way out, pointing away from the block,
// in frame units (a unit is half the short side). Zero far from the block
// and deep inside it, so a scene may add it to its coordinates.
vec2 wordsPull(sampler2D w) {
  float shortSide = min(uResolution.x, uResolution.y);
  vec2 d = vec2(0.12 * shortSide) / uResolution;
  vec2 uv = wordsUv();
  float dx = texture(w, uv + vec2(d.x, 0.0)).g - texture(w, uv - vec2(d.x, 0.0)).g;
  float dy = texture(w, uv + vec2(0.0, d.y)).g - texture(w, uv - vec2(0.0, d.y)).g;
  return -vec2(dx, dy);
}

// The glyphs melting from one chapter's into the next's as the stage s goes
// 0 to 1. Each chapter's own letters stay whole at its end (A's fade out over
// 0.3 to 0.55 of the stage, B's in over 0.45 to 0.7, so never both at full
// strength), which is exactly each chapter's own at s = 0 and 1. Only around
// the middle a blurred copy of each is mixed as a field and cut again, so the
// letters swell and run into the others, and settle, instead of doubling.
float meltGlyphs(sampler2D a, sampler2D b, float s) {
  vec2 uv = wordsUv();
  float plain = max(texture(a, uv).r * (1.0 - ramp(s, 0.3, 0.55)), texture(b, uv).r * ramp(s, 0.45, 0.7));
  float soft = mix(textureLod(a, uv, 1.5).r, textureLod(b, uv, 1.5).r, ramp(s, 0.3, 0.7));
  float melted = smoothstep(-0.04, 0.04, soft - 0.32);
  float weight = ramp(s, 0.3, 0.45) * (1.0 - ramp(s, 0.55, 0.7));
  return mix(plain, melted, weight) * uGlyphs;
}

// ---- the figure: every chapter is this one picture at its own pose ----
//
// The five scenes are not five pictures but one, posed five ways, so that each
// is a small step from its neighbours and a hand-off is the pose moving one
// parameter at a time. A scene's file is its pose (a constant, held equal to
// src/scenes/poses.ts by a test) and what it adds of its own: the mass in the
// rings, the bodies in orbit and in the tunnel. Three things are shared by every
// chapter so that they read the same in each, and never start again at a
// hand-off: the slow turn, the beat's pulse and the words' push on the frame.

struct Pose {
  float shape;    // the measure of distance: 0 round, 1 square, 2 triangle, evenly between
  float cross;    // the crossing bands' duty: 0 none, 0.5 cuts the bands into a board
  float rounding; // cells from square (0) to dots (1); above 0 the figure is a screen of cells
  float tone;     // the dots' sizes follow the bodies: 0 not at all, 1 fully
  float polar;    // the coordinates, flat (0) to log-polar (1): a tunnel
  float scale;    // bands to the frame unit (the tunnel's radial density is a sixth of it)
  float aspect;   // the angular bands round a turn, in the tunnel
  float fall;     // the bodies: 0 orbit the centre, 1 fall inward along the tunnel
  float mass;     // the mass: its lean on the bands, their slide and its disc; 0 is none
  float swell;    // the board swelling around the weight at its centre
  float flow;     // the tunnel flowing at the clock (1) or standing at where it was when the move began (0)
  float spiral;   // the angle gaining depth, so a tunnel's cells lean into arms: 0 none, 1 clear arms
  float echo;     // the bands again, a little denser, flipped over the first's in moire: 0 absent
  float solid;    // the dots' sizes follow a lit, turning torus in place of the bodies: 0 not at all, 1 fully
  float skin;     // the screen's cells lie on the torus's surface: 0 flat, 1 wrapped round it
  float tilt;     // the torus seen three-quarter (0) or face-on, down its axis (1)
};

// How far the words push the frame, the same in every chapter.
const float PULL = 0.3;
const float TURN_RATE = 0.08;       // radians a second
const float CELL = 2.0;             // screen cells to a band

float pulse() {
  return 0.025 * (1.0 - uBeatPhase);
}

// The slow turn, from a seeded angle, the same for every chapter.
float figureTurn(Side s) {
  return TURN_RATE * uTime + s.seed;
}

vec2 massAt(Side s, float mass) {
  return mass * 0.45 * vec2(cos(uTime * 0.37 + s.seed * TAU), sin(uTime * 0.29));
}

// The bodies: a centre disc and seven about it, each flipping what it
// overlaps. They orbit it (fall 0) or fall inward along a tunnel (fall 1),
// shrinking as they go, and the centre disc becomes the tunnel's far end.
float bodies(vec2 p, Side s, float fall) {
  float centre = mix(0.14 + pulse(), 0.03, fall);
  float f = fDisc(p, vec2(0.0), centre);
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float a = uTime * (0.25 + 0.07 * fi) * (mod(fi, 2.0) * 2.0 - 1.0) + fi * 2.4 + s.seed * TAU;
    float orbitR = 0.22 + 0.13 * fi * (0.6 + 0.4 * s.local);
    float size = 0.1 + 0.08 * hash11(fi, s.seed);
    // Falling: a body goes from the rim to the far end in about fourteen seconds, and is new again.
    float ph = fract(uTime * 0.07 + fi * 0.143 + s.seed);
    float fallR = 1.1 * exp(-3.0 * ph);
    float fallSize = size * fallR / 0.5 * smoothstep(0.0, 0.08, ph);
    f = fXor(f, fDisc(p, mix(orbitR, fallR, fall) * vec2(cos(a), sin(a)), mix(size + pulse() * 0.5, fallSize, fall)));
  }
  return f;
}

// The tunnel: depth runs in cells of the screen, an e-fold of radius being `aspect` over
// a turn of them, so a cell is as tall as it is wide at every radius (a screen wrapped
// round the centre). It flows outward at this many cells a second.
const float TUNNEL_RATE = 0.5;
// Whole bands added to the depth, so that where the rings relax from the tunnel's spacing to
// the flat one they sweep the fewest bands (the two agree near a radius of 0.6). A whole number
// of bands, so the cells' checker is the same.
const float TUNNEL_SHIFT = 7.0;
// The bands' slow breathing, in bands, and how fast.
const float BREATH = 2.0;
const float BREATH_RATE = 0.3;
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

// The figure at a point of the frame (the words' push already added) in a pose.
float figure(vec2 p, Pose P, Side s) {
  // The board's swell around its centre, then the figure's own coordinates: the flat screen,
  // turning, or the same screen wrapped about the centre (polar), and every step between, by
  // mixing the coordinates themselves. A wrap has a seam; the angle is taken two ways, with
  // the cut on opposite sides, and the smaller change across a pixel is the true one.
  vec2 ps = p / (1.0 + P.swell * (0.6 + 1.4 * s.local) * exp(-dot(p, p) * 2.2));
  float turn = figureTurn(s);
  vec2 flatQ = rot(turn) * ps * P.scale;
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
  float bandDepth = depth + floor(uClock0 * TUNNEL_RATE);
  // The spiral: the angle gains the depth, so a cell (and a band) of the tunnel leans into an arm.
  // The tunnel's depth without its flow: the flow grows with the clock, and through a hand-off
  // the arms move at the spiral's rate times it, so the longer the film had played the faster
  // they whirled (measured: the worst jump rose with each later run). So the arms stand, turning
  // with the figure, and the flowing rings crawl out along them.
  float spin = P.spiral * SPIRAL_K * (log(rad) * P.aspect / TAU + TUNNEL_SHIFT);
  float ang = (atan(ps.y, ps.x) + turn) / TAU * P.aspect + twist + spin;
  float ang2 = (atan(-ps.y, -ps.x) + turn) / TAU * P.aspect + twist + spin;
  vec2 q = mix(flatQ, vec2(bandDepth, ang), P.polar);
  vec2 q2 = mix(flatQ, vec2(bandDepth, ang2), P.polar);
  // The torus, only where the pose asks for it: the march is the dearest thing in the figure.
  // Its surface's coordinates are mixed into the screen's as the tunnel's are, through its cover,
  // so off it the screen stays flat and at its edge the two meet over a couple of cells.
  Torus T = Torus(0.0, vec2(0.0), vec2(0.0), 0.0);
  if (P.solid > 0.0 || P.skin > 0.0) T = torusAt(ps, turn, P.tilt);
  float onSkin = P.skin * T.cover;
  q = mix(q, T.q, onSkin);
  q2 = mix(q2, T.q2, onSkin);
  vec2 dq = min(max(fwidth(q), vec2(1e-5)), max(fwidth(q2), vec2(1e-5)));
  // Where the words flatten the picture (the push cancelling the frame's own steps) a cell is
  // stretched without end, and shows as a smear. How much the frame is squeezed there is how far
  // p moves across a pixel against a pixel itself: where it is under half, the figure
  // gives way to paper, which is the colour of the halo it meets.
  vec2 dp = max(fwidth(p), vec2(1e-5));
  float squeeze = max(dp.x, dp.y) / pixelSize();
  float hole = 1.0 - smoothstep(0.3, 0.7, squeeze);
  float perCell = max(max(dq.x, dq.y), 0.1 * P.scale * pixelSize());

  if (P.rounding > 0.0 || P.tone > 0.0) {
    // A screen: a dot (or a square cell) at each cell's centre, ink on every other cell as in a
    // board, its size coming to follow the bodies where it stands, seen through a grading about a cell wide.
    vec2 u = CELL * q + 0.5;
    vec2 cell = floor(u);
    float inked = 1.0 - mod(abs(cell.x + cell.y), 2.0);
    float cellFrame = pixelSize() / (CELL * perCell);
    float g = 0.7 * cellFrame;
    float bd = bodies(p, s, P.fall);
    // A body shows only through cells that the words' push has not stretched (through such a cell it
    // is a white smear: the push is where its strength, which is smooth, is not small) and that are
    // not much bigger than a cell of the flat screen (as the wrap makes them part way): there the
    // dots keep their plain size. The push's strength is used and not how far the frame is
    // squeezed (above), because that is read across a pair of pixels and the edge it makes is noisy.
    float shown = (1.0 - smoothstep(0.1, 0.4, length(s.pull))) * (1.0 - smoothstep(2.4, 3.2, cellFrame * CELL * P.scale));
    float target = mix(0.2, 0.72, smoothstep(-g, g, bd) * shown);
    // The torus's light in place of the bodies: big dots where it is lit, small in its shadow,
    // smaller off it, so a doughnut stands out of the screen as in print.
    // On the flat screen the light is read at the cell's centre, as a halftone is made: a dot is
    // one size, and the torus's edge falls between dots, never through one. On its skin the
    // cells are the torus's own, so its light at the pixel is the cell's.
    float light = T.light;
    if (P.solid > 0.0 && onSkin < 1.0) {
      vec2 centre = mix(rot(-turn) * (cell / CELL) / P.scale, ps, P.polar);
      light = mix(torusAt(centre, turn, P.tilt).light, T.light, onSkin);
    }
    // Off the torus the dots are small; on it they are never as small, even in its shadow, so
    // its whole outline stands out, and they grow with its light.
    float torusDot = light > 0.0 ? 0.28 + 0.6 * (light - 0.15) / 0.85 : 0.1;
    target = mix(target, mix(0.2, torusDot, shown), P.solid);
    float size = mix(0.5 * inked, target, P.tone);
    // A cell under a few pixels is a grey haze, not a dot: it goes, as a far end does.
    float haze = smoothstep(3.0, 8.0, cellFrame / pixelSize());
    size *= haze;
    // Part way through the wrap some cells are huge, and a plain dot in one is a big white egg: a dot
    // is held to about three cells' worth of the flat screen while the coordinates are mid-wrap, into
    // the tunnel or onto the torus's skin.
    float wrap = smoothstep(0.0, 0.4, 4.0 * max(P.polar * (1.0 - P.polar), onSkin * (1.0 - onSkin)));
    size = min(size, mix(1.0, 0.04 / cellFrame, wrap));
    float dots = fHalftone(u, size, P.rounding, CELL * perCell);
    // Where the dots have swollen into a body, the body's own outline closes them: a smooth edge
    // in place of a cluster of lobes. It is out of reach (a field far below 0) until the dots are
    // fully following the bodies, where they are shown, and where a cell is big enough to be a dot.
    float solid = mix(bd * shown, -1.0, P.solid) - 0.15 * g - (1.0 - haze) - (1.0 - smoothstep(0.85, 1.0, P.tone));
    return mix(bound(fUnion(dots, solid)), -0.08, hole);
  }

  // Bands: the measure of distance (round to square, flat to the tunnel's depth), bent in by
  // the mass and breathed by it, cut by a crossing set of bands whose duty makes the board.
  float sq = clamp(P.shape, 0.0, 1.0);
  float tri = clamp(P.shape - 1.0, 0.0, 1.0);
  float measure = mix(mix(flatMeasure(flatQ, sq, tri), bandDepth, P.polar), q.y, onSkin);
  vec2 mass = massAt(s, P.mass);
  float lean = P.mass * 0.35 / (length(p - mass) + 0.3) * (1.0 + 3.0 * s.local);
  float breath = P.mass * BREATH * sin(uTime * BREATH_RATE);
  float phase = measure - lean - breath;
  float across = mix(mix(min(abs(q.x), abs(q.y)), q.y, P.polar), q.x, onSkin);
  float acrossW = mix(mix(max(fwidth(across), 1e-5), dq.y, P.polar), dq.x, onSkin);
  float gap = 1.08 * P.cross - 0.04;
  // On the torus the bands run round its tube, whose angle has a seam: the pixel's change is
  // the seamless one.
  float dphase = mix(max(fwidth(phase), 1e-5), dq.y, onSkin);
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
    f = armed < 0.5 ? board(phase, dphase, across, acrossW, gapE) : board(q.y, dq.y, phase, dphase, gapE);
  } else {
    f = armed > 0.0 ? board(q.y, dq.y, phase, dphase, gap) : board(phase, dphase, across, acrossW, gap);
  }
  // The echo: the same bands again, a little denser, flipped over the first's. Its bands grow
  // from nothing to half (echo 0 to 1), so it comes in as hairlines that thicken; blending the
  // plain field with the flipped one instead flashed edges everywhere half way.
  if (P.echo > 0.0) {
    vec2 flatQ2 = flatQ * (ECHO_RATIO + ECHO_BEAT * sin(uTime * ECHO_RATE));
    float phase2 = mix(flatMeasure(flatQ2, sq, tri), bandDepth, P.polar) - lean - breath;
    f = fXor(f, fStripesW(phase2, 0.5 * P.echo, max(fwidth(phase2), 1e-5)));
  }
  float m = P.mass;
  float disc = fDisc(p, mass, (0.22 + pulse()) * m - 0.6 * (1.0 - m) * (1.0 - m) * (1.0 - m));
  return mix(bound(fXor(f, disc)), -0.08, hole);
}

// The two chapters' sides a hand-off draws one figure through: the turn's seed, the
// scene's course and the words' push all run from one to the other, so none of them restarts.
Side sideBetween(Side a, Side b, float t) {
  return Side(mix(a.local, b.local, t), mix(a.seed, b.seed, t), mix(a.pull, b.pull, t));
}
