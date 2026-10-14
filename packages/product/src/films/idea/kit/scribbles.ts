import { type Pt, arc, lerpPt, qbez, rotPt } from './geom';
import { hash, noise1, seedOf, srnd } from './noise';

/**
 * SCRIBBLES: generators for the marks a creator makes while thinking. Each returns point lists (one
 * per pen stroke) for `Doodle` (multi-stroke, drawn on in pen order) or `Stroke` (one line).
 * All are pure functions of their arguments and seed. Sizes are world px.
 */

/** A loopy, knotted scribble filling an ellipse: the tangle of a thought that won't come. */
export const tangle = (seed: string | number, cx: number, cy: number, rx: number, ry: number, steps = 140): Pt[] => {
  const s = seedOf(seed);
  let x = cx + srnd(s, 1) * rx * 0.3;
  let y = cy + srnd(s, 2) * ry * 0.3;
  let th = hash(s, 3) * Math.PI * 2;
  const step = (rx + ry) * 0.065;
  const ph = hash(s, 4) * 6;
  const out: Pt[] = [[x, y]];
  for (let i = 0; i < steps; i++) {
    th += 0.32 * Math.sin(i * 0.23 + ph) + 0.26 * noise1(i * 0.11, s) + 0.2;
    const ex = (x - cx) / rx;
    const ey = (y - cy) / ry;
    const d = ex * ex + ey * ey;
    if (d > 0.62) {
      const toC = Math.atan2(cy - y, cx - x);
      let diff = toC - th;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      th += diff * Math.min(0.6, 0.3 * (d - 0.62) + 0.12);
    }
    x += Math.cos(th) * step;
    y += Math.sin(th) * step;
    out.push([x, y]);
  }
  return out;
};

/** A spiral winding out from the centre. */
export const spiral = (cx: number, cy: number, r: number, turns = 2.6, seed: string | number = 'sp'): Pt[] => {
  const s = seedOf(seed);
  const out: Pt[] = [];
  const n = Math.ceil(turns * 28);
  const a0 = hash(s, 1) * Math.PI * 2;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = a0 + u * turns * Math.PI * 2;
    const rr = r * (0.08 + 0.92 * u) * (1 + 0.06 * noise1(i * 0.3, s));
    out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.9]);
  }
  return out;
};

/** A curved arrow: [shaft, head]. `bend` bows the shaft (fraction of its length, + to the left of travel). */
export const arrow = (from: Pt, to: Pt, bend = 0.2, head = 16): Pt[][] => {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const L = Math.hypot(dx, dy) || 1;
  const ctrl: Pt = [(from[0] + to[0]) / 2 + (dy / L) * bend * L, (from[1] + to[1]) / 2 - (dx / L) * bend * L];
  const shaft = qbez(from, ctrl, to, 18);
  const a = shaft[shaft.length - 3];
  const ang = Math.atan2(to[1] - a[1], to[0] - a[0]);
  const barb = (k: number): Pt => [to[0] - Math.cos(ang + k) * head, to[1] - Math.sin(ang + k) * head];
  return [shaft, [barb(0.5), to, barb(-0.5)]];
};

/** A question mark: [hook, dot]. */
export const question = (cx: number, cy: number, size: number): Pt[][] => {
  const hookArc = arc([cx, cy - size * 0.2], size * 0.26, size * 0.24, 192, 228, 0, 22);
  const end = hookArc[hookArc.length - 1];
  const stem = qbez(end, [cx + size * 0.02, cy + size * 0.02], [cx, cy + size * 0.16], 8).slice(1);
  const d = size * 0.055;
  return [[...hookArc, ...stem], arc([cx, cy + size * 0.38], d, d, 0, 360, 0, 10)];
};

/** An exclamation mark: [bar, dot]. */
export const exclaim = (cx: number, cy: number, size: number): Pt[][] => {
  const d = size * 0.06;
  return [
    [
      [cx + size * 0.03, cy - size * 0.42],
      [cx, cy + size * 0.16],
    ],
    arc([cx - size * 0.01, cy + size * 0.38], d, d, 0, 360, 0, 10),
  ];
};

/** The cliché light bulb: [glass, thread 1, thread 2, cap, filament] (cross it out with `cross`). */
export const bulb = (cx: number, cy: number, size: number): Pt[][] => {
  const r = size * 0.3;
  const c: Pt = [cx, cy - size * 0.12];
  const glass = arc(c, r, r * 1.05, 128, 284, 0, 30);
  const neckL: Pt = [cx - r * 0.55, cy + size * 0.2];
  const neckR: Pt = [cx + r * 0.55, cy + size * 0.2];
  const g0 = glass[0];
  const g1 = glass[glass.length - 1];
  const left = qbez(g0, [g0[0] + r * 0.05, g0[1] + r * 0.4], neckL, 6);
  const right = qbez(g1, [g1[0] - r * 0.05, g1[1] + r * 0.4], neckR, 6);
  const outline = [...left.reverse(), ...glass.slice(1), ...right.slice(1)];
  const t1: Pt[] = [
    [cx - r * 0.55, cy + size * 0.27],
    [cx + r * 0.55, cy + size * 0.27],
  ];
  const t2: Pt[] = [
    [cx - r * 0.5, cy + size * 0.34],
    [cx + r * 0.5, cy + size * 0.34],
  ];
  const cap = qbez([cx - r * 0.3, cy + size * 0.4], [cx, cy + size * 0.47], [cx + r * 0.3, cy + size * 0.4], 6);
  const fil: Pt[] = [
    [cx - r * 0.3, cy + size * 0.12],
    [cx - r * 0.25, cy - size * 0.08],
    [cx - r * 0.08, cy - size * 0.02],
    [cx + r * 0.08, cy - size * 0.1],
    [cx + r * 0.25, cy - size * 0.02],
    [cx + r * 0.3, cy + size * 0.12],
  ];
  return [outline, t1, t2, cap, fil];
};

/** Light rays around a point (a bulb's glow, a eureka): short dashes. */
export const rays = (cx: number, cy: number, r0: number, r1: number, count = 5, from = -150, to = -30): Pt[][] => {
  const out: Pt[][] = [];
  for (let i = 0; i < count; i++) {
    const a = ((from + ((to - from) * i) / Math.max(1, count - 1)) * Math.PI) / 180;
    out.push([
      [cx + Math.cos(a) * r0, cy + Math.sin(a) * r0],
      [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1],
    ]);
  }
  return out;
};

/** A big hand-drawn X over a box: two strokes. */
export const cross = (cx: number, cy: number, size: number, seed: string | number = 'x'): Pt[][] => {
  const s = seedOf(seed);
  const h = size / 2;
  const j = (i: number) => srnd(s, i) * size * 0.05;
  return [
    qbez([cx - h + j(1), cy - h + j(2)], [cx + j(3), cy + j(4) - size * 0.04], [cx + h + j(5), cy + h + j(6)], 10),
    qbez([cx + h + j(7), cy - h * 0.9 + j(8)], [cx + j(9) + size * 0.03, cy + j(10)], [cx - h * 0.95 + j(11), cy + h + j(12)], 10),
  ];
};

/** A zigzag between two points. */
export const zigzag = (from: Pt, to: Pt, teeth = 6, amp = 10): Pt[] => {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  const out: Pt[] = [];
  for (let i = 0; i <= teeth * 2; i++) {
    const u = i / (teeth * 2);
    const k = i === 0 || i === teeth * 2 ? 0 : i % 2 ? 1 : -1;
    out.push([from[0] + dx * u + nx * amp * k, from[1] + dy * u + ny * amp * k]);
  }
  return out;
};

/** A wavy line: hand-"written" text that says nothing (post cards, notes). */
export const squiggle = (from: Pt, to: Pt, waves = 5, amp = 5, seed: string | number = 'sq'): Pt[] => {
  const s = seedOf(seed);
  const n = waves * 10;
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = amp * (0.7 + 0.3 * noise1(u * 4, s)) * Math.sin(u * waves * Math.PI * 2 + hash(s, 1) * 6);
    out.push([from[0] + dx * u + nx * a, from[1] + dy * u + ny * a]);
  }
  return out;
};

/** Lines of squiggle "text" in a box. */
export const textLines = (x: number, y: number, w: number, lines = 3, gap = 18, seed: string | number = 'tl'): Pt[][] => {
  const s = seedOf(seed);
  const out: Pt[][] = [];
  for (let i = 0; i < lines; i++) {
    const len = i === lines - 1 ? w * (0.45 + 0.25 * hash(s, i)) : w * (0.82 + 0.18 * hash(s, i));
    out.push(squiggle([x, y + i * gap], [x + len, y + i * gap], Math.max(2, Math.round(len / 22)), 3.2, `${seed}${i}`));
  }
  return out;
};

/** A heart outline (closed), point-down, `size` px tall. */
export const heart = (cx: number, cy: number, size: number, tilt = 0): Pt[] => {
  const out: Pt[] = [];
  const k = size / 32;
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    out.push([cx + x * k, cy + y * k]);
  }
  return tilt ? out.map((p) => rotPt(p, tilt, [cx, cy])) : out;
};

/** A four-point sparkle: two crossing strokes (long) and two short diagonals. */
export const sparkle = (cx: number, cy: number, r: number): Pt[][] => [
  [
    [cx, cy - r],
    [cx, cy + r],
  ],
  [
    [cx - r * 0.85, cy],
    [cx + r * 0.85, cy],
  ],
  [
    [cx - r * 0.38, cy - r * 0.38],
    [cx + r * 0.38, cy + r * 0.38],
  ],
  [
    [cx + r * 0.38, cy - r * 0.38],
    [cx - r * 0.38, cy + r * 0.38],
  ],
];

/**
 * A thought cloud's bumpy outline (closed), centred on (0, 0), `w` × `h`. Bumps vary in size with the
 * seed; the pen starts at the lower left, where the thought bubbles join.
 */
export const cloud = (w: number, h: number, bumps = 9, seed: string | number = 'cloud'): Pt[] => {
  const s = seedOf(seed);
  const pts: Pt[] = [];
  const rx = w / 2;
  const ry = h / 2;
  const ang: number[] = [];
  for (let i = 0; i < bumps; i++) ang.push(((i + 0.5 + srnd(s, i) * 0.22) / bumps) * Math.PI * 2 + 2.2);
  const P = ang.map((a) => [Math.cos(a) * rx * 0.86, Math.sin(a) * ry * 0.84] as Pt);
  for (let i = 0; i < bumps; i++) {
    const a = P[i];
    const b = P[(i + 1) % bumps];
    const mid = lerpPt(a, b, 0.5);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const out = Math.hypot(mid[0], mid[1]) || 1;
    const bulge = len * (0.42 + 0.2 * hash(s, i + 50));
    const ctrl: Pt = [mid[0] + (mid[0] / out) * bulge, mid[1] + (mid[1] / out) * bulge];
    const seg = qbez(a, ctrl, b, 12);
    pts.push(...(i === 0 ? seg : seg.slice(1)));
  }
  return pts;
};

/** A crumpled paper ball: an angular outline (closed) and its creases, radius `r`, centred on (0, 0). */
export const crumple = (r: number, seed: string | number = 'ball'): { outline: Pt[]; creases: Pt[][] } => {
  const s = seedOf(seed);
  const n = 10 + Math.floor(hash(s, 1) * 3);
  const V: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + srnd(s, i + 10) * 0.3) / n) * Math.PI * 2;
    const rr = r * (0.84 + 0.2 * hash(s, i + 30));
    V.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  const outline: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = V[i];
    const b = V[(i + 1) % n];
    const mid = lerpPt(a, b, 0.5);
    const m = Math.hypot(mid[0], mid[1]) || 1;
    const ctrl: Pt = [mid[0] + (mid[0] / m) * r * 0.06, mid[1] + (mid[1] / m) * r * 0.06];
    const seg = qbez(a, ctrl, b, 4);
    outline.push(...(i === 0 ? seg : seg.slice(1)));
  }
  const creases: Pt[][] = [];
  const count = 3 + Math.floor(hash(s, 2) * 2);
  for (let k = 0; k < count; k++) {
    const vi = Math.floor(hash(s, 60 + k) * n);
    const start = lerpPt(V[vi], [0, 0], 0.12);
    const kink: Pt = [srnd(s, 70 + k) * r * 0.35, srnd(s, 80 + k) * r * 0.35];
    const end: Pt = lerpPt(kink, V[(vi + Math.floor(n / 2) + (k % 2 ? 1 : -1)) % n], 0.35 + 0.2 * hash(s, 90 + k));
    creases.push([start, kink, end]);
  }
  return { outline, creases };
};
