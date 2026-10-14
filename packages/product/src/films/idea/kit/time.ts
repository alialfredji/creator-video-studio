import React, { createContext, useContext } from 'react';
import { Easing, useCurrentFrame } from 'remotion';

/**
 * Time for a hand-drawn film.
 *
 * - The DRAWING runs on twos: characters, props and their boil change every 2 frames (15 drawings a
 *   second), like classic hand-drawn animation. Pass `twos(frame)` to anything you pose or move.
 * - The CAMERA, light (glows) and type run on ones (30 fps), so pans and zooms stay smooth.
 *
 * Boil seed: `useInk().boil` is `Math.floor(frame / 2)`. Inside a `lib/Warp` the scene's frame is warped,
 * so a slowed hold would boil slower; wrap the warped scene in `<BoilClock>` from OUTSIDE the Warp and
 * the boil keeps the film's own 15 Hz whatever the warp does (React context passes through Freeze).
 */

const BoilContext = createContext<number | null>(null);

/** Provide the film's own frame to every Stroke below (put it outside a Warp). */
export const BoilClock: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  return React.createElement(BoilContext.Provider, { value: frame }, children);
};

/** The frame held for 2 frames: the drawing's clock. */
export const twos = (frame: number): number => Math.floor(frame / 2) * 2;

/** `frame` (ones), `twos` (the drawing's frame) and `boil` (the boil seed: a new drawing every 2 frames). */
export const useInk = () => {
  const frame = useCurrentFrame();
  const clock = useContext(BoilContext);
  return { frame, twos: twos(frame), boil: Math.floor((clock ?? frame) / 2) };
};

export type EaseFn = (u: number) => number;

/**
 * Named eases. `over` and `pop` overshoot (u passes 1, so a pose or a scale overshoots and settles);
 * `snap` is a fast-out for bursts; `hold` jumps at the end of its segment (a pop, a cut in the drawing).
 */
export const EASE = {
  linear: ((u: number) => u) as EaseFn,
  in: Easing.in(Easing.cubic) as EaseFn,
  out: Easing.out(Easing.cubic) as EaseFn,
  inOut: Easing.inOut(Easing.cubic) as EaseFn,
  soft: Easing.inOut(Easing.sin) as EaseFn,
  snap: Easing.out(Easing.poly(5)) as EaseFn,
  whip: Easing.inOut(Easing.poly(5)) as EaseFn,
  over: Easing.out(Easing.back(1.7)) as EaseFn,
  pop: Easing.out(Easing.back(3)) as EaseFn,
  anticip: Easing.in(Easing.back(1.6)) as EaseFn,
  hold: ((u: number) => (u >= 1 ? 1 : 0)) as EaseFn,
} as const;
export type EaseName = keyof typeof EASE;
export const easeOf = (e: EaseFn | EaseName | undefined, dflt: EaseFn = EASE.inOut): EaseFn =>
  e === undefined ? dflt : typeof e === 'function' ? e : EASE[e];

/** 0 → 1 as t goes a → b (clamped), eased. */
export const ramp = (t: number, a: number, b: number, ease: EaseFn | EaseName = 'inOut'): number => {
  if (b <= a) return t >= b ? 1 : 0;
  const u = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a);
  return easeOf(ease)(u);
};

/** A keyframed number: track(t, [[f, v, ease?], …]); each key's ease shapes the move INTO it. */
export const track = (t: number, ks: Array<[number, number, (EaseFn | EaseName)?]>): number => {
  if (ks.length === 0) return 0;
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    if (t < ks[i][0]) {
      const [f0, v0] = ks[i - 1];
      const [f1, v1, e] = ks[i];
      const u = easeOf(e)((t - f0) / (f1 - f0));
      return v0 + (v1 - v0) * u;
    }
  }
  return ks[ks.length - 1][1];
};

/**
 * A damped spring 0 → 1 starting at `at` (frames), deterministic and cheap: `k` sets the speed
 * (frames to about settle ≈ 12 / k), `damp` 0.3 wobbly … 1 critically damped.
 */
export const springAt = (t: number, at: number, k = 1, damp = 0.5): number => {
  const x = (t - at) * 0.35 * k;
  if (x <= 0) return 0;
  const z = Math.min(0.999, Math.max(0.05, damp));
  const w = Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * x * 1.6) * (Math.cos(w * x * 1.6) + (z / w) * Math.sin(w * x * 1.6));
};

/** A decaying wobble after `at` (−1..1 × amp): jiggles, bounces, settle shakes. */
export const jiggle = (t: number, at: number, amp = 1, freq = 0.55, decay = 0.16): number => {
  const x = t - at;
  if (x < 0) return 0;
  return amp * Math.sin(x * freq * Math.PI) * Math.exp(-x * decay);
};
