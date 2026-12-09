#version 300 es
// Joins the scene on screen (A) and the one being cut to (B) through a
// transition shape, turns ink and tone into the palette, and finishes the
// frame: a split of the colour channels on the beat, and a little grain.
precision highp float;

uniform sampler2D uA;
uniform sampler2D uB;
uniform vec2 uResolution;
uniform float uMix;    // 0..1 through the transition
uniform int uKind;     // 0 cut, 1 iris, 2 stripes, 3 tiles
uniform float uSeed;
uniform float uColour; // 0 black and white, 1 colour
uniform float uPulse;  // 1 on the beat, falling away
uniform float uTime;
uniform float uGrain;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uAccentA;
uniform vec3 uAccentB;

out vec4 outColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed * 91.7) * 43758.5453);
}

float edge(float d) {
  float w = max(fwidth(d), 1e-5);
  return smoothstep(-w, w, d);
}

// 1 where B shows.
float transitionMask(vec2 p) {
  if (uKind == 0) return step(0.5, uMix);
  if (uKind == 1) {
    float reach = length(uResolution) / min(uResolution.x, uResolution.y);
    return 1.0 - edge(length(p) - uMix * reach * 1.02);
  }
  if (uKind == 2) {
    float s = (p.x + p.y) * 2.5;
    float delay = hash(vec2(floor(s), 1.0)) * 0.5;
    float grow = clamp((uMix - delay) / 0.5, 0.0, 1.0);
    return 1.0 - edge(abs(fract(s) - 0.5) - (grow * 0.56 - 0.03));
  }
  vec2 q = p * 4.0;
  float delay = hash(floor(q)) * 0.6;
  float grow = clamp((uMix - delay) / 0.4, 0.0, 1.0);
  vec2 f = abs(fract(q) - 0.5);
  return 1.0 - edge(max(f.x, f.y) - (grow * 0.53 - 0.02));
}

vec3 shade(vec2 uv) {
  vec2 p = (uv * uResolution * 2.0 - uResolution) / min(uResolution.x, uResolution.y);
  vec2 s = mix(texture(uA, uv).rg, texture(uB, uv).rg, transitionMask(p));
  vec3 mono = mix(uPaper, uInk, s.r);
  vec3 hue = mix(uAccentA, uAccentB, smoothstep(0.0, 1.0, abs(s.g * 2.0 - 1.0)));
  return mix(mono, mix(uPaper, hue, s.r), uColour);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 split = (uv - 0.5) * 0.012 * uPulse;
  vec3 c = vec3(shade(uv + split).r, shade(uv).g, shade(uv - split).b);
  c += (hash(gl_FragCoord.xy + fract(uTime) * 97.0) - 0.5) * uGrain;
  outColor = vec4(c, 1.0);
}
