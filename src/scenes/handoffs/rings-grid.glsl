// rings > grid (arrival > lattice): one figure changes one thing at a time,
// as in the demo it follows. Concentric rings (a mass at the centre, a slow
// drift) become a chequerboard:
//   0 to 0.08    the mass settles to the centre and the words' pull eases off
//   0.08 to 0.26 the rings' measure of distance runs from round to square
//   0.24 to 0.74 a crossing set of bands, at the squares' own scale, grows from hairlines
//                to half width, over a second and a half at the pace the move's ease
//                gives the middle of it (the eye sees a fine board by a third of the way): concentric squares xor the bands across them are
//                exactly a chequerboard
//   0.76 to 1    only then the board's swell, its slow turn and its scale come in, the
//                rings' own drift and bend go, the mass's disc closes
// No two fields are mixed: each step moves one parameter of the same figure,
// and every parameter is A's at t = 0 and B's at t = 1.

float stage(vec2 p, float t) {
  return ramp(t, 0.2, 0.75);
}

float handoff(vec2 p0, Side a, Side b, float t) {
  float settle = ramp(t, 0.0, 0.08);
  float square = ramp(t, 0.08, 0.26);
  // Linear in the hairlines' width, which is all the eye follows (the move's own ease is already slow at the ends).
  float cross = clamp((t - 0.24) / 0.5, 0.0, 1.0);
  float arrive = ramp(t, 0.76, 1.0);

  // A's pull eases off in the first step, B's comes in with the last.
  vec2 p = p0 + a.pull * PULL_RINGS * (1.0 - settle) + b.pull * PULL_GRID * arrive;
  vec2 mass = mix(rings_mass(a), vec2(0.0), settle);

  // The figure's own coordinates, bands 1 apart: the rings' 7 to the frame unit
  // become the board's 5, flat to swelled, still to turning. The turn is held to
  // a quarter circle, which a chequerboard does not show, and takes up the clock (converge).
  float turn = arrive * b.seed + converge(GRID_TURN_RATE, arrive, 1.5707963);
  vec2 u = rot(turn) * (p / grid_swellBy(p, b.local, arrive)) * mix(7.0, GRID_SCALE, arrive);

  // Round to square: the same bands, with the distance measure another way. The mass's lean
  // and the bands' slide ease off with the settling, to a stand still that is a whole
  // number of bands out, so that the squares' edges and the crossing bands' meet exactly
  // (a board whose two sets of bands do not meet leaves slivers along its diagonals).
  float d = mix(length(u), fNgon(u, 4.0), square);
  float still = ramp(t, 0.02, 0.26);
  float shift = still * floor(0.5 - RINGS_SCROLL * uClock0);
  float phase = rings_phaseOf(d, length(p - mass), a.local, 1.0 - still, 1.0 - still, shift);

  // The bands across them: lifted out of sight, then let down to half width. A band's
  // field runs down to a quarter of a band over the scale (the rings' 7 to the frame unit,
  // as they are till the last step), so a lift of that much just hides them, and the
  // width of the hairline is then in step with the lift.
  float crossing = liftBand(fStripes(min(abs(u.x), abs(u.y)), 0.5), 0.26 / 7.0 * (1.0 - cross), 0.04);
  float f = fCheck(fStripes(phase, 0.5), crossing);
  return fXor(f, rings_disc(p, mass, arrive));
}
