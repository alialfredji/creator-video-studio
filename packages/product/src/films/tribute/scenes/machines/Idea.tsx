import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { logoGradient } from '../../../../theme';
import { springs } from '../../look';

/**
 * The idea, in the dark: the blue full stop of "Except one thing.", the only colour on screen.
 *
 * It pops in as its line lands, breathes on the kicks while the line is read, and stays where it is when
 * the words go. Alone, it gathers itself (a small draw-in, its light building) for half a beat, and on
 * the eruption's beat it hands over to the ink: the ink still's own bead opens out of exactly this spot,
 * at exactly this size (Ink.tsx), and the dot fades into it.
 */
const clampX = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export type DotTiming = {
  /** The stop pops in (two frames before its line has fully arrived, as look.tsx's Line does). */
  pop: number;
  /** The kicks it breathes on while the line is read. */
  kicks: readonly number[];
  /** Its words are gone: it is alone. */
  alone: number;
  /** The ink erupts out of it. */
  erupt: number;
};

/** A breath: in over `rise` frames, out over the rest of the beat. */
const breath = (x: number, rise = 3, fall = 5) => {
  if (x < 0) return 0;
  if (x < rise) return Math.pow(Math.sin((x / rise) * (Math.PI / 2)), 2);
  return Math.exp(-(x - rise) / fall);
};

const n1 = (v: number) => v.toFixed(1);
const n3 = (v: number) => v.toFixed(3);

/** Soft light as a radial gradient with a Gaussian falloff (a box-shadow this wide is clipped to a square in Chrome). */
export const light = (x: number, y: number, r: number, alpha: number, from = 0) => {
  const stops = Array.from({ length: 9 }, (_, i) => {
    const k = i / 8;
    const fall = Math.exp(-4.2 * k * k) * (1 - k);
    const rgb = k < 0.35 ? '61,155,249' : '37,110,255';
    return `rgba(${rgb},${n3(alpha * fall)}) ${n1(from + (r - from) * k)}px`;
  });
  return `radial-gradient(circle ${n1(r)}px at ${n1(x)}px ${n1(y)}px, ${stops.join(', ')})`;
};

export const dotState = (f: number, fps: number, t: DotTiming) => {
  const pop = f < t.pop ? 0 : spring({ frame: f - t.pop, fps, config: springs.dot, durationInFrames: 16 });
  const env = t.kicks.reduce((n, k) => n + breath(f - k), 0);
  // Alone: it draws in a little while its light builds, ready to burst.
  const gather = interpolate(f, [t.alone, t.erupt], [0, 1], { ...clampX, easing: (x) => x * x });
  // The hand-off: the ink's bead takes over within three frames.
  const fade = interpolate(f, [t.erupt, t.erupt + 3], [1, 0], clampX);
  return { scale: pop * (1 + 0.06 * env) * (1 - 0.1 * gather), glow: (1 + 0.5 * env) * (1 + 1.6 * gather), fade };
};

export const Dot: React.FC<{ x: number; y: number; d: number; t: DotTiming }> = ({ x, y, d: d0, t }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const st = dotState(f, fps, t);
  const d = d0 * st.scale;
  if (d <= 0.2 || st.fade <= 0) return null;
  const g = st.glow;
  const shadow = `0 0 ${n1(0.55 * d * g)}px ${n1(0.08 * d * g)}px rgba(61,155,249,${n3(Math.min(0.9, 0.55 * g))}), 0 0 ${n1(1.5 * d * g)}px rgba(37,110,255,${n3(Math.min(0.7, 0.35 * g))})`;
  return (
    <AbsoluteFill style={{ opacity: st.fade }}>
      <AbsoluteFill style={{ background: light(x, y, 9 * d * Math.sqrt(g), Math.min(0.35, 0.12 * g), d * 0.45) }} />
      <div style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, width: d, height: d, borderRadius: '50%', background: logoGradient, boxShadow: shadow }} />
    </AbsoluteFill>
  );
};
