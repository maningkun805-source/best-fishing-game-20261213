// Seeded PRNG (mulberry32) so ?seed= and the screenshot staging are
// deterministic, plus a tiny hash for per-object decoration.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
  };
}

/** Stable 0..1 hash of an integer, for reeds, stars, plank grain. */
export function hash01(n) {
  let x = (n * 2654435761) >>> 0;
  x ^= x >> 13;
  x = Math.imul(x, 1274126177);
  x ^= x >> 16;
  return (x >>> 0) / 4294967296;
}
