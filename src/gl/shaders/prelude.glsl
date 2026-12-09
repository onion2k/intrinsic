#version 300 es
// Put before every scene. A scene writes ink (0 paper, 1 ink) to red; the
// compose pass turns it into paper and ink, so no scene chooses a colour.
// The chapter's words come in as a texture: red is the glyphs, green a
// halo over the text block. emit() clears the ink under the halo and flips
// it under the glyphs, so a scene that ignores the words still shows them.
precision highp float;

uniform vec2 uResolution;
uniform float uTime;      // ambient clock plus timeline position, seconds
uniform float uLocal;     // 0..1 through the chapter
uniform float uBeat;
uniform float uBeatPhase; // 0 on the beat
uniform float uSeed;      // 0..1, per chapter
uniform sampler2D uWords; // red: glyphs, green: halo over the text block
uniform float uGlyphs;    // 1 draws the glyphs; 0 only for a test that isolates them

out vec4 outColor;

const float TAU = 6.28318530718;

// Centred coordinates in which the short side of the screen runs -1..1.
vec2 frameCoord() {
  return (gl_FragCoord.xy * 2.0 - uResolution) / min(uResolution.x, uResolution.y);
}

// 1 inside a signed distance, 0 outside, anti-aliased over one pixel. The
// width is never 0: where a field is flat, smoothstep(0, 0, d) is undefined
// and some drivers return NaN, which shows as hairlines.
float fill(float d) {
  float w = max(fwidth(d), 1e-5);
  return 1.0 - smoothstep(-w, w, d);
}

// Repeating bands along x, each `width` of a period wide, anti-aliased over
// `w`, the change of x across a pixel (never 0, as with fill()).
float stripesAA(float x, float width, float w) {
  float d = abs(fract(x) - 0.5) - (1.0 - width) * 0.5;
  w = max(w, 1e-5);
  return smoothstep(-w, w, d);
}

// Repeating bands along x, each `width` of a period wide, anti-aliased.
float stripes(float x, float width) {
  return stripesAA(x, width, max(fwidth(x), 1e-5));
}

// Exclusive or of two soft masks: where one shape crosses another, it flips.
float flip(float a, float b) {
  return a + b - 2.0 * a * b;
}

mat2 rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float hash11(float n) {
  return fract(sin(n * 127.1 + uSeed * 311.7) * 43758.5453);
}

// The glyphs of this chapter's words, 0..1, at this pixel.
float words() {
  return texture(uWords, gl_FragCoord.xy / uResolution).r * uGlyphs;
}

// The halo over the text block: 1 well inside it, 0 well outside.
float field() {
  return texture(uWords, gl_FragCoord.xy / uResolution).g;
}

// Which way, and how hard, the text block pushes the frame: the slope of
// the halo from four samples a good way out, pointing away from the block,
// in frame units (a unit is half the short side). Zero far from the block
// and deep inside it, so a scene may add it to its coordinates.
vec2 wordsPull() {
  float shortSide = min(uResolution.x, uResolution.y);
  vec2 d = vec2(0.12 * shortSide) / uResolution;
  vec2 uv = gl_FragCoord.xy / uResolution;
  float dx = texture(uWords, uv + vec2(d.x, 0.0)).g - texture(uWords, uv - vec2(d.x, 0.0)).g;
  float dy = texture(uWords, uv + vec2(0.0, d.y)).g - texture(uWords, uv - vec2(0.0, d.y)).g;
  return -vec2(dx, dy);
}

void emit(float ink, float tone) {
  // tone is kept for scenes that still pass one; nothing reads it now.
  ink = clamp(ink, 0.0, 1.0) * (1.0 - field());
  outColor = vec4(clamp(flip(ink, words()), 0.0, 1.0), fract(tone), 0.0, 1.0);
}
