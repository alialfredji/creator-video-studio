import { Easing, interpolate } from 'remotion';

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** A bump that rises to 1 at `at` in `up` frames and falls away over `down` (0 outside). */
export const bump = (f: number, at: number, up: number, down: number) =>
  f < at - up || f > at + down
    ? 0
    : f < at
      ? interpolate(f, [at - up, at], [0, 1], { easing: Easing.out(Easing.quad) })
      : interpolate(f, [at, at + down], [1, 0], { easing: Easing.out(Easing.cubic) });

/** A soft radial falloff (close to a Gaussian), so a light has no visible edge: [% of radius, strength]. */
export const FALL: Array<[number, number]> = [
  [0, 1],
  [12, 0.88],
  [25, 0.64],
  [38, 0.4],
  [52, 0.2],
  [66, 0.08],
  [82, 0.02],
  [100, 0],
];
export const falloff = (rgb: string, a: number) => FALL.map(([pct, k]) => `rgba(${rgb},${(a * k).toFixed(4)}) ${pct}%`).join(', ');
/** The falloff's strength at `pct` % of its radius. */
export const fallAt = (pct: number) =>
  interpolate(
    pct,
    FALL.map((s) => s[0]),
    FALL.map((s) => s[1]),
    clamp,
  );

type P = { x: number; y: number };
export const bez = (p0: P, p1: P, p2: P, t: number): P => {
  const u = 1 - t;
  return { x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y };
};
