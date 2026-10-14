import React, { useId } from 'react';
import { GRID, Heart, IDEA, INK, IdeaDot, Ping, type Pt, Sparkle, Stroke, lerp, ramp, springAt, twos } from '../../kit';
import { Post } from './Pages';
import { FANS, FAN_FLIGHT, MERGES, POSTS, POST_FLIGHT, WAVE, memoryR } from './plan';

/**
 * THE SWIRL: the posts lift off the page and spiral into the dot in the creator's hands, each turning
 * into its idea (a small blue dot) on the way; then every grid dot on the page lights up and follows
 * (every idea, on every page). The paths are drains: the closer to the centre, the faster they turn.
 * Things on the far half of their orbit pass behind the creator (`layer` 'back'), the near half in
 * front ('front'), so the swirl wraps around it.
 */

/** the ellipse of the vortex (its height to width) */
const K = 0.5;
const TURNS_POST = 1.05;

type Flight = { x: number; y: number; a: number; u: number };

/** A point on a drain spiral from `p0` (at u 0) into the moving centre `c` (u 1). */
const drain = (p0: Pt, c0: Pt, c: Pt, u: number, turns: number): Flight => {
  const dx = p0[0] - c0[0];
  const dy = (p0[1] - c0[1]) / K;
  const r0 = Math.hypot(dx, dy);
  const a0 = Math.atan2(dy, dx);
  const e = Math.max(0, Math.min(1, u));
  const r = r0 * Math.pow(1 - e, 1.35);
  const a = a0 + turns * Math.PI * 2 * Math.pow(e, 1.15);
  return { x: c[0] + Math.cos(a) * r, y: c[1] + Math.sin(a) * r * K, a, u: e };
};

/** in front of the creator on the near (lower) half of the orbit */
const nearSide = (a: number) => Math.sin(a) >= 0;

export type SwirlProps = {
  /** frame (ones) */
  f: number;
  /** the centre (the creator's hands) at a drawing time */
  centre: (t: number) => Pt;
  layer: 'back' | 'front';
};

export const Swirl: React.FC<SwirlProps> = ({ f, centre, layer }) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const t = twos(f);
  const out: React.ReactNode[] = [];

  // the posts: lift (4 frames, a shadow under them), spiral, pop into their idea, merge
  POSTS.forEach((c, i) => {
    const [L, P, M] = POST_FLIGHT[i];
    if (t < L || f >= M) return;
    const t0 = L + 4;
    if (t < t0) {
      if (layer !== 'front') return;
      const k = ramp(t, L, t0, 'out');
      out.push(
        <g key={`lift${i}`} filter={`url(#lift${uid})`}>
          <Post c={c} y={c.y - 12 * k} rot={c.rot + 4 * Math.sin(k * Math.PI)} s={1 + 0.08 * k} />
        </g>,
      );
      return;
    }
    const p0: Pt = [c.x, c.y - 12];
    const c0 = centre(t0);
    // the card is a drawing (twos); its idea is light (ones)
    const card = drain(p0, c0, centre(t), (t - t0) / (M - t0), TURNS_POST);
    const dot = drain(p0, c0, centre(t), (f - t0) / (M - t0), TURNS_POST);
    const near = nearSide(f < P ? card.a : dot.a);
    if ((layer === 'front') !== near) return;
    const depth = 1 + 0.12 * Math.sin(f < P ? card.a : dot.a);
    if (t < P) {
      const uP = (P - t0) / (M - t0);
      // it shrinks fast as it leaves the page, so it never hides the creator
      const shrink = 1.08 - 0.8 * Math.sqrt(Math.min(1, card.u / uP));
      out.push(
        <g key={`card${i}`} filter={`url(#lift${uid})`}>
          <Post c={c} x={card.x} y={card.y} rot={c.rot + (card.a * 180) / Math.PI * 0.35} s={shrink * depth} />
        </g>,
      );
    }
    if (f >= P - 1) {
      out.push(<Trail key={`tr${i}`} pts={trailOf((ff) => drain(p0, c0, centre(twos(ff)), (ff - t0) / (M - t0), TURNS_POST), f, P - 1)} r={10} seed={`ptr${i}`} />);
      out.push(<IdeaDot key={`pd${i}`} x={dot.x} y={dot.y} r={10 * depth} t={f} born={P - 1} bob={0} glow={1.1} seed={20 + i} />);
    }
  });

  // each fan pops into a heart, and the heart follows its post in
  FANS.forEach((fan, i) => {
    const [a, m] = FAN_FLIGHT[i];
    if (t < a || t >= m) return;
    const p0: Pt = [fan.x, fan.y - 74];
    const c0 = centre(a);
    const h = drain(p0, c0, centre(t), (t - a) / (m - a), 0.8);
    if ((layer === 'front') !== nearSide(h.a)) return;
    const grow = Math.min(1, (t - a) / 2);
    out.push(<Heart key={`h${i}`} x={h.x} y={h.y} size={lerp(30, 10, h.u) * (0.6 + 0.4 * grow)} rot={(h.a * 180) / Math.PI * 0.3} fill={i % 2 === 0} seed={`mh${i}`} w={INK.w * 0.6} />);
  });

  // every idea on every page: grid dots light up and drain in
  WAVE.forEach((w, k) => {
    const lift = w.born + 3;
    if (f < w.born || f >= w.merge) return;
    const p0: Pt = [w.i * GRID, w.j * GRID];
    if (f < lift) {
      if (layer === 'front') out.push(<IdeaDot key={`w${k}`} x={p0[0]} y={p0[1]} r={9} t={f} born={w.born} fromGrid bob={0} ping={k % 3 === 0} seed={40 + k} />);
      return;
    }
    const c0 = centre(twos(lift));
    const turns = 0.62 + 0.18 * ((k * 7) % 5) / 4;
    const p = drain(p0, c0, centre(t), (f - lift) / (w.merge - lift), turns);
    if ((layer === 'front') !== nearSide(p.a)) return;
    out.push(<Trail key={`wt${k}`} pts={trailOf((ff) => drain(p0, c0, centre(twos(ff)), (ff - lift) / (w.merge - lift), turns), f, lift)} r={8} seed={`wtr${k}`} />);
    out.push(<IdeaDot key={`w${k}`} x={p.x} y={p.y} r={lerp(9, 6, p.u)} t={f} born={w.born} bob={0} ping={false} glow={0.9} seed={40 + k} />);
  });

  return (
    <g>
      {layer === 'front' ? (
        <defs>
          <filter id={`lift${uid}`} x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="6" dy="12" stdDeviation="9" floodColor="#54422a" floodOpacity="0.2" />
          </filter>
        </defs>
      ) : (
        <defs>
          <filter id={`lift${uid}`} x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="4" dy="8" stdDeviation="7" floodColor="#54422a" floodOpacity="0.14" />
          </filter>
        </defs>
      )}
      {out}
    </g>
  );
};

/** The last few positions of something in flight (ones), newest last, never before `from`. */
const trailOf = (at: (f: number) => Flight, f: number, from: number): Pt[] => {
  const pts: Pt[] = [];
  for (let k = 4; k >= 0; k--) {
    const ff = f - k * 0.45;
    if (ff < from) continue;
    const p = at(ff);
    pts.push([p.x, p.y]);
  }
  return pts;
};

/** A streak of the idea's own blue behind it. */
const Trail: React.FC<{ pts: Pt[]; r: number; seed: string }> = ({ pts, r, seed }) =>
  pts.length < 2 ? null : <Stroke pts={pts} w={r * 1.7} color={IDEA.a} taper={[0.05, 0.9]} opacity={0.3} boil={0.3} smooth={1} seed={seed} />;

/**
 * THE MEMORY: the creator's idea, growing as everything merges into it. Each merge gives it a little
 * kick; the last one (`memoryAt`) a ping, sparkles and a bigger glow.
 */
export const Memory: React.FC<{ x: number; y: number; f: number; done: number; scale?: number; opacity?: number }> = ({ x, y, f, done, scale = 1, opacity = 1 }) => {
  let kick = 0;
  for (const m of MERGES) if (f >= m && f - m < 10) kick += 0.16 * Math.exp(-(f - m) * 0.35) * Math.cos((f - m) * 1.4);
  const finale = springAt(f, done, 1.4, 0.35);
  const r = memoryR(f);
  const glow = 1.15 + 0.6 * ramp(f, done - 20, done + 4);
  return (
    <g opacity={opacity}>
      <IdeaDot x={x} y={y} r={r} t={f} glow={glow} bob={0} wobble={1.2} scale={scale * (1 + Math.min(0.3, kick) + 0.12 * Math.max(0, finale - 1))} seed={9} />
      {f >= done && f < done + 14 ? <Ping x={x} y={y} r0={r * 1.5} r1={r * 3.1} p={(f - done) / 14} count={10} seed={77} w={6} /> : null}
      {[0, 1, 2].map((i) => (
        <Sparkle key={i} x={x + [r * 1.9, -r * 2.1, r * 1.3][i]} y={y + [-r * 1.4, -r * 0.5, r * 1.6][i]} r={[17, 13, 11][i]} p={(f - done - [2, 6, 9][i]) / 10} seed={`ms${i}`} />
      ))}
    </g>
  );
};
