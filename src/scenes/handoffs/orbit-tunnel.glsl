// orbit > tunnel (orbit > turn), the zoom through: the discs fall into the
// centre disc, the tunnel opens inside it, and the camera dollies in, at one
// rate (the picture's scale grows by the same factor in every moment), until the
// disc's edge leaves the frame and the tunnel is at its own size.
//   0 to 0.05    the orbits' radii shrink: the discs fall into the centre
//   0 to 0.055   and their sizes go with them (a disc left whole would flip the centre disc to a hole),
//                leaving the centre disc
//   0.02 to 0.115 rings open in the disc: the tunnel's depth bands, paper in solid ink
//   0.07 to 0.125 the angular bands open across them: the chequered tunnel, already turning
//   0.14 to 0.8  the camera dollies in, the disc and the tunnel inside it growing together, 1.5 s
//                from the small disc to the frame full of tunnel at the pace the move's ease gives
//                the middle of it; the tunnel is at its own size when the disc is 17 times as big
//                (the disc's edge left the frame at 14.6), and then only turns
// The aberration swells over all of it (the timeline's, from the next chapter's).
// Only the centre disc has the tunnel in it; the discs that orbit it are plain, and xor with
// it where they cross, as they do in the scene, so that at t = 0 this is exactly the orbit.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.8);
}

// How far across the frame the tunnel reaches, in frame units, from its centre to a corner.
const float TUNNEL_EXTENT = 2.4;
const float DOLLY_FROM = 0.14;
const float DOLLY_TO = 0.8;
const float ZOOM = 40.0;

float handoff(vec2 p0, Side a, Side b, float t) {
  float fall = ramp(t, 0.0, 0.05);
  float gone = ramp(t, 0.0, 0.055);
  float rings = ramp(t, 0.02, 0.115);
  float wedges = ramp(t, 0.07, 0.125);
  // The dolly in log of the scale, at a constant rate, so it feels steady.
  float dolly = clamp((t - DOLLY_FROM) / (DOLLY_TO - DOLLY_FROM), 0.0, 1.0);

  vec2 p = p0 + mix(a.pull * PULL_ORBIT, b.pull * PULL_TUNNEL, ramp(t, 0.5, 1.0));

  float zoom = pow(ZOOM, dolly);
  vec2 q = p / zoom;

  // The tunnel inside the centre disc, shrunk to fit it and growing with it to its own size, its bands lifted out of sight until they open.
  float tunnelScale = min(zoom * orbit_centreRadius() / TUNNEL_EXTENT, 1.0);
  vec2 pt = p / tunnelScale;
  float r = max(length(pt), 1e-3);
  float depth = tunnel_depth(r);
  float inside = tunnel_fieldWith(pt, b, depth, depth * TUNNEL_RINGS, 0.1 * (1.0 - rings), 0.5 * (1.0 - wedges), 0.0);

  float f = fIntersect(zoom * fDisc(q, vec2(0.0), orbit_centreRadius()), inside);
  for (int i = 0; i < 7; i++) {
    f = fXor(f, zoom * fDisc(q, orbit_pos(i, a, fall), orbit_size(i, a) * (1.0 - gone)));
  }
  return f;
}
