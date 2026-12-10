// The one source of chance. Everything that varies between chapters (which
// tiles flip first, where the slow turn starts) is drawn from a seed, so the same
// timeline gives the same film every run, and a picture test can hold it.

/** A seeded generator returning floats in [0, 1). Mulberry32. */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable float in [0, 1) for a seed and an index, without keeping state. */
export function hashSeed(seed: number, index: number): number {
  return createRandom((seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0)();
}
