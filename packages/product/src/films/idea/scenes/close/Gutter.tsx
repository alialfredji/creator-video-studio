import React, { useId } from 'react';
import { SPINE_X } from './handin';

/**
 * The notebook's gutter, a soft shade into the spine on both sides: the same drawing as Memory's
 * (memory/Pages `Gutter`), with its height given (`y0`…`y1`), for the card, which shows more of the page.
 */
export const Gutter: React.FC<{ y0: number; y1: number; opacity?: number }> = ({ y0, y1, opacity = 1 }) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const h = y1 - y0;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`gr${uid}`} x1={SPINE_X} y1="0" x2={SPINE_X + 120} y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#54422a" stopOpacity={0.2} />
          <stop offset="0.25" stopColor="#54422a" stopOpacity={0.08} />
          <stop offset="1" stopColor="#54422a" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`gl${uid}`} x1={SPINE_X} y1="0" x2={SPINE_X - 70} y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#54422a" stopOpacity={0.16} />
          <stop offset="1" stopColor="#54422a" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect x={SPINE_X} y={y0} width={120} height={h} fill={`url(#gr${uid})`} />
      <rect x={SPINE_X - 70} y={y0} width={70} height={h} fill={`url(#gl${uid})`} />
      <rect x={SPINE_X - 1} y={y0} width={2} height={h} fill="#54422a" opacity={0.12} />
    </g>
  );
};
