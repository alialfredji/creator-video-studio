import React, { useId } from 'react';
import { GRID_DOT, IDEA, PAPER } from './palette';
import { type Pt, lerp } from './geom';
import { buildStroke } from './Ink';
import { springAt, jiggle } from './time';
import { Stroke } from './Ink';
import { hash } from './noise';

/**
 * THE IDEA: the only colour in the film. A solid dot in the Mysocial mark's gradient with a soft glow on
 * the paper; it wobbles like something alive, bobs gently, and pings when it appears.
 *
 *   <IdeaDot x={0} y={0} t={frame} born={6} />            // pops into being at frame 6
 *   <IdeaDot x={0} y={0} t={frame} born={6} fromGrid />   // a grey grid dot that turns blue at 6
 *
 * World-space SVG (inside Paper). `t` should be the film frame on ONES: the dot is light, not drawing.
 */
export type IdeaDotProps = {
  x: number;
  y: number;
  /** radius at rest, world px (14 ≈ a fingertip-sized spark at the creator's scale) */
  r?: number;
  t: number;
  /** frame it appears (pops with an overshoot, pings); omit for already there */
  born?: number;
  /** before `born` it is an ordinary grey grid dot, then it swells and turns blue */
  fromGrid?: boolean;
  /** frame it starts to fade back into a grey grid dot (the idea is spent) */
  dies?: number;
  /** glow strength (1) */
  glow?: number;
  /** wobble strength (1), bob in px (2) */
  wobble?: number;
  bob?: number;
  /** ping lines on birth (true) */
  ping?: boolean;
  /** an extra scale (squeezed in a hand, stretched in a throw) */
  scale?: number;
  opacity?: number;
  seed?: number;
};

export const IdeaDot: React.FC<IdeaDotProps> = ({
  x,
  y,
  r = 14,
  t,
  born,
  fromGrid = false,
  dies,
  glow = 1,
  wobble = 1,
  bob = 2,
  ping = true,
  scale = 1,
  opacity = 1,
  seed = 1,
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const age = born === undefined ? 1e3 : t - born;
  if (age < 0 && !fromGrid) return null;
  // 0 → 1 (overshooting) as it appears; a grid dot starts from its own size
  const grow = age < 0 ? 0 : springAt(t, born ?? -1e3, 1.25, 0.38);
  const die = dies === undefined ? 0 : Math.max(0, Math.min(1, (t - dies) / 10));
  const blue = Math.min(1, Math.max(0, age / 3)) * (1 - die);
  const r0 = fromGrid ? GRID_DOT : 0;
  const rr = lerp(r0, r, Math.max(0, grow) * (1 - die)) * scale;
  const ph = hash(seed, 3) * 10;
  const jig = born === undefined ? 0 : jiggle(t, born + 1, 0.22 * wobble, 0.42, 0.11);
  const alive = 0.035 * wobble * Math.sin((t + ph) * 0.19);
  const sx = 1 + jig + alive;
  const sy = 1 - jig - alive * 0.8;
  const by = bob * Math.sin((t + ph) * 0.11) * (1 - die);
  const cy = y + by;
  const glowR = Math.max(rr, 1) * (3.4 + 0.25 * Math.sin((t + ph) * 0.07));
  const pingP = born === undefined || !ping ? -1 : (t - born - 1) / 12;
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`ig${uid}`} cx="0.28" cy="0.22" r="1.06" fx="0.28" fy="0.22">
          <stop offset="0" stopColor={IDEA.a} />
          <stop offset="0.52" stopColor={IDEA.b} />
          <stop offset="1" stopColor={IDEA.c} />
        </radialGradient>
        <radialGradient id={`gl${uid}`}>
          <stop offset="0" stopColor={IDEA.a} stopOpacity={0.34 * glow * blue} />
          <stop offset="0.35" stopColor={IDEA.b} stopOpacity={0.16 * glow * blue} />
          <stop offset="1" stopColor={IDEA.c} stopOpacity={0} />
        </radialGradient>
      </defs>
      {glow > 0 && blue > 0 ? <circle cx={x} cy={cy} r={glowR} fill={`url(#gl${uid})`} /> : null}
      {fromGrid && blue < 1 ? <ellipse cx={x} cy={cy} rx={Math.max(rr, GRID_DOT) * sx} ry={Math.max(rr, GRID_DOT) * sy} fill={PAPER.grid} opacity={1 - blue} /> : null}
      {rr > 0.2 ? <ellipse cx={x} cy={cy} rx={rr * sx} ry={rr * sy} fill={`url(#ig${uid})`} opacity={blue} /> : null}
      {pingP > 0 && pingP < 1 ? <Ping x={x} y={cy} r0={r * 1.55} r1={r * 3.1} p={pingP} count={7} seed={seed} w={Math.max(2.6, r * 0.3)} /> : null}
    </g>
  );
};

/**
 * "Ping" lines: short ink dashes bursting out from a point and vanishing (p 0 → 1). For an idea
 * appearing, a realisation, an impact. World-space SVG.
 */
export const Ping: React.FC<{ x: number; y: number; r0?: number; r1?: number; p: number; count?: number; seed?: number; w?: number; tilt?: number }> = ({
  x,
  y,
  r0 = 20,
  r1 = 56,
  p,
  count = 7,
  seed = 3,
  w,
  tilt = 0,
}) => {
  if (p <= 0 || p >= 1) return null;
  const e = 1 - (1 - p) * (1 - p);
  const lines: React.ReactNode[] = [];
  for (let i = 0; i < count; i++) {
    const a = ((i / count) * 360 + tilt + (hash(seed, i) - 0.5) * 18) * (Math.PI / 180);
    const len = (r1 - r0) * (0.55 + 0.45 * hash(seed, i + 40));
    const a0 = r0 + (r1 - r0) * e * 0.85;
    const a1 = a0 + len * (1 - e) * 0.9 + 2;
    const p0: Pt = [x + Math.cos(a) * a0, y + Math.sin(a) * a0];
    const p1: Pt = [x + Math.cos(a) * a1, y + Math.sin(a) * a1];
    lines.push(<Stroke key={i} pts={[p0, p1]} w={(w ?? 7) * (1 - e * 0.5)} taper={[0.9, 0.5]} seed={`ping${seed}:${i}`} />);
  }
  return <g>{lines}</g>;
};

/**
 * The idea in any shape: a closed point list filled with the mark's gradient and a soft glow, optionally
 * with a `hole` (a closed shape inside it, cut out) so a blob can open into a frame. For the idea being
 * stretched into something (scene 3's phone) or many ideas pooling into one (scene 6). World-space SVG.
 * `wobble` boils its edge a little (0 = perfectly smooth, like the dot).
 */
export const IdeaShape: React.FC<{ pts: Pt[]; hole?: Pt[]; glow?: number; opacity?: number; wobble?: number; seed?: string | number }> = ({
  pts,
  hole,
  glow = 1,
  opacity = 1,
  wobble = 0,
  seed = 'ideaShape',
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (pts.length < 3) return null;
  const outline = (q: Pt[], sd: string) => {
    if (wobble > 0) {
      const b = buildStroke({ pts: q, closed: true, fill: 'x', w: 0.01, boil: wobble, seed: sd }, 0, 1);
      if (b?.fill) return b.fill;
    }
    return 'M' + q.map((v) => `${v[0].toFixed(2)} ${v[1].toFixed(2)}`).join('L') + 'Z';
  };
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const gr = Math.max(x1 - x0, y1 - y0) * 0.5 + 40;
  const d = outline(pts, `${seed}:o`) + (hole && hole.length > 2 ? outline(hole, `${seed}:h`) : '');
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`is${uid}`} x1={x0} y1={y0} x2={x1} y2={y1} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={IDEA.a} />
          <stop offset="0.52" stopColor={IDEA.b} />
          <stop offset="1" stopColor={IDEA.c} />
        </linearGradient>
        <radialGradient id={`ig${uid}`} cx={cx} cy={cy} r={gr * 1.5} gradientUnits="userSpaceOnUse">
          <stop offset="0.3" stopColor={IDEA.a} stopOpacity={0.22 * glow} />
          <stop offset="1" stopColor={IDEA.c} stopOpacity={0} />
        </radialGradient>
      </defs>
      {glow > 0 ? <circle cx={cx} cy={cy} r={gr * 1.5} fill={`url(#ig${uid})`} /> : null}
      <path d={d} fill={`url(#is${uid})`} fillRule="evenodd" />
    </g>
  );
};
