import React from 'react';
import { interpolateColors } from 'remotion';

/**
 * The Hit DNA strand, drawn — the same object as the product shots in
 * packages/assets (product/wide/hit-dna.webp, content-intelligence.webp): one
 * glossy brand-blue strand and one pearl strand twisting round a slanted axis,
 * joined by lavender rungs with beads on them.
 *
 * Drawn in screen space as short round-capped segments, back half first, then
 * the rungs, then the front half, so the twist occludes itself correctly as
 * `phase` turns it.
 */
export type Pt = { x: number; y: number };

export const axisPoint = (from: Pt, to: Pt, t: number): Pt => ({
  x: from.x + (to.x - from.x) * t,
  y: from.y + (to.y - from.y) * t,
});

const SAMPLES = 240;
const RUNG_EVERY = 10;

type Seg = { a: Pt; b: Pt; depth: number; strand: 0 | 1 };

export const Helix: React.FC<{
  from: Pt;
  to: Pt;
  radius: number;
  turns: number;
  /** Rotation, radians. Advance it per frame to spin the strand. */
  phase: number;
  thickness: number;
  /** 0→1: how much of the strand is drawn, from `from` downwards. */
  reveal?: number;
}> = ({ from, to, radius, turns, phase, thickness, reveal = 1 }) => {
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  const n = { x: -(to.y - from.y) / len, y: (to.x - from.x) / len };
  const count = Math.max(2, Math.round(SAMPLES * reveal));

  const at = (i: number, strand: 0 | 1) => {
    const t = i / SAMPLES;
    const theta = t * turns * Math.PI * 2 + phase + strand * Math.PI;
    const c = axisPoint(from, to, t);
    const off = radius * Math.sin(theta);
    return { p: { x: c.x + n.x * off, y: c.y + n.y * off }, depth: Math.cos(theta) };
  };

  const segs: Seg[] = [];
  for (const strand of [0, 1] as const) {
    for (let i = 0; i < count - 1; i++) {
      const s0 = at(i, strand);
      const s1 = at(i + 1, strand);
      segs.push({ a: s0.p, b: s1.p, depth: (s0.depth + s1.depth) / 2, strand });
    }
  }

  const width = (depth: number) => thickness * (0.82 + 0.18 * depth);
  const fill = (s: Seg) =>
    s.strand === 0
      ? interpolateColors(s.depth, [-1, 1], ['#9fbaff', '#2463ff'])
      : interpolateColors(s.depth, [-1, 1], ['#dde3ee', '#ffffff']);
  const edge = (s: Seg) => (s.strand === 0 ? interpolateColors(s.depth, [-1, 1], ['#86a4f5', '#1d4fd6']) : '#c9d1e0');

  // Every outline of a pass first, then every fill, so neighbouring segments
  // merge into one smooth tube instead of a string of beads.
  const drawSegs = (list: Seg[]) => (
    <>
      {list.map((s, k) => (
        <line key={`e${k}`} x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y} stroke={edge(s)} strokeWidth={width(s.depth) + 3} strokeLinecap="round" />
      ))}
      {list.map((s, k) => (
        <line key={`f${k}`} x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y} stroke={fill(s)} strokeWidth={width(s.depth)} strokeLinecap="round" />
      ))}
      {list
        .filter((s) => s.depth > 0.15)
        .map((s, k) => (
          <line
            key={`h${k}`}
            x1={s.a.x - n.x * thickness * 0.2}
            y1={s.a.y - n.y * thickness * 0.2 - thickness * 0.12}
            x2={s.b.x - n.x * thickness * 0.2}
            y2={s.b.y - n.y * thickness * 0.2 - thickness * 0.12}
            stroke="rgba(255,255,255,0.55)"
            strokeWidth={width(s.depth) * 0.22}
            strokeLinecap="round"
          />
        ))}
    </>
  );

  const rungs: React.ReactNode[] = [];
  for (let i = RUNG_EVERY / 2; i < count - 1; i += RUNG_EVERY) {
    const a = at(i, 0).p;
    const b = at(i, 1).p;
    const bead = (f: number) => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
    rungs.push(
      <g key={i}>
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#b7c2f6" strokeWidth={thickness * 0.3} strokeLinecap="round" />
        {[0.28, 0.72].map((f) => (
          <circle key={f} cx={bead(f).x} cy={bead(f).y} r={thickness * 0.3} fill="#8d9ff5" stroke="#ffffff" strokeOpacity={0.6} strokeWidth={2} />
        ))}
      </g>,
    );
  }

  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      {drawSegs(segs.filter((s) => s.depth < 0 && s.strand === 1))}
      {drawSegs(segs.filter((s) => s.depth < 0 && s.strand === 0))}
      {rungs}
      {drawSegs(segs.filter((s) => s.depth >= 0 && s.strand === 1))}
      {drawSegs(segs.filter((s) => s.depth >= 0 && s.strand === 0))}
    </svg>
  );
};
