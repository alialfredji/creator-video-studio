import React from 'react';
import { random } from 'remotion';
import { BRAND_BLUE, BRAND_CYAN } from './Scan';

/**
 * A power-up aura in the brand's own blue: flame tongues licking upward
 * round an ellipse, a white-hot core, sparks and rising motes once it's
 * charged. `power` 0→1 scales everything; at 0 nothing is drawn.
 *
 * Flicker is a sum of sines with fixed per-tongue phases, so it is fully
 * deterministic per frame (renders are repeatable and parallel-safe).
 */
const TONGUES = 64;

const flicker = (theta: number, t: number, seed: number) =>
  0.5 +
  0.22 * Math.sin(theta * 5 + t * 9.1 + seed) +
  0.16 * Math.sin(theta * 11 - t * 13.7 + seed * 2.3) +
  0.12 * Math.sin(theta * 17 + t * 21.3 + seed * 0.7);

const flamePath = (cx: number, cy: number, rx: number, ry: number, power: number, t: number, reach: number, seed: number) => {
  const pts: string[] = [];
  for (let k = 0; k <= TONGUES; k++) {
    const theta = (k / TONGUES) * Math.PI * 2;
    const up = Math.max(0, -Math.sin(theta)); // 1 at the top, 0 across the lower half
    const f = flicker(theta, t, seed);
    // Alternate tips and roots so the outline reads as separate tongues.
    const tip = k % 2 === 0 ? 1 : 0.55;
    const grow = 1 + power * reach * tip * (0.35 + 0.65 * f) * (0.35 + 1.4 * up * up);
    const x = cx + Math.cos(theta) * rx * (1 + power * 0.06 * f);
    const y = cy + Math.sin(theta) * ry * grow - up * power * reach * 40 * f;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `M${pts.join(' L')} Z`;
};

export const Aura: React.FC<{ cx: number; cy: number; rx: number; ry: number; power: number; frame: number }> = ({
  cx,
  cy,
  rx,
  ry,
  power,
  frame,
}) => {
  if (power <= 0.001) return null;
  const t = frame / 30;
  const layers = [
    { color: BRAND_CYAN, opacity: 0.45, reach: 1.15, blur: 22, scale: 1.18, seed: 1 },
    { color: BRAND_BLUE, opacity: 0.6, reach: 0.85, blur: 10, scale: 1.04, seed: 2 },
    { color: '#bff0ff', opacity: 0.75, reach: 0.55, blur: 5, scale: 0.9, seed: 3 },
  ];

  // Sparks: short zigzags that jump position every 3 frames once charged.
  const bolts =
    power > 0.55
      ? [0, 1, 2].map((b) => {
          const step = Math.floor(frame / 3);
          const ang = random(`bolt-a-${b}-${step}`) * Math.PI * 2;
          const r0 = 0.75 + random(`bolt-r-${b}-${step}`) * 0.3;
          let x = cx + Math.cos(ang) * rx * r0;
          let y = cy + Math.sin(ang) * ry * r0;
          const pts = [`${x},${y}`];
          for (let s = 0; s < 5; s++) {
            x += Math.cos(ang) * 26 + (random(`bolt-x-${b}-${step}-${s}`) - 0.5) * 44;
            y += Math.sin(ang) * 26 + (random(`bolt-y-${b}-${step}-${s}`) - 0.5) * 44;
            pts.push(`${x},${y}`);
          }
          return pts.join(' ');
        })
      : [];

  // Motes rising through the aura.
  const motes = Array.from({ length: 36 }, (_, m) => {
    const speed = 60 + random(`mote-s-${m}`) * 90;
    const span = ry * 3;
    const y = cy + ry - ((t * speed + random(`mote-o-${m}`) * span) % span);
    const x = cx + (random(`mote-x-${m}`) - 0.5) * rx * 2.3 + Math.sin(t * 3 + m) * 8;
    const life = 1 - (cy + ry - y) / span;
    return { x, y, r: 2 + random(`mote-r-${m}`) * 3, o: life };
  });

  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible', mixBlendMode: 'screen' }}>
      <defs>
        {layers.map((l, i) => (
          <filter key={i} id={`aura-blur-${i}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={l.blur} />
          </filter>
        ))}
        <filter id="aura-bolt" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={3} result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="aura-core">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.9} />
          <stop offset="60%" stopColor={BRAND_CYAN} stopOpacity={0.35} />
          <stop offset="100%" stopColor={BRAND_BLUE} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={cx} cy={cy} rx={rx * (1.1 + power * 0.5)} ry={ry * (1.1 + power * 0.6)} fill="url(#aura-core)" opacity={power * 0.8} />
      {layers.map((l, i) => (
        <path
          key={i}
          d={flamePath(cx, cy, rx * l.scale, ry * l.scale, power, t + i * 0.37, l.reach, l.seed)}
          fill={l.color}
          opacity={l.opacity * Math.min(1, power * 1.4)}
          filter={`url(#aura-blur-${i})`}
        />
      ))}
      {motes.map((m, i) => (
        <circle key={i} cx={m.x} cy={m.y} r={m.r} fill="#dff8ff" opacity={m.o * power * 0.9} />
      ))}
      {bolts.map((pts, i) => (
        <polyline key={i} points={pts} fill="none" stroke="#e6fbff" strokeWidth={3} strokeLinejoin="round" filter="url(#aura-bolt)" opacity={Math.min(1, (power - 0.55) * 3)} />
      ))}
    </svg>
  );
};
