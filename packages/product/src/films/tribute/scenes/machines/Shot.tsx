import React from 'react';
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from 'remotion';
import { H, W } from '../../look';

/**
 * One cinematic still, full bleed, graded and driven forward: the machine montage's shot.
 *
 * Cover-fit at 1920×1080 (the stills are 2752×1536, so a push-in has room before it softens), then a dolly
 * toward `focus` (the still's vanishing point, as fractions of the frame): a punch on the cut, half the push
 * in the first quarter of the shot, then a steady drive to the end, so the camera never stops.
 *
 * The grade is the machine's: cold and drained. `sat` is how much colour is left (1 = the still as made).
 */
const clampX = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export type ShotSpec = {
  src: string;
  /** Scene frames [from, to). */
  from: number;
  to: number;
  /** The vanishing point the camera drives toward, as fractions of the frame. */
  focus: { x: number; y: number };
  /** Scale at the cut and at the end of the shot. */
  push: readonly [number, number];
  /** Colour left in it (the drain runs shot to shot). */
  sat: number;
  /** Exposure. */
  bright?: number;
};

/** Progress of the dolly at u ∈ [0, 1]: a punch (exponential) plus a steady drive, 0 → 1. */
export const dolly = (u: number) => {
  const k = 6;
  const x = Math.min(1, Math.max(0, u));
  return 0.5 * ((1 - Math.exp(-k * x)) / (1 - Math.exp(-k))) + 0.5 * x;
};

/** The dolly's speed at u (d progress / du): highest on the cut. */
export const dollySpeed = (u: number) => {
  const k = 6;
  const x = Math.min(1, Math.max(0, u));
  return 0.5 * ((k * Math.exp(-k * x)) / (1 - Math.exp(-k))) + 0.5;
};

/** The machine grade as a CSS filter. */
export const machineGrade = (sat: number, bright = 0.86) => `saturate(${sat.toFixed(3)}) contrast(1.18) brightness(${bright.toFixed(3)})`;

export const Shot: React.FC<{ s: ShotSpec }> = ({ s }) => {
  const frame = useCurrentFrame();
  const u = interpolate(frame, [s.from, s.to], [0, 1], clampX);
  const scale = s.push[0] + (s.push[1] - s.push[0]) * dolly(u);
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Img
        src={s.src}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: W,
          height: H,
          objectFit: 'cover',
          transformOrigin: `${(s.focus.x * 100).toFixed(2)}% ${(s.focus.y * 100).toFixed(2)}%`,
          transform: `scale(${scale.toFixed(5)})`,
          filter: machineGrade(s.sat, s.bright),
        }}
      />
    </AbsoluteFill>
  );
};
