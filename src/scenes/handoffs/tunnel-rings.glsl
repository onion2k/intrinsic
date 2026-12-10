// tunnel > rings (turn > rest): the tunnel's own rings stay and everything
// else about the figure changes, a step at a time.
//   0 to 0.3     the angular cuts thin to hairlines and go, leaving the depth rings
//   0.3 to 0.9   depth (1/r) relaxes to plain distance (r): the rings even out, and the
//                tunnel's clock gives way to the rings' (converge)
//   0.9 to 1     the mass rises in, its disc opening, and the words' pull returns
// The rings' bands are the same through the middle step because the measure
// of distance is changed by one smooth family, a power of r from -1 (1/r) to 1
// (r), whose bands never fold back; mixing the two phases, instead, would
// leave a flat place where one broad band sits.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.9);
}

// A power of r, through the log at 0: (r^e - 1) / e.
float powerOf(float r, float e) {
  return abs(e) < 1e-3 ? log(r) : (pow(r, e) - 1.0) / e;
}

float handoff(vec2 p0, Side a, Side b, float t) {
  float thin = ramp(t, 0.0, 0.3);
  float relax = ramp(t, 0.3, 0.9);
  float rise = ramp(t, 0.9, 1.0);

  vec2 p = p0 + a.pull * PULL_TUNNEL * (1.0 - rise) + b.pull * PULL_RINGS * rise;
  vec2 mass = mix(vec2(0.0), rings_mass(b), rise);
  float r = max(length(p), 1e-3);

  // The tunnel's bands (0.675 / r) and the rings' (7 r, turned over, as bands are the same under a
  // change of sign) are one family: the power of r runs from -1 to 1, the density from 0.675 to 7.
  float density = mix(TUNNEL_DEPTH0 * TUNNEL_RINGS, 7.0, relax);
  float lean = relax * rings_gravity(length(p - mass), b.local);
  float shift = TUNNEL_RINGS * TUNNEL_DEPTH0 * (1.0 - relax) + converge(RINGS_SCROLL - TUNNEL_RINGS * TUNNEL_RATE, relax, 1.0);
  float phase = -density * powerOf(r, mix(-1.0, 1.0, relax)) + lean + shift + TUNNEL_RINGS * TUNNEL_RATE * uTime;

  // The angular bands, lifted out of sight.
  float aw;
  float around = tunnel_around(p, a, tunnel_depth(r), aw);
  float cuts = liftBand(fStripesW(around, 0.5, aw), 0.5 * thin, 0.45);
  float f = fCheck(fStripes(phase, 0.5), cuts) + tunnel_mouth(r, 0.0) * (1.0 - relax);
  return fXor(f, rings_disc(p, mass, 1.0 - rise));
}
