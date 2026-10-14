import React from 'react';
import { logoGradient } from '../theme';

/**
 * The MySocial mark: three circles in a triangle.
 *
 * Geometry comes straight from the source SVG (5000×5000 viewBox): centres at
 * (2502, 1294), (1107, 3706) and (3892, 3706), radius 1068. Stored here as
 * fractions of the mark's box so any scene can place the dots individually —
 * which is what lets the three word-card full stops fly together and become it.
 */
export const LOGO_DOTS = [
  { u: 0.2214, v: 0.7412 }, // bottom-left  ← "Remember."
  { u: 0.5004, v: 0.2588 }, // top          ← "Understand."
  { u: 0.7784, v: 0.7412 }, // bottom-right ← "Create."
] as const;

/** Dot diameter as a fraction of the mark's box. */
export const LOGO_DOT_D = 0.4272;

/**
 * Where the recap hands the assembled mark to the end card. Both scenes read
 * this, so the cut between them is invisible.
 */
export const LOGO_HANDOFF = { cx: 960, cy: 540, size: 260 } as const;

export const Dot: React.FC<{ size: number; style?: React.CSSProperties }> = ({
  size,
  style,
}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: '50%',
      background: logoGradient,
      flexShrink: 0,
      ...style,
    }}
  />
);

/** Absolute position of dot `i` of a mark centred at (cx, cy) with box `size`. */
export const logoDotCentre = (
  i: number,
  cx: number,
  cy: number,
  size: number,
): { x: number; y: number } => ({
  x: cx + (LOGO_DOTS[i].u - 0.5) * size,
  y: cy + (LOGO_DOTS[i].v - 0.5) * size,
});

/**
 * The mark, with an optional per-dot 0→1 `pop` so it can assemble itself.
 */
export const LogoMark: React.FC<{
  size: number;
  pop?: [number, number, number];
  style?: React.CSSProperties;
}> = ({ size, pop = [1, 1, 1], style }) => {
  const d = size * LOGO_DOT_D;
  return (
    <div style={{ position: 'relative', width: size, height: size, ...style }}>
      {LOGO_DOTS.map((p, i) => (
        <Dot
          key={i}
          size={d}
          style={{
            position: 'absolute',
            left: p.u * size - d / 2,
            top: p.v * size - d / 2,
            scale: String(pop[i]),
            opacity: Math.min(1, pop[i] * 1.5),
          }}
        />
      ))}
    </div>
  );
};
