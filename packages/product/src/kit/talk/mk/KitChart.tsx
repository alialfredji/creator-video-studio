import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { ms } from '../../../theme';
import chart from '../../../films/talk/media-kit/hero-chart.json';
import { clamp } from './common';

/**
 * The kit's hero chart, drawn from the real path the public page rendered
 * (hero-chart.json, 32 points, pulled 2026-10-11): one solid stroke over a flat
 * translucent fill, three hairlines, an end dot. The line draws on from `at`.
 */
export const KitChart: React.FC<{ width: number; height: number; at?: number; len?: number; color?: string }> = ({ width, height, at = 0, len = 30, color = ms.logo.c }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + len], [0, 1], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 2) });
  const [vw, vh] = chart.viewBox;
  const pts = (chart.points as [number, number][]).map(([x, y]) => [(x / vw) * width, (y / vh) * height] as const);
  const n = Math.max(2, Math.ceil(pts.length * p));
  const shown = pts.slice(0, n);
  const d = shown.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const last = shown[shown.length - 1];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: 'block', overflow: 'visible' }}>
      {[0.25, 0.5, 0.75].map((f) => <line key={f} x1={0} x2={width} y1={height * f} y2={height * f} stroke={ms.line} strokeWidth={1} />)}
      <line x1={0} x2={width} y1={height - 1} y2={height - 1} stroke={ms.line} strokeWidth={1.5} />
      <path d={`${d} L${last[0].toFixed(1)},${height} L${shown[0][0].toFixed(1)},${height} Z`} fill={color} fillOpacity={0.08} />
      <path d={d} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r={7} fill={color} stroke={ms.white} strokeWidth={3} />
    </svg>
  );
};
