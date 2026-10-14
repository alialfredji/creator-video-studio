/**
 * Deterministic randomness for the kit. Frames render in parallel and out of order, so nothing here
 * touches Math.random or the clock: every value is a pure function of its seed.
 */

/** A string or number seed → a 32-bit integer (FNV-1a for strings). */
export const seedOf = (s: string | number): number => {
  if (typeof s === 'number') return (Math.floor(s) * 2654435761) >>> 0;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/** Integer avalanche hash → [0, 1). */
const mix = (x: number): number => {
  let h = x | 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};

/** Uniform [0, 1) from a seed and up to two integer indices. */
export const hash = (seed: number, i = 0, j = 0): number => mix(seed ^ Math.imul(i | 0, 0x9e3779b1) ^ Math.imul(j | 0, 0x7feb352d));

/** Uniform in [a, b). */
export const rnd = (seed: number, i: number, a = 0, b = 1): number => a + (b - a) * hash(seed, i);

/** Signed uniform in [-1, 1). */
export const srnd = (seed: number, i: number): number => hash(seed, i) * 2 - 1;

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Smooth 1D value noise in [-1, 1]: one lump per unit of x. */
export const noise1 = (x: number, seed: number): number => {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash(seed, i) * 2 - 1;
  const b = hash(seed, i + 1) * 2 - 1;
  return a + (b - a) * smooth(f);
};

/** Two octaves of noise1, a little more organic. */
export const fbm1 = (x: number, seed: number): number => noise1(x, seed) * 0.7 + noise1(x * 2.7 + 13.1, seed ^ 0x5bd1e995) * 0.3;

/** A sum of fixed sines: a continuous, gentle wander for cameras and idles (frame → [-1, 1]). */
export const wander = (t: number, seed: number, speed = 1): number => {
  const p = hash(seed, 1) * Math.PI * 2;
  const q = hash(seed, 2) * Math.PI * 2;
  const r = hash(seed, 3) * Math.PI * 2;
  return (Math.sin(t * 0.021 * speed + p) * 0.5 + Math.sin(t * 0.047 * speed + q) * 0.32 + Math.sin(t * 0.083 * speed + r) * 0.18) / 1;
};
