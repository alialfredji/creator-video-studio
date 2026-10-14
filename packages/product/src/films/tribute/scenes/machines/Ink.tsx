import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from 'remotion';
import { MotionBlur } from './blur';

/**
 * The idea erupting: the ink still (a drop of blue ink blooming in water, on black) bursts out of the dot.
 *
 * The still's own drop, the bead at its heart, is locked to the dot's position (P, canvas px) for the
 * whole shot: on the eruption's first frame the still is so small that the bead is exactly the dot's size,
 * then it opens up around it, fast, to full bleed, and keeps a slow push. So the dot doesn't move; the ink
 * comes out of it. The bead is the full stop of the line that lands with it.
 *
 * The still's surround is pure black, so it sits on a black ground with no seam at any scale. While it is
 * small, a soft round mask hides its straight edges (the bloom touches its top edge).
 */
const clampX = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export type InkSpec = {
  src: string;
  /** The still's size and its bead (centre and diameter), in the still's own pixels. */
  size: { w: number; h: number };
  bead: { x: number; y: number; d: number };
  /** Where the bead sits on the canvas. */
  P: { x: number; y: number };
  /** Frames: the eruption starts, is open, and the shot ends. */
  at: number;
  open: number;
  end: number;
  /** The dot's diameter it erupts from, and the still's scale (canvas px per still px) when open and at the end. */
  dFrom: number;
  sOpen: number;
  sEnd: number;
};

export const inkScaleAt = (f: number, k: InkSpec) => {
  const s0 = k.dFrom / k.bead.d;
  if (f <= k.open) return s0 + (k.sOpen - s0) * interpolate(f, [k.at, k.open], [0, 1], { ...clampX, easing: Easing.out(Easing.exp) });
  return k.sOpen + (k.sEnd - k.sOpen) * interpolate(f, [k.open, k.end], [0, 1], { ...clampX, easing: Easing.inOut(Easing.sin) });
};

/** The ink's grade: deeper than the still as made, so white type reads on the bloom; the blue stays the blue. */
const INK_GRADE = 'brightness(0.74) contrast(1.16) saturate(1.12)';

const Still: React.FC<{ k: InkSpec }> = ({ k }) => {
  const f = useCurrentFrame();
  const s = inkScaleAt(f, k);
  const u = interpolate(f, [k.at, k.open], [0, 1], clampX);
  const left = k.P.x - k.bead.x * s;
  const top = k.P.y - k.bead.y * s;
  // The mask opens faster than the still grows: past the still's edges while small, past the frame once open.
  const R = k.bead.y * s * (1.1 + 3 * u * u);
  const mask = u < 1 ? `radial-gradient(circle ${R.toFixed(1)}px at ${k.P.x}px ${k.P.y}px, #000 62%, transparent 100%)` : undefined;
  return (
    <AbsoluteFill style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}>
      <Img
        src={k.src}
        style={{
          position: 'absolute',
          left,
          top,
          width: k.size.w * s,
          height: k.size.h * s,
          filter: INK_GRADE,
        }}
      />
    </AbsoluteFill>
  );
};

export const Ink: React.FC<{ k: InkSpec }> = ({ k }) => {
  const f = useCurrentFrame();
  if (f < k.at) return null;
  // Blur only while it bursts open; once open it is a still that barely moves.
  const fast = f < k.at + Math.round((k.open - k.at) * 0.7);
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <MotionBlur samples={fast ? 5 : 1}>
        <Still k={k} />
      </MotionBlur>
    </AbsoluteFill>
  );
};
