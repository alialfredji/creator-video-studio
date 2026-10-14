import React, { useId } from 'react';
import { INK, PAPER } from './palette';
import { type Pt, arc, lerp, lerpPt, place, qbez, roundRect } from './geom';
import { hash, noise1, seedOf, srnd } from './noise';
import { Doodle, Stroke } from './Ink';
import * as S from './scribbles';

/**
 * PROPS: everything the creator thinks with, throws, holds and makes. All world-space SVG (inside
 * Paper), all drawn with the same pen (INK.w), all boiling on twos like the creator. Positions are the
 * prop's centre unless noted. Every prop takes `seed` (keep it stable per object) and most take
 * `draw` (0..1 draw-on).
 */

/* ----------------------------------------------------------- thought cloud */

export type ThoughtCloudProps = {
  /** cloud centre, world px */
  x: number;
  y: number;
  w?: number;
  h?: number;
  /** size 0 → 1 (pass an overshooting spring for the pop) */
  pop?: number;
  /** the thinker's head: the thought bubbles trail from here to the cloud */
  from?: Pt;
  /** 0 → 1 the trail of bubbles appears, head first (default: shown with the cloud) */
  bubbles?: number;
  /** 0 → 1 the cloud is squeezed into a ball at `to` (crumpled with whatever is in it) */
  crumple?: number;
  to?: Pt;
  /** draw the outline on (1) */
  draw?: number;
  bumps?: number;
  seed?: string;
  /** cloud-local SVG (centred on 0, 0, unscaled): scribbles, an idea; it scales and crumples with the cloud */
  children?: React.ReactNode;
};

export const ThoughtCloud: React.FC<ThoughtCloudProps> = ({
  x,
  y,
  w = 300,
  h = 200,
  pop = 1,
  from,
  bubbles,
  crumple = 0,
  to,
  draw = 1,
  bumps = 9,
  seed = 'cloud',
  children,
}) => {
  const c = Math.max(0, Math.min(1, crumple));
  if (c >= 1) return null;
  const ec = c * c;
  const cx = to ? lerp(x, to[0], ec) : x;
  const cy = to ? lerp(y, to[1], ec) : y;
  const s = Math.max(0, pop) * lerp(1, 0.14, ec);
  const rot = c * 30;
  const sd = seedOf(seed);
  const base = S.cloud(w, h, bumps, seed);
  const jag = c * Math.min(w, h) * 0.09;
  const outline = base.map(([px, py], i) => [px + jag * srnd(sd, i * 2), py + jag * srnd(sd, i * 2 + 1)] as Pt);
  const pts = place(outline, [cx, cy], rot, s);
  const trail: React.ReactNode[] = [];
  if (from && c < 0.2) {
    const b = bubbles ?? (pop > 0 ? 1 : 0);
    const edge: Pt = [x - w * 0.3, y + h * 0.36];
    const R = [7, 11, 16];
    [0.22, 0.5, 0.8].forEach((u, i) => {
      const k = Math.max(0, Math.min(1, b * 3 - i));
      if (k <= 0) return;
      const p = lerpPt(from, edge, u);
      const r = R[i] * (k < 1 ? k * 1.15 : 1);
      trail.push(<Stroke key={i} pts={arc(p, r, r * 0.92, -110, 360, 0, 18)} closed w={INK.w * 0.8} fill={PAPER.ground} seed={`${seed}:b${i}`} />);
    });
  }
  if (s <= 0.001) return <g>{trail}</g>;
  return (
    <g>
      {trail}
      <Stroke pts={pts} closed fill={PAPER.ground} draw={draw} seed={`${seed}:o`} />
      {children ? <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${s})`}>{children}</g> : null}
    </g>
  );
};

/* ----------------------------------------------------------- paper balls */

export type BallSpec = { x: number; y: number; r: number; rot: number; seed: string };

/** A crumpled draft: opaque paper with an angular outline and creases. `squash` > 0 flattens it on impact. */
export const PaperBall: React.FC<{ x: number; y: number; r?: number; rot?: number; seed?: string; squash?: number; draw?: number; opacity?: number }> = ({
  x,
  y,
  r = 30,
  rot = 0,
  seed = 'ball',
  squash = 0,
  draw = 1,
  opacity = 1,
}) => {
  const { outline, creases } = S.crumple(r, seed);
  const sc: Pt = [1 + squash * 0.5, 1 - squash];
  const o = place(outline, [0, 0], rot, sc).map(([px, py]) => [x + px, y + py + squash * r] as Pt);
  const cr = creases.map((l) => place(l, [0, 0], rot, sc).map(([px, py]) => [x + px, y + py + squash * r] as Pt));
  return (
    <g opacity={opacity}>
      <Stroke pts={o} closed fill={PAPER.ground} draw={draw} seed={`${seed}:o`} w={INK.w * 0.92} />
      {draw >= 1 ? <Doodle paths={cr} w={INK.w * 0.55} seed={`${seed}:c`} taper={[0.4, 0.3]} /> : null}
    </g>
  );
};

/**
 * Where `n` paper balls come to rest on a pile that grows into a mountain: each new ball drops near the
 * middle and settles on the balls already there (a height map), so later balls sit higher. Feed slot i
 * to the i-th ball thrown. `y` is the floor; `spread` the half-width the balls scatter over.
 */
const pileMemo = new Map<string, BallSpec[]>();

export const pileSlots = (n: number, opts: { x: number; y: number; r?: number; spread?: number; seed?: string | number; peak?: number }): BallSpec[] => {
  const key = JSON.stringify([n, opts]);
  const hit = pileMemo.get(key);
  if (hit) return hit;
  const r0 = opts.r ?? 30;
  const spread = opts.spread ?? r0 * 7;
  const s = seedOf(opts.seed ?? 'pile');
  const peakX = opts.peak ?? 0;
  // crumpled paper is squashy: balls nestle into each other a little
  const nest = 0.84;
  const placed: Array<{ x: number; h: number; r: number }> = [];
  const restOn = (x: number, r: number) => {
    let h = r * 0.92;
    let by = -1;
    for (let i = 0; i < placed.length; i++) {
      const b = placed[i];
      const D = (r + b.r) * nest;
      const dx = x - b.x;
      if (Math.abs(dx) >= D) continue;
      const hh = b.h + Math.sqrt(D * D - dx * dx);
      if (hh > h) {
        h = hh;
        by = i;
      }
    }
    return { h, by };
  };
  const out: BallSpec[] = [];
  for (let i = 0; i < n; i++) {
    const r = r0 * (0.8 + 0.38 * hash(s, i * 3));
    let x = peakX + (hash(s, i * 3 + 1) + hash(s, i * 3 + 2) - 1) * spread * 0.35;
    let side = hash(s, i * 3 + 5) > 0.5 ? 1 : -1;
    let rest = restOn(x, r);
    for (let k = 0; k < 400 && rest.by >= 0; k++) {
      const sup = placed[rest.by];
      // stable if another ball also holds it up on the other side
      const other = placed.some((b, bi) => {
        if (bi === rest.by) return false;
        const D = (r + b.r) * nest;
        const d = Math.hypot(x - b.x, rest.h - b.h);
        return d <= D + 1.5 && Math.sign(b.x - x) !== Math.sign(sup.x - x) && b.h < rest.h;
      });
      if (other) break;
      const dir = Math.abs(x - sup.x) < 0.5 ? side : Math.sign(x - sup.x);
      side = dir;
      x += dir * 2.5;
      rest = restOn(x, r);
      if (Math.abs(x - peakX) > spread * 1.6) break;
    }
    placed.push({ x, h: rest.h, r });
    out.push({ x: opts.x + x, y: opts.y - rest.h, r, rot: hash(s, i * 3 + 7) * 360, seed: `ball${i}` });
  }
  pileMemo.set(key, out);
  return out;
};

/** The pile's top (highest ball top) for the first `n` slots: where a figure would stand on it. */
export const pileTop = (slots: BallSpec[], n = slots.length): Pt => {
  let best: Pt = [slots[0]?.x ?? 0, slots[0]?.y ?? 0];
  let top = Infinity;
  for (let i = 0; i < Math.min(n, slots.length); i++) {
    const t = slots[i].y - slots[i].r;
    if (t < top) {
      top = t;
      best = [slots[i].x, t];
    }
  }
  return best;
};

/* ------------------------------------------------------------- objects */

/** A phone's strokes in pen order: [body, screen, speaker] (world px, centre (x, y)). */
export const phonePaths = (x: number, y: number, w = 96, h = 176, rot = 0): Pt[][] => [
  roundRect(x - w / 2, y - h / 2, w, h, w * 0.2, rot),
  roundRect(x - w / 2 + 10, y - h / 2 + 22, w - 20, h - 44, 6, rot),
  place(
    [
      [-w * 0.14, -h / 2 + 11],
      [w * 0.14, -h / 2 + 11],
    ],
    [x, y],
    rot,
  ),
];

/**
 * A phone (portrait), centre (x, y). `children`: world SVG for its screen (shown once it is drawn).
 * `draw` runs the pen through the body, the screen and the speaker in order (`phonePaths`, `doodlePenAt`).
 */
export const Phone: React.FC<{ x: number; y: number; w?: number; h?: number; rot?: number; draw?: number; seed?: string; children?: React.ReactNode }> = ({
  x,
  y,
  w = 96,
  h = 176,
  rot = 0,
  draw = 1,
  seed = 'phone',
  children,
}) => {
  const [body, screen, spk] = phonePaths(x, y, w, h, rot);
  const L = [polyLen(body), polyLen(screen), polyLen(spk)];
  const T = L[0] + L[1] + L[2];
  const part = (i: number) => Math.max(0, Math.min(1, (draw * T - L.slice(0, i).reduce((a, b) => a + b, 0)) / L[i]));
  return (
    <g>
      <Stroke pts={body} closed fill={part(0) >= 1 ? PAPER.ground : undefined} draw={part(0)} seed={`${seed}:b`} />
      {part(1) > 0 ? <Stroke pts={screen} closed w={INK.w * 0.5} draw={part(1)} seed={`${seed}:s`} /> : null}
      {part(2) > 0 ? <Stroke pts={spk} w={INK.w * 0.55} draw={part(2)} seed={`${seed}:k`} /> : null}
      {draw >= 1 ? children : null}
    </g>
  );
};

/** A mic's strokes in pen order: [head, grille ×3, band, handle] (world px; (x, y) the head's centre). */
export const micPaths = (x: number, y: number, size = 1, rot = 0): Pt[][] => {
  const k = size;
  const P = (l: Pt[]) => place(l, [x, y], rot);
  return [
    P(roundRect(-23 * k, -31 * k, 46 * k, 62 * k, 23 * k)),
    P([
      [-17 * k, -10 * k],
      [17 * k, -10 * k],
    ]),
    P([
      [-19 * k, 6 * k],
      [19 * k, 6 * k],
    ]),
    P([
      [0, -26 * k],
      [0, 26 * k],
    ]),
    P([
      [-15 * k, 38 * k],
      [15 * k, 38 * k],
    ]),
    P([
      [0, 40 * k],
      [1.5 * k, 80 * k],
      [3 * k, 118 * k],
    ]),
  ];
};

/** A stage microphone; (x, y) is the centre of its head. `draw` runs the pen through all its strokes (`micPaths`). */
export const Mic: React.FC<{ x: number; y: number; size?: number; rot?: number; draw?: number; seed?: string }> = ({ x, y, size = 1, rot = 0, draw = 1, seed = 'mic' }) => {
  const paths = micPaths(x, y, size, rot);
  const widths = [INK.w, INK.w * 0.5, INK.w * 0.5, INK.w * 0.5, INK.w, INK.w * 1.7];
  const lens = paths.map((l) => Math.max(1, polyLen(l)));
  const T = lens.reduce((a, b) => a + b, 0);
  let acc = 0;
  return (
    <g>
      {paths.map((l, i) => {
        const start = acc;
        acc += lens[i];
        const u = Math.max(0, Math.min(1, (draw * T - start) / lens[i]));
        if (u <= 0) return null;
        return (
          <Stroke
            key={i}
            pts={l}
            w={widths[i]}
            closed={i === 0}
            fill={i === 0 && u >= 1 ? PAPER.ground : undefined}
            taper={i === 5 ? [1, 0.75] : undefined}
            draw={u}
            seed={`${seed}:${i}`}
          />
        );
      })}
    </g>
  );
};

/**
 * A pushpin pinning something to the page: an ink head with a highlight and a soft shadow. `pop` 0 → 1
 * (pass an overshooting spring) as it goes in. (x, y) is where the point enters the page.
 */
export const Pin: React.FC<{ x: number; y: number; size?: number; pop?: number; seed?: string }> = ({ x, y, size = 1, pop = 1, seed = 'pin' }) => {
  if (pop <= 0) return null;
  const k = size * Math.max(0, pop);
  const r = 9 * k;
  return (
    <g>
      <ellipse cx={x + 4 * k} cy={y + 6 * k} rx={r * 1.1} ry={r * 0.6} fill="#1d1d1f" opacity={0.12} />
      <Stroke pts={arc([x, y - 2 * k], r, r, -90, 360, 0, 16)} closed fill={INK.color} w={INK.w * 0.6} seed={`${seed}:h`} />
      <circle cx={x - r * 0.35} cy={y - 2 * k - r * 0.35} r={r * 0.22} fill={PAPER.ground} opacity={0.85} />
    </g>
  );
};

const polyLen = (l: Pt[]) => {
  let L = 0;
  for (let i = 1; i < l.length; i++) L += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]);
  return L;
};

/** A pencil; (x, y) is its tip, `rot` 0 points the tip down-left… it lies along +x from the tip. */
export const Pencil: React.FC<{ x: number; y: number; len?: number; rot?: number; draw?: number; seed?: string }> = ({ x, y, len = 170, rot = -30, draw = 1, seed = 'pencil' }) => {
  const h = 11;
  const tipL = 30;
  const paths: Pt[][] = [
    [
      [tipL, -h],
      [len, -h],
      [len + 6, 0],
      [len, h],
      [tipL, h],
    ],
    [
      [tipL, -h],
      [0, 0],
      [tipL, h],
    ],
    [
      [len - 22, -h],
      [len - 22, h],
    ],
    [
      [tipL, 0],
      [len - 22, 0],
    ],
  ];
  return <Doodle paths={paths.map((l) => place(l, [x, y], rot))} draw={draw} seed={seed} w={INK.w * 0.85} closed={[false, false, false, false]} />;
};

/** A heart; `fill` inks it in. */
export const Heart: React.FC<{ x: number; y: number; size?: number; rot?: number; fill?: boolean; draw?: number; seed?: string; w?: number }> = ({
  x,
  y,
  size = 40,
  rot = 0,
  fill = false,
  draw = 1,
  seed = 'heart',
  w,
}) => <Stroke pts={S.heart(x, y, size, rot)} closed fill={fill ? INK.color : undefined} draw={draw} seed={seed} w={w ?? INK.w * Math.min(1, size / 40)} />;

/**
 * A hand-drawn post card: a frame with scribbled content and no words or numbers. Kinds: 'photo'
 * (hills and a sun), 'video' (a play button), 'face' (someone talking), 'text' (lines of squiggle).
 * A tiny heart and comment bubble sit in its footer.
 */
export const PostCard: React.FC<{ x: number; y: number; w?: number; h?: number; rot?: number; kind?: 'photo' | 'video' | 'face' | 'text'; draw?: number; seed?: string; empty?: boolean }> = ({
  x,
  y,
  w = 220,
  h = 270,
  rot = 0,
  kind = 'photo',
  draw = 1,
  seed = 'card',
  empty = false,
}) => {
  const P = (l: Pt[]) => place(l, [x, y], rot);
  const frame = roundRect(-w / 2, -h / 2, w, h, 16);
  const pad = 18;
  const picH = h * 0.56;
  const pic = roundRect(-w / 2 + pad, -h / 2 + pad, w - pad * 2, picH, 8);
  const top = -h / 2 + pad;
  const left = -w / 2 + pad;
  const pw = w - pad * 2;
  const content: Pt[][] = [];
  if (!empty) {
    if (kind === 'photo') {
      content.push([
        [left + 4, top + picH - 10],
        [left + pw * 0.3, top + picH * 0.48],
        [left + pw * 0.48, top + picH * 0.7],
        [left + pw * 0.66, top + picH * 0.38],
        [left + pw - 4, top + picH - 10],
      ]);
      content.push(arc([left + pw * 0.78, top + picH * 0.24], 11, 11, 0, 360, 0, 14));
    } else if (kind === 'video') {
      content.push(arc([0, top + picH / 2], 30, 30, -90, 360, 0, 24));
      content.push([
        [-9, top + picH / 2 - 15],
        [16, top + picH / 2],
        [-9, top + picH / 2 + 15],
        [-9, top + picH / 2 - 15],
      ]);
    } else if (kind === 'face') {
      content.push(arc([0, top + picH * 0.45], 30, 30, -100, 360, 0, 24));
      content.push(arc([-10, top + picH * 0.42], 3, 3, 0, 360, 0, 8));
      content.push(arc([10, top + picH * 0.42], 3, 3, 0, 360, 0, 8));
      content.push(qbez([-12, top + picH * 0.52], [0, top + picH * 0.62], [12, top + picH * 0.52], 8));
      content.push([
        [0, top + picH * 0.45 + 30],
        [0, top + picH],
      ]);
    } else {
      content.push(...S.textLines(left + 6, top + 22, pw - 12, 4, 24, `${seed}tx`));
    }
    content.push(...S.textLines(left, top + picH + 26, pw, 2, 20, `${seed}t`));
  }
  const foot = top + h - pad * 2 - 6;
  const icons: Pt[][] = empty
    ? []
    : [
        S.heart(left + 10, foot, 16),
        [...arc([left + 46, foot - 1], 10, 8, 120, 300, 0, 14), [left + 39, foot + 10]],
      ];
  const inner = [pic, ...content, ...icons];
  return (
    <g>
      <Stroke pts={P(frame)} closed fill={PAPER.ground} draw={Math.min(1, draw * 2)} seed={`${seed}:f`} />
      {draw > 0.5 ? <Doodle paths={inner.map(P)} draw={(draw - 0.5) * 2} w={INK.w * 0.55} seed={`${seed}:i`} /> : null}
    </g>
  );
};

/* ------------------------------------------------------------ reactions */

/** Laugh lines: three short curved dashes fanning from a laughing head; they jiggle with `t`. */
export const LaughLines: React.FC<{ x: number; y: number; size?: number; side?: 1 | -1; t?: number; seed?: string }> = ({ x, y, size = 30, side = 1, t = 0, seed = 'ha' }) => {
  const j = Math.sin(t * 1.4) * 0.12;
  const lines: Pt[][] = [-34, 0, 34].map((a, i) => {
    const ang = ((a + (side > 0 ? 0 : 180)) * Math.PI) / 180;
    const r0 = size * (0.55 + j);
    const r1 = size * (1.1 + j + (i === 1 ? 0.15 : 0));
    const c: Pt = [x + Math.cos(ang) * r0, y + Math.sin(ang) * r0];
    const e: Pt = [x + Math.cos(ang) * r1, y + Math.sin(ang) * r1];
    return qbez(c, lerpPt(c, e, 0.5).map((v, k) => v + (k === 1 ? -3 : 0)) as Pt, e, 6);
  });
  return <Doodle paths={lines} w={INK.w * 0.7} seed={seed} taper={[0.6, 0.4]} />;
};

/** A falling tear drop (point up), centre (x, y). */
export const Tear: React.FC<{ x: number; y: number; size?: number; seed?: string }> = ({ x, y, size = 14, seed = 'tear' }) => {
  const r = size * 0.45;
  const drop: Pt[] = [[x, y - size * 0.75], ...arc([x, y], r, r, -30, 240, 0, 14), [x, y - size * 0.75]];
  return <Stroke pts={drop} closed fill={PAPER.ground} w={INK.w * 0.6} seed={seed} />;
};

/** A four-point sparkle, scale p 0 → 1 → 0 as it flashes. */
export const Sparkle: React.FC<{ x: number; y: number; r?: number; p?: number; seed?: string }> = ({ x, y, r = 16, p = 1, seed = 'spark' }) => {
  const k = Math.sin(Math.max(0, Math.min(1, p)) * Math.PI);
  if (k <= 0.02) return null;
  return <Doodle paths={S.sparkle(x, y, r * k)} w={INK.w * 0.65} seed={seed} taper={[0.3, 0.3]} />;
};

/** A puff of dust: small loops that pop out, drift up and shrink (p 0 → 1). */
export const DustPuff: React.FC<{ x: number; y: number; p: number; count?: number; size?: number; dir?: number; seed?: string }> = ({ x, y, p, count = 4, size = 12, dir = 0, seed = 'dust' }) => {
  if (p <= 0 || p >= 1) return null;
  const s = seedOf(seed);
  const e = 1 - (1 - p) * (1 - p);
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const a = (((i / count) * 160 - 170 + dir + srnd(s, i) * 20) * Math.PI) / 180;
        const d = size * (1.2 + 2.6 * e) * (0.7 + 0.5 * hash(s, i + 9));
        const r = size * (0.35 + 0.4 * hash(s, i + 20)) * (1 - p * 0.85) * (p < 0.15 ? p / 0.15 : 1);
        const c: Pt = [x + Math.cos(a) * d, y + Math.sin(a) * d - e * size * 0.8];
        return <Stroke key={i} pts={arc(c, r, r, hash(s, i) * 360, 360, 0, 12)} closed w={INK.w * 0.45} seed={`${seed}:${i}`} />;
      })}
    </g>
  );
};

/** Speed lines trailing a moving thing: `count` dashes behind `at`, opposite `dir` (deg, travel direction). */
export const SpeedLines: React.FC<{ x: number; y: number; dir: number; len?: number; spread?: number; count?: number; p?: number; seed?: string }> = ({
  x,
  y,
  dir,
  len = 70,
  spread = 34,
  count = 3,
  p = 1,
  seed = 'speed',
}) => {
  if (p <= 0) return null;
  const s = seedOf(seed);
  const a = (dir * Math.PI) / 180;
  const bx = -Math.cos(a);
  const by = -Math.sin(a);
  const nx = -by;
  const ny = bx;
  return (
    <g opacity={Math.min(1, p)}>
      {Array.from({ length: count }, (_, i) => {
        const off = (i - (count - 1) / 2) * (spread / Math.max(1, count - 1)) * 2;
        const start = 18 + hash(s, i) * 14;
        const l = len * (0.6 + 0.4 * hash(s, i + 5)) * p;
        const p0: Pt = [x + bx * start + nx * off, y + by * start + ny * off];
        const p1: Pt = [p0[0] + bx * l, p0[1] + by * l];
        return <Stroke key={i} pts={[p0, p1]} w={INK.w * 0.55} taper={[0.8, 0.2]} seed={`${seed}:${i}`} />;
      })}
    </g>
  );
};

/** A soft graphite contact shadow on the floor (world SVG). */
export const FloorShadow: React.FC<{ x: number; y: number; rx: number; o?: number }> = ({ x, y, rx, o = 1 }) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (o <= 0) return null;
  return (
    <g>
      <defs>
        <radialGradient id={`fs${uid}`}>
          <stop offset="0" stopColor="#1d1d1f" stopOpacity={0.15 * o} />
          <stop offset="0.6" stopColor="#1d1d1f" stopOpacity={0.06 * o} />
          <stop offset="1" stopColor="#1d1d1f" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={x} cy={y} rx={rx} ry={Math.max(3, rx * 0.14)} fill={`url(#fs${uid})`} />
    </g>
  );
};

/** A quick wobble for something just landed or touched: rotation/offset noise that dies out. */
export const settle = (t: number, at: number, amp = 6, seed = 1) => {
  const d = t - at;
  if (d < 0) return 0;
  return amp * Math.exp(-d * 0.22) * noise1(d * 0.6, seed) * 1.6;
};
