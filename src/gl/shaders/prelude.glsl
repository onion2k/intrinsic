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
uniform float uClock0;    // the clock when the move began, seconds: see converge()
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
// fills the frame, which makes the bands vanish from fXor()/fChecker().
float fStripesW(float phase, float width, float dphase) {
  float dist = 0.5 - abs(fract(phase) - 0.5);
  return (width * 0.5 - dist) * pixelSize() / max(dphase, 1e-5);
}

float fStripes(float phase, float width) {
  return fStripesW(phase, width, max(fwidth(phase), 1e-5));
}

// A set of bands raised by `lift` (in frame units) so that it fades from the
// figure. Where the picture is bent so hard that the bands do not change across
// a pixel (a flat place under the words' edge), a band's field is huge, and a
// plain lift would not cover it: the field is held down to `cap`, the deepest a
// band runs in its own right, first. A lift of 0 leaves the field as it is.
float liftBand(float f, float lift, float cap) {
  return (lift > 0.0 ? max(f, -cap) : f) + lift;
}

// Ink where both fields are, and where either is.
float fIntersect(float a, float b) { return min(a, b); }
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

// A chequerboard of cells half a unit wide in q.
float fChecker(vec2 q) {
  return fCheck(fStripes(q.x, 0.5), fStripes(q.y, 0.5));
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

// How far a hand-off's own drawing, its bridge, replaces the plain mix of
// the two chapters' fields: 0 at s = 0 and at s = 1, so the hand-off is
// exactly chapter A's field at one end and chapter B's at the other, and 1
// between.
// A field held to a few pixels either side of its edge, so that fields mixed
// or combined are alike in size, whatever slope each began with: mixing a
// steep one with a shallow one is what leaves thin broken strands.
float bound(float f) {
  return clamp(f, -0.08, 0.08);
}

float bridgeWeight(float s) {
  return ramp(s, 0.0, 0.18) * (1.0 - ramp(s, 0.82, 1.0));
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
// `size` from whatever value it reads at the cell, floor(q) + 0.5.
float fHalftone(vec2 q, float size, float roundness) {
  vec2 c = fract(q) - 0.5;
  float h = max(size, 0.0);
  float d = fRoundBox(c, vec2(h), min(roundness, 1.0) * h);
  float perPixel = max(max(fwidth(q.x), 1e-5), max(fwidth(q.y), 1e-5));
  // A box of no size is nothing at all, where fRoundBox is 0 at its centre point.
  return (d - step(size, 0.0)) * pixelSize() / perPixel;
}

// The shift that eases one clock-driven motion into another's over a
// hand-off, without a jump. A scene's motion runs at `rate` a second round
// `period` (bands repeat every 1; an angle's symmetry every quarter turn);
// where A and B differ by `rateDiff`, the shift is the difference at the
// move's start, taken to the nearest whole period, and the drift since, all
// scaled by k, 0 to 1. At k = 1 A's motion plus this is B's, apart from
// whole periods, which a figure that repeats does not show.
float converge(float rateDiff, float k, float period) {
  float start = rateDiff * uClock0;
  start -= period * floor(start / period + 0.5);
  return k * (start + rateDiff * (uTime - uClock0));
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
