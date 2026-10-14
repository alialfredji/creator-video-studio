import React, { createContext, useContext, useId } from 'react';
import { INK, RULER, mixHex } from './palette';
import { fbm1, noise1, seedOf } from './noise';
import { useInk } from './time';
import { type Pt, chaikin, dist, lerp, lerpPt, resample } from './geom';

/**
 * INK: the hand-drawn line.
 *
 * Every line in the film goes through `Stroke`: a centreline (a point list in world px) becomes a filled
 * outline with a pen's width variation, tapered ends and round caps, re-jittered ("boiled") every 2 frames.
 *
 * - `hand` 1 is the creator's pen (ink #1d1d1f, boil, pressure, taper); 0 is the machine's ruler (grey
 *   #8e8e93, a thin even line, perfectly still). Anything between blends all of it, which is how the
 *   machine learns the creator's hand in scene 6.
 * - `draw` (0..1) reveals the line along its length, the pen moving at the tip; `from` trims its start,
 *   so `from` and `draw` moving together make a travelling line.
 * - The boil is 1–2 px (`BOIL_PX`), seeded by the drawing (useInk().boil) and by the stroke's `seed`:
 *   give every stroke a stable, unique seed (its name) so its pressure profile is its own and it boils
 *   independently of its neighbours.
 */

/** Boil amplitude at hand = 1, world px (the drawing re-jitters this much every 2 frames). */
export const BOIL_PX = 1.5;

/**
 * The camera's zoom, so a line is sampled finely enough to stay smooth in an extreme close-up. `Paper`
 * provides it; anything drawn outside a Paper samples for zoom 1.
 */
export const InkDetail = createContext<{ zoom: number }>({ zoom: 1 });

export type StrokeStyle = {
  /** line weight at hand = 1, world px (default INK.w) */
  w?: number;
  /** 1 = the creator's pen, 0 = the machine's ruler */
  hand?: number;
  /** pen colour at hand = 1 (default ink) */
  color?: string;
  /** colour at hand = 0 (default the ruler grey) */
  rulerColor?: string;
  /** minimum width at [start, end] as a fraction of `w` (default [0.5, 0.25]); 1 = no taper */
  taper?: [number, number];
  /** boil multiplier (default 1; 0 = still) */
  boil?: number;
  /** pressure (width) variation multiplier (default 1) */
  pressure?: number;
  /** edge roughness multiplier (default 1) */
  rough?: number;
  opacity?: number;
};

export type StrokeProps = StrokeStyle & {
  pts: Pt[];
  /** reveal end, 0..1 of the length (default 1) */
  draw?: number;
  /** reveal start, 0..1 of the length (default 0) */
  from?: number;
  /** stable identity for this line's pressure and boil */
  seed?: string | number;
  /** a loop: the pen overlaps its own start a little when hand-drawn, meets it exactly when ruled */
  closed?: boolean;
  /** fill the loop (under the line) with this colour, e.g. PAPER.ground for an opaque object */
  fill?: string;
  fillOpacity?: number;
  /** smooth the input with this many Chaikin passes first (0) */
  smooth?: number;
};

type Built = { d: string; fill: string | null; color: string; width: number };

/**
 * The outline of one stroke as an SVG path `d` (plus the boiled fill polygon when asked). Pure: the same
 * inputs give the same drawing, so it is safe to call from any frame in any order.
 */
export const buildStroke = (p: StrokeProps, boilFrame: number, zoom = 1): Built | null => {
  const hand = Math.max(0, Math.min(1, p.hand ?? 1));
  const wHand = p.w ?? INK.w;
  const width = lerp(wHand * RULER.ratio, wHand, hand);
  const color = mixHex(p.rulerColor ?? RULER.color, p.color ?? INK.color, hand);
  let src = p.pts;
  if (!src || src.length === 0) return null;
  if (p.smooth) src = chaikin(src, p.smooth);
  const seed = seedOf(p.seed ?? 'stroke');
  const ds = Math.max(0.45, Math.min(3, 2.2 / Math.max(0.25, zoom)));

  // A loop: close it, and when hand-drawn let the pen run a little past its start.
  if (p.closed && src.length > 2) {
    const a = src[0];
    const b = src[src.length - 1];
    let loop = dist(a, b) > 0.5 ? [...src, a] : src;
    if (hand > 0.001) {
      const per = resample(loop, ds);
      const extra = per.L * 0.075 * hand;
      const tail: Pt[] = [];
      for (let i = 1; i < per.p.length && per.s[i] <= extra; i++) tail.push(per.p[i]);
      loop = [...loop, ...tail];
    }
    src = loop;
  }

  const { p: P0, s: S0, L } = resample(src, ds);
  const amp = BOIL_PX * hand * (p.boil ?? 1) / Math.sqrt(Math.max(1, zoom * 0.8));
  const sA = seed ^ 0x2545f491;
  const sB = seed ^ 0x68e31da4;
  const b1 = boilFrame * 7.31;
  const b2 = boilFrame * 3.17;

  // Boil: the centreline drifts along its normal (a long, slow undulation plus a short one).
  const P: Pt[] = new Array(P0.length);
  for (let i = 0; i < P0.length; i++) {
    const a = P0[Math.max(0, i - 1)];
    const c = P0[Math.min(P0.length - 1, i + 1)];
    let tx = c[0] - a[0];
    let ty = c[1] - a[1];
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    const off = amp === 0 ? 0 : amp * (noise1(S0[i] / 52 + b1, sA) * 0.72 + noise1(S0[i] / 16 + b2, sB) * 0.28);
    const shiftX = amp === 0 ? 0 : amp * 0.35 * noise1(b1 * 0.37, sB ^ 7);
    const shiftY = amp === 0 ? 0 : amp * 0.35 * noise1(b2 * 0.41, sA ^ 9);
    P[i] = [P0[i][0] - ty * off + shiftX, P0[i][1] + tx * off + shiftY];
  }

  const fillD = p.fill && P.length > 2 ? 'M' + P.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join('L') + 'Z' : null;

  // The revealed part.
  const from = Math.max(0, Math.min(1, p.from ?? 0));
  const to = Math.max(0, Math.min(1, p.draw ?? 1));
  if (to <= from || L === 0) {
    if (L === 0 && to > 0) return { d: dotPath(P[0], width / 2), fill: null, color, width };
    return fillD ? { d: '', fill: fillD, color, width } : null;
  }
  const s0 = from * L;
  const s1 = to * L;
  const Q: Pt[] = [];
  const QS: number[] = [];
  for (let i = 0; i < P.length; i++) {
    if (S0[i] < s0) {
      if (i + 1 < P.length && S0[i + 1] > s0) {
        const u = (s0 - S0[i]) / (S0[i + 1] - S0[i]);
        Q.push(lerpPt(P[i], P[i + 1], u));
        QS.push(s0);
      }
      continue;
    }
    if (S0[i] > s1) {
      if (i > 0 && S0[i - 1] < s1) {
        const u = (s1 - S0[i - 1]) / (S0[i] - S0[i - 1]);
        Q.push(lerpPt(P[i - 1], P[i], u));
        QS.push(s1);
      }
      break;
    }
    Q.push(P[i]);
    QS.push(S0[i]);
  }
  if (Q.length < 2) return { d: dotPath(Q[0] ?? P[0], width / 2), fill: fillD, color, width };

  // Width: the pen presses down, varies a little with pressure, lifts off at the end.
  const [t0, t1] = p.taper ?? [0.5, 0.25];
  const tin = lerp(1, t0, hand);
  const tout = lerp(1, t1, hand);
  const lin = Math.min(width * 2.4, L * 0.32);
  const lout = Math.min(width * 3.4, L * 0.42);
  const pv = 0.17 * hand * (p.pressure ?? 1);
  const sP = seed ^ 0x1b873593;
  const W: number[] = QS.map((s) => {
    const a = lin > 0 ? Math.min(1, s / lin) : 1;
    const b = lout > 0 ? Math.min(1, (L - s) / lout) : 1;
    const ea = 1 - (1 - a) * (1 - a);
    const eb = 1 - (1 - b) * (1 - b);
    const press = 1 + pv * fbm1(s / 40, sP);
    const wob = 1 + 0.07 * hand * noise1(s / 21 + boilFrame * 2.9, sB ^ 3);
    return width * lerp(tin, 1, ea) * lerp(tout, 1, eb) * press * wob;
  });

  const rough = 0.32 * hand * (p.rough ?? 1);
  return { d: outlinePath(Q, QS, W, rough, seed, boilFrame), fill: fillD, color, width };
};

const f2 = (n: number) => n.toFixed(2);

const dotPath = (c: Pt, r: number): string =>
  `M${f2(c[0] - r)} ${f2(c[1])}a${f2(r)} ${f2(r)} 0 1 0 ${f2(2 * r)} 0a${f2(r)} ${f2(r)} 0 1 0 ${f2(-2 * r)} 0Z`;

/** Offset both sides, cap both ends round, and trace it as one smooth closed path. */
const outlinePath = (P: Pt[], S: number[], W: number[], rough: number, seed: number, boilFrame: number): string => {
  const n = P.length;
  const left: Pt[] = [];
  const right: Pt[] = [];
  const sl = seed ^ 0x3c6ef372;
  const sr = seed ^ 0x5be0cd19;
  let tx0 = 0;
  let ty0 = 0;
  let txN = 0;
  let tyN = 0;
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)];
    const c = P[Math.min(n - 1, i + 1)];
    let tx = c[0] - a[0];
    let ty = c[1] - a[1];
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    if (i === 0) {
      tx0 = tx;
      ty0 = ty;
    }
    if (i === n - 1) {
      txN = tx;
      tyN = ty;
    }
    const nx = -ty;
    const ny = tx;
    const h = W[i] / 2;
    const rl = rough === 0 ? 0 : rough * noise1(S[i] / 7.5 + boilFrame * 1.7, sl);
    const rr = rough === 0 ? 0 : rough * noise1(S[i] / 7.1 + boilFrame * 1.9, sr);
    left.push([P[i][0] + nx * (h + rl), P[i][1] + ny * (h + rl)]);
    right.push([P[i][0] - nx * (h + rr), P[i][1] - ny * (h + rr)]);
  }
  const ring: Pt[] = [];
  ring.push(...left);
  // End cap: from the left edge, round the tip, to the right edge.
  const he = W[n - 1] / 2;
  const capN = Math.max(4, Math.min(14, Math.ceil(he * 1.2)));
  for (let k = 1; k < capN; k++) {
    const phi = (Math.PI * k) / capN;
    const c = Math.cos(phi);
    const s = Math.sin(phi);
    ring.push([P[n - 1][0] + he * (-tyN * c + txN * s), P[n - 1][1] + he * (txN * c + tyN * s)]);
  }
  for (let i = n - 1; i >= 0; i--) ring.push(right[i]);
  // Start cap: from the right edge, round the back, to the left edge.
  const hs = W[0] / 2;
  const capS = Math.max(4, Math.min(14, Math.ceil(hs * 1.2)));
  for (let k = 1; k < capS; k++) {
    const phi = (Math.PI * k) / capS;
    const c = Math.cos(phi);
    const s = Math.sin(phi);
    ring.push([P[0][0] + hs * (ty0 * c - tx0 * s), P[0][1] + hs * (-tx0 * c - ty0 * s)]);
  }
  // Midpoint quadratics: a smooth outline at any zoom.
  const m = ring.length;
  const mid = (i: number): Pt => lerpPt(ring[i % m], ring[(i + 1) % m], 0.5);
  const s0 = mid(m - 1);
  let d = `M${f2(s0[0])} ${f2(s0[1])}`;
  for (let i = 0; i < m; i++) {
    const q = ring[i];
    const e = mid(i);
    d += `Q${f2(q[0])} ${f2(q[1])} ${f2(e[0])} ${f2(e[1])}`;
  }
  return d + 'Z';
};

/** One hand-drawn (or ruled) line. Render inside an <svg> (Paper's world, or your own). */
export const Stroke: React.FC<StrokeProps> = (props) => {
  const { boil } = useInk();
  const { zoom } = useContext(InkDetail);
  const built = buildStroke(props, boil, zoom);
  if (!built) return null;
  const op = props.opacity ?? 1;
  return (
    <g opacity={op}>
      {built.fill && props.fill ? <path d={built.fill} fill={props.fill} fillOpacity={props.fillOpacity ?? 1} /> : null}
      {built.d ? <path d={built.d} fill={built.color} /> : null}
    </g>
  );
};

/**
 * Several lines drawn on in pen order: `draw` 0..1 runs the pen through `paths` one after another, each
 * taking its share of the total length (a gap `lift` between strokes is the pen moving in the air).
 * Use it for anything with more than one line: a bulb, a question mark, a doodle on a card.
 */
export const Doodle: React.FC<
  StrokeStyle & {
    paths: Pt[][];
    draw?: number;
    seed?: string | number;
    /** pen-up travel between strokes, as a fraction of a stroke's length (0.15) */
    lift?: number;
    /** per-path overrides by index */
    widths?: number[];
    closed?: boolean[];
    fills?: Array<string | undefined>;
  }
> = ({ paths, draw = 1, seed = 'doodle', lift = 0.15, widths, closed, fills, ...style }) => {
  const lens = paths.map((p) => Math.max(1, pathLen(p)));
  const total = lens.reduce((a, b) => a + b * (1 + lift), 0);
  let at = 0;
  return (
    <g>
      {paths.map((p, i) => {
        const len = lens[i] * (1 + lift);
        const start = at / total;
        const end = (at + lens[i]) / total;
        at += len;
        const u = draw >= 1 ? 1 : draw <= start ? 0 : Math.min(1, (draw - start) / (end - start));
        if (u <= 0 && !fills?.[i]) return null;
        return (
          <Stroke
            key={i}
            {...style}
            w={widths?.[i] ?? style.w}
            pts={p}
            draw={u}
            closed={closed?.[i]}
            fill={u >= 1 ? fills?.[i] : undefined}
            seed={`${seed}:${i}`}
          />
        );
      })}
    </g>
  );
};

/**
 * Where the pen is for a Doodle at `draw` (same pen order and pen-up `lift` as Doodle): the tip of the
 * stroke being drawn, or the end of the last finished stroke while the pen travels to the next. For a
 * hand (or an idea dot) that draws a prop in the air.
 */
export const doodlePenAt = (paths: Pt[][], draw: number, lift = 0.15): Pt => {
  const lens = paths.map((p) => Math.max(1, pathLen(p)));
  const total = lens.reduce((a, b) => a + b * (1 + lift), 0);
  const want = Math.max(0, Math.min(1, draw)) * total;
  let at = 0;
  for (let i = 0; i < paths.length; i++) {
    const len = lens[i];
    if (want <= at + len) {
      const u = (want - at) / len;
      return pointOn(paths[i], u);
    }
    at += len;
    if (want <= at + len * lift && i + 1 < paths.length) {
      const v = (want - at) / (len * lift);
      const a = paths[i][paths[i].length - 1];
      const b = paths[i + 1][0];
      return lerpPt(a, b, v);
    }
    at += len * lift;
  }
  const last = paths[paths.length - 1];
  return last[last.length - 1];
};

const pointOn = (pts: Pt[], u: number): Pt => {
  const L = pathLen(pts);
  let want = u * L;
  for (let i = 1; i < pts.length; i++) {
    const d = dist(pts[i - 1], pts[i]);
    if (want <= d) return lerpPt(pts[i - 1], pts[i], d < 1e-9 ? 0 : want / d);
    want -= d;
  }
  return pts[pts.length - 1];
};

const pathLen = (p: Pt[]) => {
  let L = 0;
  for (let i = 1; i < p.length; i++) L += dist(p[i - 1], p[i]);
  return L;
};

/** A filled ink blob (a pupil, a filled cap, a drop): the closed outline boils like a line. */
export const Blob: React.FC<{ pts: Pt[]; color?: string; hand?: number; seed?: string | number; opacity?: number }> = ({
  pts,
  color,
  hand = 1,
  seed = 'blob',
  opacity = 1,
}) => {
  const { boil } = useInk();
  const { zoom } = useContext(InkDetail);
  const built = buildStroke({ pts, hand, seed, closed: true, fill: 'x', w: 0.01, boil: 0.8 }, boil, zoom);
  if (!built?.fill) return null;
  return <path d={built.fill} fill={color ?? mixHex(RULER.color, INK.color, hand)} opacity={opacity} />;
};

/**
 * Parallel hatch lines clipped to a closed shape: a pencil shading or the machine's technical-drawing
 * fill. `angle` deg, `gap` px between lines.
 */
export const Hatch: React.FC<
  StrokeStyle & { shape: Pt[]; angle?: number; gap?: number; seed?: string | number; draw?: number }
> = ({ shape, angle = 45, gap = 14, seed = 'hatch', draw = 1, ...style }) => {
  const rawId = useId();
  const id = `h${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  if (shape.length < 3) return null;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of shape) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const R = Math.hypot(x1 - x0, y1 - y0) / 2 + gap;
  const a = (angle * Math.PI) / 180;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const lines: Pt[][] = [];
  for (let k = -R; k <= R; k += gap) {
    const ox = cx - dy * k;
    const oy = cy + dx * k;
    lines.push([
      [ox - dx * R, oy - dy * R],
      [ox + dx * R, oy + dy * R],
    ]);
  }
  const d = 'M' + shape.map((q) => `${f2(q[0])} ${f2(q[1])}`).join('L') + 'Z';
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={d} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        {lines.map((l, i) => (
          <Stroke key={i} {...style} pts={l} taper={[1, 1]} draw={draw} seed={`${seed}:${i}`} />
        ))}
      </g>
    </g>
  );
};
