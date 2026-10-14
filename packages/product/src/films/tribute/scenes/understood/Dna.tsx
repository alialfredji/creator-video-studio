import React from 'react';
import { AbsoluteFill, Img, interpolateColors, staticFile, useCurrentFrame } from 'remotion';
import { hitDna } from '../../../../data/memory';
import { add, basis, camAt, dot, mul, norm, project, sub, v3, type CamKey, type P2, type V3, H, W, NEAR } from './cam3d';

/**
 * His Hit DNA (S10HitDna / lib/Helix.tsx, the product's strand language), in 3D for the night: one glossy
 * brand-blue strand and one pearl strand twisting round an axis, lavender rungs with beads, and his hit
 * posts (the strands' evidence, hitDna) riding on it. Drawn like Helix.tsx (back halves, then rungs,
 * then front halves, outlines before fills so the tube is smooth), but every point is projected, so the
 * camera can fly along it. On the dark the far side sinks into the night instead of fading to white.
 */

/** The helix in world space: along x, rising gently to the east. */
export const HELIX = {
  a: v3(-2600, 0, -720),
  b: v3(2600, 0, 720),
  radius: 300,
  thickness: 74,
  turns: 6.4,
  samples: 560,
  rungEvery: 10,
};

const AXIS = sub(HELIX.b, HELIX.a);
const D = norm(AXIS);
const N1 = norm(v3(-D.z, 0, D.x));
const N2 = norm(v3(D.y * N1.z - D.z * N1.y, D.z * N1.x - D.x * N1.z, D.x * N1.y - D.y * N1.x));
const axisAt = (t: number): V3 => add(HELIX.a, mul(AXIS, t));
const strandAt = (t: number, strand: 0 | 1, phase: number) => {
  const th = t * HELIX.turns * Math.PI * 2 + phase + strand * Math.PI;
  const radial = add(mul(N1, Math.cos(th)), mul(N2, Math.sin(th)));
  return { p: add(axisAt(t), mul(radial, HELIX.radius)), radial };
};

/** His hit posts, the evidence behind the three strands (hitDna, built 2026-09-21): images only, no figures. */
const POSTS = hitDna.strands.flatMap((s) => s.evidence.map((e) => `posts/${e.key}.jpg`));
/** Where each post rides: along the helix (t) and on which strand. */
const RIDERS = POSTS.map((src, i) => ({ src, t: 0.1 + i * 0.1, strand: (i % 2) as 0 | 1 }));
const CARD = { w: 250, h: 333 };

type Seg = { a: P2; b: P2; depth: number; strand: 0 | 1; t: number };

/** Night colours by how much a point faces the camera (depth -1 back … 1 front). */
const blueFill = (d: number) => interpolateColors(d, [-1, 0, 1], ['#16306f', '#2457d8', '#3d86ff']);
const blueEdge = (d: number) => interpolateColors(d, [-1, 1], ['#0c1d4a', '#1d4fd6']);
const pearlFill = (d: number) => interpolateColors(d, [-1, 0, 1], ['#3c4456', '#b7c0d2', '#ffffff']);
const pearlEdge = (d: number) => interpolateColors(d, [-1, 1], ['#262c3a', '#c9d1e0']);

export type Pulse = { at: number; dur: number };

/**
 * `focus`: depth (world units) the lens is focused at; posts nearer or further go soft (a real lens's depth
 * of field), so a post close to the camera never puts its own words beside the line.
 */
export const Dna: React.FC<{
  keys: CamKey[];
  offset?: number;
  easing?: (t: number) => number;
  spin?: number;
  pulses?: Pulse[];
  focus?: number;
  dof?: number;
  /** Posts nearer than this (world units) dissolve before they reach the lens. */
  near?: number;
}> = ({ keys, offset = 0, easing, spin = -0.1, pulses = [], focus = 1300, dof = 0.012, near = 0 }) => {
  const frame = useCurrentFrame() + offset;
  const b = basis(camAt(keys, frame, easing));
  const camPos = v3(b.cam.x, b.cam.y, b.cam.z);
  const phase = frame * spin;

  // A pulse of light runs along both strands from end to end on a kick.
  const glowAt = (t: number) =>
    pulses.reduce((m, p) => {
      const head = (frame - p.at) / p.dur;
      if (head < -0.1 || head > 1.3) return m;
      return Math.max(m, Math.exp(-Math.pow((t - head) / 0.07, 2)) * (head < 1.15 ? 1 : (1.3 - head) / 0.15));
    }, 0);

  const segs: Seg[] = [];
  for (const strand of [0, 1] as const) {
    let prev: { p: P2; depth: number } | null = null;
    for (let i = 0; i <= HELIX.samples; i++) {
      const t = i / HELIX.samples;
      const s = strandAt(t, strand, phase);
      const pp = project(b, s.p);
      const toCam = norm(sub(camPos, axisAt(t)));
      const depth = dot(s.radial, toCam);
      const cur = { p: pp, depth };
      if (prev && prev.p.z > NEAR && pp.z > NEAR) segs.push({ a: prev.p, b: pp, depth: (prev.depth + depth) / 2, strand, t });
      prev = cur;
    }
  }
  const onScreen = (s: Seg) => {
    const m = 200;
    return !((s.a.x < -m && s.b.x < -m) || (s.a.x > W + m && s.b.x > W + m) || (s.a.y < -m && s.b.y < -m) || (s.a.y > H + m && s.b.y > H + m));
  };
  const vis = segs.filter(onScreen);
  const width = (s: Seg) => HELIX.thickness * ((s.a.s + s.b.s) / 2) * (0.84 + 0.16 * s.depth);

  const drawPass = (list: Seg[], key: string) => (
    <g key={key}>
      {list.map((s, k) => (
        <line key={`e${k}`} x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y} stroke={s.strand === 0 ? blueEdge(s.depth) : pearlEdge(s.depth)} strokeWidth={width(s) + 3} strokeLinecap="round" />
      ))}
      {list.map((s, k) => {
        const g = glowAt(s.t);
        const base = s.strand === 0 ? blueFill(s.depth) : pearlFill(s.depth);
        return (
          <line
            key={`f${k}`}
            x1={s.a.x}
            y1={s.a.y}
            x2={s.b.x}
            y2={s.b.y}
            stroke={g > 0.02 ? interpolateColors(g, [0, 1], [base, s.strand === 0 ? '#9fe3ff' : '#ffffff']) : base}
            strokeWidth={width(s)}
            strokeLinecap="round"
          />
        );
      })}
      {list
        .filter((s) => s.depth > 0.15)
        .map((s, k) => {
          const w = width(s);
          return (
            <line
              key={`h${k}`}
              x1={s.a.x - w * 0.16}
              y1={s.a.y - w * 0.2}
              x2={s.b.x - w * 0.16}
              y2={s.b.y - w * 0.2}
              stroke={`rgba(255,255,255,${s.strand === 0 ? 0.5 : 0.7})`}
              strokeWidth={w * 0.2}
              strokeLinecap="round"
            />
          );
        })}
    </g>
  );

  // Rungs with their two beads, between the halves.
  const rungs: React.ReactNode[] = [];
  for (let i = HELIX.rungEvery / 2; i < HELIX.samples; i += HELIX.rungEvery) {
    const t = i / HELIX.samples;
    const pa = project(b, strandAt(t, 0, phase).p);
    const pb = project(b, strandAt(t, 1, phase).p);
    if (pa.z <= NEAR || pb.z <= NEAR) continue;
    if ((pa.x < -100 && pb.x < -100) || (pa.x > W + 100 && pb.x > W + 100) || (pa.y < -100 && pb.y < -100) || (pa.y > H + 100 && pb.y > H + 100)) continue;
    const sc = (pa.s + pb.s) / 2;
    const g = glowAt(t);
    const bead = (f: number) => ({ x: pa.x + (pb.x - pa.x) * f, y: pa.y + (pb.y - pa.y) * f });
    rungs.push(
      <g key={i}>
        <line x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke={g > 0.02 ? interpolateColors(g, [0, 1], ['#8f9ce0', '#e6f6ff']) : '#8f9ce0'} strokeWidth={HELIX.thickness * 0.28 * sc} strokeLinecap="round" opacity={0.92} />
        {[0.28, 0.72].map((f) => (
          <circle key={f} cx={bead(f).x} cy={bead(f).y} r={HELIX.thickness * 0.28 * sc} fill={g > 0.02 ? interpolateColors(g, [0, 1], ['#7d8ff0', '#ffffff']) : '#7d8ff0'} stroke="rgba(255,255,255,0.6)" strokeWidth={2} />
        ))}
      </g>,
    );
  }

  // His posts riding the strands: billboards just outside the strand, sorted far to near.
  const cards = RIDERS.map((r, k) => {
    const s = strandAt(r.t, r.strand, phase);
    const centre = add(s.p, mul(s.radial, CARD.h * 0.62));
    const p = project(b, centre);
    const depth = dot(s.radial, norm(sub(camPos, axisAt(r.t))));
    return { k, src: r.src, p, depth };
  })
    .filter((c) => c.p.z > NEAR + 40)
    .sort((x, y) => y.p.z - x.p.z);
  const card = (c: (typeof cards)[number]) => {
    const w = CARD.w * c.p.s;
    const h = CARD.h * c.p.s;
    if (c.p.x + w < -50 || c.p.x - w > W + 50 || c.p.y + h < -50 || c.p.y - h > H + 50) return null;
    const dim = 0.55 + 0.45 * Math.max(0, (c.depth + 1) / 2);
    const soft = Math.min(22, Math.abs(c.p.z - focus) * dof * Math.max(1, c.p.s));
    const fade = near > 0 ? Math.min(1, Math.max(0, (c.p.z - near) / (near * 0.4))) : 1;
    if (fade <= 0.01) return null;
    return (
      <div
        key={c.k}
        style={{
          position: 'absolute',
          left: c.p.x - w / 2,
          top: c.p.y - h / 2,
          width: w,
          height: h,
          borderRadius: 18 * c.p.s,
          overflow: 'hidden',
          opacity: fade,
          boxShadow: `0 ${20 * c.p.s}px ${60 * c.p.s}px rgba(0,0,0,0.5), 0 0 ${40 * c.p.s}px rgba(61,155,249,0.45)`,
          outline: `${Math.max(1, 3 * c.p.s)}px solid rgba(255,255,255,0.85)`,
        }}
      >
        <Img
          src={staticFile(c.src)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', filter: `brightness(${dim.toFixed(3)})${soft > 0.5 ? ` blur(${soft.toFixed(1)}px)` : ''}` }}
        />
      </div>
    );
  };

  const back = vis.filter((s) => s.depth < 0);
  const front = vis.filter((s) => s.depth >= 0);
  return (
    <AbsoluteFill>
      {/* the strands' glow on the dark */}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, filter: 'blur(26px)', opacity: 0.75 }}>
        {front.map((s, k) => (
          <line key={k} x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y} stroke={s.strand === 0 ? '#2f7bff' : '#9fc2ff'} strokeWidth={width(s) * 1.6} strokeLinecap="round" />
        ))}
      </svg>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {drawPass(back.filter((s) => s.strand === 1), 'b1')}
        {drawPass(back.filter((s) => s.strand === 0), 'b0')}
      </svg>
      {cards.filter((c) => c.depth < 0).map(card)}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {rungs}
        {drawPass(front.filter((s) => s.strand === 1), 'f1')}
        {drawPass(front.filter((s) => s.strand === 0), 'f0')}
      </svg>
      {cards.filter((c) => c.depth >= 0).map(card)}
    </AbsoluteFill>
  );
};
