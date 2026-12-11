#version 300 es
// Turns the scene's ink (one picture, a chapter at rest or a hand-off drawn
// in one pass) into paper and ink, and finishes the frame: the red, green
// and blue pulled apart radially, and a little grain. A chapter's tone gives
// paper and ink colours of their own (the ink changing from centre to edge);
// the plain chapters are black and white, and their only colour is the split.
precision highp float;

uniform sampler2D uScene;
uniform vec2 uResolution;
uniform float uHandoff; // 0..1 through a hand-off; 0 at rest
uniform float uSeed;
uniform float uAberration; // 0 none, 1 the most: the chapter's own amount
uniform float uPulse;  // 1 on the beat, falling away
uniform float uTime;
uniform float uGrain;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uInk2; // the ink towards the screen's edge

out vec4 outColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed * 91.7) * 43758.5453);
}

// The ink at a point: the tone's centre ink giving way to its edge ink, by the distance from the
// middle of the screen in units of its short side.
vec3 inkAt(vec2 uv) {
  vec2 d = (uv - 0.5) * uResolution / min(uResolution.x, uResolution.y);
  return mix(uInk, uInk2, smoothstep(0.1, 0.9, length(d)));
}

// Ink between paper and ink: no colour in it beyond the tone's own.
vec3 mono(vec2 uv) {
  return mix(uPaper, inkAt(uv), texture(uScene, uv).r);
}

// How far the channels part at the screen's edge, as a fraction of the
// frame, before the chapter's aberration scales it: a faint resting split,
// a kick on the beat, and a swell through a hand-off.
const float BASE = 0.002;
const float KICK = 0.007;
const float SWELL = 0.01;

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float strength = uAberration * (BASE + KICK * uPulse + SWELL * sin(3.14159265 * uHandoff));
  vec2 off = (uv - 0.5) * strength;
  vec3 c = vec3(mono(uv + off).r, mono(uv).g, mono(uv - off).b);
  c += (hash(gl_FragCoord.xy + fract(uTime) * 97.0) - 0.5) * uGrain;
  outColor = vec4(c, 1.0);
}
