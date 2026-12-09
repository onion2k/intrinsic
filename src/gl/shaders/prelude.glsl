#version 300 es
// Put before every scene. A scene writes ink (0 paper, 1 ink) to red and a
// tone (0..1, which accent to lean to) to green; the compose pass turns
// them into colour, so no scene chooses a colour of its own.
precision highp float;

uniform vec2 uResolution;
uniform float uTime;      // ambient clock plus timeline position, seconds
uniform float uLocal;     // 0..1 through the chapter
uniform float uBeat;
uniform float uBeatPhase; // 0 on the beat
uniform float uSeed;      // 0..1, per chapter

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

// Repeating bands along x, each `width` of a period wide, anti-aliased.
float stripes(float x, float width) {
  float d = abs(fract(x) - 0.5) - (1.0 - width) * 0.5;
  float w = max(fwidth(x), 1e-5);
  return smoothstep(-w, w, d);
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

void emit(float ink, float tone) {
  outColor = vec4(clamp(ink, 0.0, 1.0), fract(tone), 0.0, 1.0);
}
