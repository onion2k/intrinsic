#version 300 es
// Turns the scene (one picture, a chapter at rest or a hand-off drawn in one
// pass) into colour, and finishes the frame: the red, green and blue pulled
// apart radially, and a little grain. The scene holds the ink, which of the
// tone's three inks, a border and the glyphs. Every colour is mixed in linear
// light (the renderer hands them over already linear) and turned to sRGB once:
// mixed as sRGB numbers, two strong inks meet in a muddy, darker band. On a dark paper the inks add as light; on a light
// one (print) each ink is printed over the others, slightly out of register,
// and they multiply as inks on paper do. The words are drawn in a colour of
// their own on their cleared halo.
precision highp float;

uniform sampler2D uScene;
uniform vec2 uResolution;
uniform float uHandoff; // 0..1 through a hand-off; 0 at rest
uniform float uSeed;
uniform float uAberration; // 0 none, 1 the most: the chapter's own amount
uniform float uPulse;  // 1 on the beat, falling away
uniform float uTime;
uniform float uGrain;
// The tone's colours, in linear light.
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uInk2;  // the second ink, and the first's towards the screen's edge
uniform vec3 uInk3;
uniform vec3 uEdge;  // a border's colour
uniform vec3 uLight; // the light paper the inks print on
uniform vec3 uPrint1; // and the three inks printed on it
uniform vec3 uPrint2;
uniform vec3 uPrint3;
uniform vec3 uWordsDark;  // the words' colour on a dark paper
uniform vec3 uWordsLight; // and on a light one
uniform float uPrint; // 0 the inks add on a dark paper, 1 they print over each other on a light one

out vec4 outColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed * 91.7) * 43758.5453);
}

vec3 srgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

// The ink a point is drawn in: the first giving way to the second towards the screen's edge
// (by the distance from the middle, in units of its short side), then by the scene's choice
// towards the second and the third.
vec3 inkAt(vec2 uv, float choose) {
  vec2 d = (uv - 0.5) * uResolution / min(uResolution.x, uResolution.y);
  vec3 first = mix(uInk, uInk2, smoothstep(0.1, 0.9, length(d)));
  return choose < 0.5 ? mix(first, uInk2, 2.0 * choose) : mix(uInk2, uInk3, 2.0 * choose - 1.0);
}

// How far each ink is printed out of register on a light paper, as a share of the screen's short side.
const float REGISTER = 0.012;

// The light paper spreads out from the centre as a ring, as the kaleidoscope's fold does: a dark
// paper mixed into a light one is grey all over half way. 1 where the paper is light.
const float PRINT_REACH = 1.6;   // past the corner of any screen, in units of its short side
const float PRINT_RING = 0.25;   // the width of the ring it spreads by
float printAt(vec2 uv) {
  vec2 d = (uv - 0.5) * uResolution / min(uResolution.x, uResolution.y);
  float reach = uPrint * (PRINT_REACH + PRINT_RING);
  return 1.0 - smoothstep(reach - PRINT_RING, reach, length(d));
}

// The ink a plate prints at a point: the picture's, without the glyphs flipped into it (on their
// halo the ink is the glyphs alone), so the words are printed once, in register, by the words' colour.
float plate(vec2 uv) {
  vec4 s = texture(uScene, uv);
  return clamp(s.r - s.a, 0.0, 1.0);
}

// The picture at a point, in linear light.
vec3 picture(vec2 uv) {
  vec4 s = texture(uScene, uv);
  float print = printAt(uv);
  vec3 lit = mix(uPaper, inkAt(uv, s.g), s.r);
  lit = mix(lit, uEdge, s.b);
  vec3 printed = uLight;
  if (print > 0.0) {
    vec2 k = REGISTER * min(uResolution.x, uResolution.y) / uResolution;
    printed *= mix(vec3(1.0), uPrint1, plate(uv + vec2(k.x, 0.0)));
    printed *= mix(vec3(1.0), uPrint2, plate(uv + vec2(-k.x, k.y)));
    printed *= mix(vec3(1.0), uPrint3, plate(uv - vec2(0.0, k.y)));
  }
  vec3 c = mix(lit, printed, print);
  return mix(c, mix(uWordsDark, uWordsLight, print), s.a);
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
  vec3 c = srgb(vec3(picture(uv + off).r, picture(uv).g, picture(uv - off).b));
  c += (hash(gl_FragCoord.xy + fract(uTime) * 97.0) - 0.5) * uGrain;
  outColor = vec4(c, 1.0);
}
