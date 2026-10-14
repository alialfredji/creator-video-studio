import React from 'react';
import { AbsoluteFill, interpolate, random } from 'remotion';
import { dotGlow } from '../../look';
import { logoGradient } from '../../../../theme';
import { bez, clamp } from './util';
import { markX } from './marks';

/**
 * The beam of everything the creator made, arriving from Understood (it rushes toward screen right): a
 * comet whose head is the blue dot (the memory) with a long tail of light and streaks flowing along it.
 * It swoops in from off-screen left, under ChatGPT, rises into the gap between the two marks and parts
 * in two, one half into each (cut 1's split dot). Then the rest of the beam drains in after it.
 *
 * Camera space: the marks' pair is centred on GAP at scale 1; the scene's camera scales the whole thing.
 * Drawn behind the marks, so whatever goes in vanishes into the tiles.
 */
export const GAP = { x: 960, y: 390 } as const;
/** The swoop. Solved so it clears both tiles by 26 px and bottoms out at y 630, above the line's field. */
export const PATH = { p0: { x: -300, y: 570 }, p1: { x: 1060, y: 750 }, p2: GAP } as const;
export const at = (t: number) => bez(PATH.p0, PATH.p1, PATH.p2, t);
/** Arc length along the swoop, so the head can move by distance travelled rather than by t (which bunches up near the gap). */
const TS = Array.from({ length: 801 }, (_, i) => -0.35 + (1.35 * i) / 800);
const ARC = TS.reduce<number[]>((acc, t, i) => {
  if (i === 0) return [0];
  const a = at(TS[i - 1]);
  const b = at(t);
  return [...acc, acc[i - 1] + Math.hypot(b.x - a.x, b.y - a.y)];
}, []);
/** The t at which a head that started at t0 has covered `p` (0 → 1) of the distance to the gap. */
export const tAlong = (p: number, t0: number) => {
  const s0 = interpolate(t0, TS, ARC);
  return interpolate(s0 + (ARC[ARC.length - 1] - s0) * p, ARC, TS);
};
const tangent = (t: number) => {
  const a = at(t - 0.002);
  const b = at(t + 0.002);
  return Math.atan2(b.y - a.y, b.x - a.x);
};

/** Where a streak that has gone `beyond` past the gap is: parting sideways into one mark, behind its tile. */
const intoMark = (side: -1 | 1, beyond: number) => {
  const tx = markX(side, GAP.x, 1);
  const p = Math.min(1, beyond);
  return { x: GAP.x + (tx - GAP.x) * p * p, y: GAP.y, a: side < 0 ? Math.PI : 0 };
};

/** The streaks flowing along the beam (everything, at speed): a spawn frame, a speed (t per frame), a length and an offset across the beam. */
const STREAKS = Array.from({ length: 110 }, (_, j) => {
  const r = random(`fy-streak-o-${j}`) + random(`fy-streak-p-${j}`) - 1; // -1..1, more near the middle
  return {
    spawn: -50 + j * 0.72,
    v: 0.05 + random(`fy-streak-v-${j}`) * 0.03,
    len: 70 + random(`fy-streak-l-${j}`) * 120,
    off: r * 46,
    w: 2 + random(`fy-streak-w-${j}`) * 2.5,
    o: 0.45 + random(`fy-streak-a-${j}`) * 0.55,
    side: (j % 2 === 0 ? -1 : 1) as -1 | 1,
  };
});

export const Beam: React.FC<{
  f: number;
  /** the head's position along the swoop, 0 → 1 (1 = in the gap) */
  head: number;
  /** the tail's end, 0 → 1; the beam is drawn from tail to head */
  tail: number;
  /** the head parting into the two marks, 0 → 1 */
  part: number;
  /** after the head is in: how far the rest of the beam has drained (streaks stop spawning) */
  intensity?: number;
}> = ({ f, head, tail, part, intensity = 1 }) => {
  const h = Math.min(1, head);
  const t0 = Math.max(-0.35, Math.min(tail, h));
  const N = 56;
  const pts = Array.from({ length: N + 1 }, (_, i) => at(t0 + ((h - t0) * i) / N));
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const a = pts[0];
  const b = pts[N];
  const visible = h - t0 > 0.002 && intensity > 0;
  // The head: the dot, until it parts into the two marks.
  const headAt = at(h);
  const D = 56;
  const halves =
    part <= 0
      ? [{ x: headAt.x, y: headAt.y, d: D, stretch: 1, angle: (tangent(h) * 180) / Math.PI }]
      : ([-1, 1] as const).map((side) => {
          const q = intoMark(side, part);
          return { x: q.x, y: q.y, d: D * (1 - 0.25 * part), stretch: 1 + 0.9 * Math.sin(Math.PI * Math.min(1, part)), angle: side < 0 ? 180 : 0 };
        });
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <defs>
          <linearGradient id="fy-beam-fade" gradientUnits="userSpaceOnUse" x1={a.x} y1={a.y} x2={b.x} y2={b.y}>
            <stop offset="0%" stopColor="#fff" stopOpacity={0} />
            <stop offset="55%" stopColor="#fff" stopOpacity={0.55} />
            <stop offset="100%" stopColor="#fff" stopOpacity={1} />
          </linearGradient>
          <mask id="fy-beam-mask" maskUnits="userSpaceOnUse" x={-600} y={-600} width={3120} height={2280}>
            <path d={d} stroke="url(#fy-beam-fade)" strokeWidth={240} fill="none" strokeLinecap="round" />
          </mask>
          <filter id="fy-beam-wide" filterUnits="userSpaceOnUse" x={-600} y={-600} width={3120} height={2280}>
            <feGaussianBlur stdDeviation={30} />
          </filter>
          <filter id="fy-beam-soft" filterUnits="userSpaceOnUse" x={-600} y={-600} width={3120} height={2280}>
            <feGaussianBlur stdDeviation={9} />
          </filter>
          <filter id="fy-beam-core" filterUnits="userSpaceOnUse" x={-600} y={-600} width={3120} height={2280}>
            <feGaussianBlur stdDeviation={2.5} />
          </filter>
        </defs>
        {visible ? (
          <g mask="url(#fy-beam-mask)" opacity={intensity}>
            <path d={d} stroke="rgb(61,155,249)" strokeOpacity={0.5} strokeWidth={124} fill="none" strokeLinecap="round" filter="url(#fy-beam-wide)" />
            <path d={d} stroke="rgb(150,215,255)" strokeOpacity={0.8} strokeWidth={44} fill="none" strokeLinecap="round" filter="url(#fy-beam-soft)" />
            <path d={d} stroke="rgb(225,245,255)" strokeOpacity={0.95} strokeWidth={14} fill="none" strokeLinecap="round" filter="url(#fy-beam-core)" />
            <path d={d} stroke="#ffffff" strokeWidth={5} fill="none" strokeLinecap="round" />
          </g>
        ) : null}
      </svg>

      {/* everything flowing along it */}
      {STREAKS.map((s, j) => {
        const t = -0.35 + (f - s.spawn) * s.v;
        if (t < t0 || intensity <= 0) return null;
        let x: number;
        let y: number;
        let ang: number;
        let fade = 1;
        if (t <= h) {
          const p = at(t);
          ang = tangent(t);
          x = p.x - Math.sin(ang) * s.off;
          y = p.y + Math.cos(ang) * s.off;
        } else if (h >= 1 && t <= 1.32) {
          // past the gap: parting into a mark, behind its tile
          const q = intoMark(s.side, (t - 1) / 0.32);
          x = q.x;
          y = q.y + s.off * 0.4 * (1 - (t - 1) / 0.32);
          ang = q.a;
          fade = 1 - (t - 1) / 0.32;
        } else return null;
        const along = interpolate(t, [t0, t0 + 0.12], [0, 1], clamp);
        const o = s.o * along * fade * intensity;
        if (o <= 0.01) return null;
        return (
          <div
            key={j}
            style={{
              position: 'absolute',
              left: x - s.len,
              top: y - s.w / 2,
              width: s.len,
              height: s.w,
              borderRadius: s.w,
              transformOrigin: '100% 50%',
              transform: `rotate(${((ang * 180) / Math.PI).toFixed(1)}deg)`,
              background: 'linear-gradient(to right, rgba(160,220,255,0), rgba(255,255,255,0.95))',
              opacity: o,
              boxShadow: `0 0 ${Math.round(6 + s.w * 3)}px ${Math.round(s.w)}px rgba(86,204,242,0.4)`,
            }}
          />
        );
      })}

      {/* the head: the dot, parting like a drop (a goo filter bridges the halves); its glow outside the filter */}
      {part < 1 ? (
        <>
          <svg width={0} height={0} style={{ position: 'absolute' }}>
            <defs>
              <filter id="fy-goo" filterUnits="userSpaceOnUse" x={0} y={0} width={1920} height={1080} colorInterpolationFilters="sRGB">
                <feGaussianBlur in="SourceGraphic" stdDeviation={6} result="b" />
                <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" result="g" />
                <feComposite in="SourceGraphic" in2="g" operator="atop" />
              </filter>
            </defs>
          </svg>
          {halves.map((q, i) => (
            <div
              key={`h${i}`}
              style={{
                position: 'absolute',
                left: q.x - q.d * 7,
                top: q.y - q.d * 7,
                width: q.d * 14,
                height: q.d * 14,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(120,200,255,0.34) 0%, rgba(61,155,249,0.16) 30%, rgba(61,155,249,0.05) 55%, rgba(61,155,249,0) 72%)',
                pointerEvents: 'none',
              }}
            />
          ))}
          {halves.map((q, i) => (
            <div
              key={`g${i}`}
              style={{
                position: 'absolute',
                left: q.x - (q.d * q.stretch) / 2,
                top: q.y - q.d / 2 / Math.sqrt(q.stretch),
                width: q.d * q.stretch,
                height: q.d / Math.sqrt(q.stretch),
                borderRadius: '50%',
                rotate: `${q.angle.toFixed(1)}deg`,
                boxShadow: `${dotGlow(q.d)}, 0 0 ${Math.round(q.d * 3)}px ${Math.round(q.d * 0.8)}px rgba(120,200,255,0.4)`,
              }}
            />
          ))}
          <AbsoluteFill style={{ filter: 'url(#fy-goo)' }}>
            {halves.map((q, i) => (
              <div
                key={`d${i}`}
                style={{
                  position: 'absolute',
                  left: q.x - (q.d * q.stretch) / 2,
                  top: q.y - q.d / 2 / Math.sqrt(q.stretch),
                  width: q.d * q.stretch,
                  height: q.d / Math.sqrt(q.stretch),
                  borderRadius: '50%',
                  rotate: `${q.angle.toFixed(1)}deg`,
                  background: logoGradient,
                }}
              />
            ))}
          </AbsoluteFill>
        </>
      ) : null}
    </AbsoluteFill>
  );
};
