import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { font, ms } from '../theme';

/**
 * A product-UI card floating in 3D: tipped back, turned slightly away, and
 * drifting for the whole scene so no frame is ever static.
 *
 * `children` is the card's contents (clipped to its rounded corners).
 * `floating` renders in the same 3D space but outside the clip — callout chips
 * that sit above the card on translateZ and parallax against it.
 */
export const Plate: React.FC<{
  width: number;
  height: number;
  children: React.ReactNode;
  floating?: React.ReactNode;
  /** Resting tilt in degrees. */
  tilt?: { x: number; y: number; z: number };
  /** Vertical offset of the plate's centre from the frame's centre. */
  offsetY?: number;
  /** Frames the entrance takes; 0 = already in place on frame 0. */
  enter?: number;
  scale?: number;
}> = ({
  width,
  height,
  children,
  floating,
  tilt = { x: 16, y: -12, z: 5 },
  offsetY = 30,
  enter = 16,
  scale = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const inP =
    enter === 0
      ? 1
      : spring({ frame, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: enter });

  // Continuous drift: a slow turn and push across the whole scene.
  const t = interpolate(frame, [0, durationInFrames], [0, 1]);

  return (
    <AbsoluteFill
      style={{ justifyContent: 'center', alignItems: 'center', perspective: 2600 }}
    >
      <div
        style={{
          position: 'relative',
          width,
          height,
          transformStyle: 'preserve-3d',
          opacity: Math.min(1, inP * 1.4),
          transform: [
            `translateY(${offsetY + (1 - inP) * 140}px)`,
            `translateX(${interpolate(t, [0, 1], [30, -30])}px)`,
            `rotateX(${tilt.x + (1 - inP) * 10}deg)`,
            `rotateY(${tilt.y + interpolate(t, [0, 1], [2, -2])}deg)`,
            `rotateZ(${tilt.z + interpolate(t, [0, 1], [-0.6, 0.6])}deg)`,
            `scale(${scale * interpolate(t, [0, 1], [0.97, 1.03])})`,
          ].join(' '),
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: ms.white,
            borderRadius: 30,
            border: `1px solid ${ms.line}`,
            boxShadow:
              '0 60px 120px rgba(29,29,31,0.10), 0 12px 32px rgba(29,29,31,0.06)',
            overflow: 'hidden',
            fontFamily: font.sans,
            color: ms.ink,
          }}
        >
          {children}
        </div>
        {floating}
      </div>
    </AbsoluteFill>
  );
};

/**
 * A callout that pops off the card toward the camera.
 * Coordinates are in the card's own pixel space.
 */
export const Chip: React.FC<{
  at: number;
  x: number;
  y: number;
  /** Height above the card, in px. More = more parallax. */
  z?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ at, x, y, z = 90, children, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({
    frame: frame - at,
    fps,
    config: { damping: 14, mass: 0.6, stiffness: 170 },
    durationInFrames: 22,
  });

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translateZ(${z * Math.min(1, p)}px) scale(${interpolate(p, [0, 1], [0.6, 1])})`,
        transformOrigin: 'left center',
        opacity: Math.min(1, p * 1.6),
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '20px 28px',
        background: ms.white,
        borderRadius: 22,
        border: `1px solid ${ms.line}`,
        boxShadow:
          '0 30px 60px rgba(29,29,31,0.14), 0 6px 16px rgba(29,29,31,0.08)',
        fontFamily: font.sans,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Label + value, the standard chip body. `size` is the value's font size. */
export const Fact: React.FC<{ label: string; value: string; size?: number }> = ({ label, value, size = 48 }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
    <div style={{ fontSize: 28, fontWeight: 500, color: ms.grey, letterSpacing: '0.01em' }}>
      {label}
    </div>
    <div style={{ fontSize: size, fontWeight: 600, color: ms.ink, letterSpacing: '-0.025em' }}>
      {value}
    </div>
  </div>
);
