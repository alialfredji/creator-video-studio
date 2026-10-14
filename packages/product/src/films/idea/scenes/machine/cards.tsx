import React from 'react';
import { type Pt, INK, PAPER, RULER, Stroke, place, roundRect } from '../../kit';
import { CARD as PAGE_CARD } from '../making/page';

/** The creator's post size on Making's page (156 × 190): a copy is exactly that. */
export const CARD = PAGE_CARD;

/** The flat grey the machine fills a picture with: the inside of a copy, "blank grey". */
export const BLANK = '#d4d4d8';

/**
 * THE COPY: what the machine makes of a post. The creator's card frame, ruled perfectly in pencil grey (no
 * boil, no pressure, no taper), and nothing inside it: a flat grey picture and two ruled bars where the
 * words were; no heart, no comment, no pin. The draughtsman's construction marks (`marks` 0..1) overshoot
 * its corners, as on the machine itself.
 *
 * World-space SVG, (x, y) the card's centre. `pop` scales it.
 */
export const CopyCard: React.FC<{
  x: number;
  y: number;
  w?: number;
  h?: number;
  rot?: number;
  pop?: number;
  marks?: number;
  seed?: string;
  opacity?: number;
}> = ({ x, y, w = CARD.w, h = CARD.h, rot = 0, pop = 1, marks = 0, seed = 'copy', opacity = 1 }) => {
  if (pop <= 0.01 || opacity <= 0.01) return null;
  const P = (l: Pt[]) => place(l, [x, y], rot, pop);
  const pad = 15;
  const picH = h * 0.56;
  const top = -h / 2 + pad;
  const left = -w / 2 + pad;
  const pw = w - pad * 2;
  const frame = roundRect(-w / 2, -h / 2, w, h, 14);
  const pic = roundRect(left, top, pw, picH, 7);
  const bars: Pt[][] = [
    [
      [left + 2, top + picH + 21],
      [left + pw * 0.84, top + picH + 21],
    ],
    [
      [left + 2, top + picH + 38],
      [left + pw * 0.5, top + picH + 38],
    ],
  ];
  const o = 12;
  const ticks: Pt[][] =
    marks > 0.01
      ? [
          [[-w / 2 - o, -h / 2 + 14], [-w / 2 + 26, -h / 2 + 14]],
          [[-w / 2 + 14, -h / 2 - o], [-w / 2 + 14, -h / 2 + 26]],
          [[w / 2 + o, h / 2 - 14], [w / 2 - 26, h / 2 - 14]],
          [[w / 2 - 14, h / 2 + o], [w / 2 - 14, h / 2 - 26]],
        ]
      : [];
  const picPts = P(pic);
  return (
    <g opacity={opacity}>
      <Stroke pts={P(frame)} closed fill={PAPER.ground} hand={0} w={INK.w * 1.05} seed={`${seed}:f`} />
      <path d={'M' + picPts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L') + 'Z'} fill={BLANK} />
      <Stroke pts={picPts} closed hand={0} w={INK.w * 0.6} seed={`${seed}:p`} />
      {bars.map((b, i) => (
        <Stroke key={i} pts={P(b)} hand={0} w={INK.w * 0.6} seed={`${seed}:b${i}`} />
      ))}
      {ticks.map((tk, i) => (
        <Stroke key={`t${i}`} pts={P(tk)} hand={0} w={INK.w * 0.4} opacity={marks} rulerColor={RULER.hatch} seed={`${seed}:t${i}`} />
      ))}
    </g>
  );
};

/** Ruled speed lines: the machine's motion marks (straight, grey, even), trailing `at` against `dir` (deg). */
export const RuledLines: React.FC<{ x: number; y: number; dir: number; len?: number; spread?: number; count?: number; o?: number }> = ({ x, y, dir, len = 120, spread = 60, count = 3, o = 1 }) => {
  if (o <= 0.01) return null;
  const a = (dir * Math.PI) / 180;
  const bx = -Math.cos(a);
  const by = -Math.sin(a);
  const nx = -by;
  const ny = bx;
  return (
    <g opacity={o}>
      {Array.from({ length: count }, (_, i) => {
        const off = (i - (count - 1) / 2) * (spread / Math.max(1, count - 1));
        const l = len * (i % 2 ? 0.7 : 1);
        const p0: Pt = [x + nx * off, y + ny * off];
        const p1: Pt = [p0[0] + bx * l, p0[1] + by * l];
        return <Stroke key={i} pts={[p0, p1]} hand={0} w={INK.w * 0.5} seed={`rl${i}`} />;
      })}
    </g>
  );
};

/**
 * The scan, made to read on a phone: the kit's beam (thin, 7% fill) is the draughtsman's version; this lays a
 * firmer fan from the lens, a heavy ruled scan line, and a faint grey wash over what it has swept.
 */
export const ScanBeam: React.FC<{ from: Pt; x0: number; x1: number; y: number; top: number; on?: number }> = ({ from, x0, x1, y, top, on = 1 }) => {
  if (on <= 0.01) return null;
  const tri = `M${from[0]} ${from[1]}L${x0} ${y}L${x1} ${y}Z`;
  return (
    <g opacity={on}>
      <path d={tri} fill={RULER.color} opacity={0.1} />
      <rect x={x0} y={top} width={x1 - x0} height={Math.max(0, y - top)} fill={RULER.hatch} opacity={0.28} />
      <Stroke pts={[from, [x0, y]]} hand={0} w={INK.w * 0.7} seed="sb0" />
      <Stroke pts={[from, [x1, y]]} hand={0} w={INK.w * 0.7} seed="sb1" />
      <Stroke pts={[[x0 - 10, y], [x1 + 10, y]]} hand={0} w={INK.w * 1.3} seed="sbl" />
    </g>
  );
};

/** The machine's impact: short ruled dashes bursting out square (p 0 → 1), grey, even, no wobble. */
export const RuledPing: React.FC<{ x: number; y: number; r0?: number; r1?: number; p: number; count?: number; tilt?: number }> = ({ x, y, r0 = 60, r1 = 110, p, count = 8, tilt = 0 }) => {
  if (p <= 0 || p >= 1) return null;
  const e = 1 - (1 - p) * (1 - p);
  return (
    <g opacity={1 - p * 0.5}>
      {Array.from({ length: count }, (_, i) => {
        const a = ((i / count) * 360 + tilt) * (Math.PI / 180);
        const a0 = r0 + (r1 - r0) * e;
        const a1 = a0 + (r1 - r0) * 0.45 * (1 - e) + 4;
        return <Stroke key={i} pts={[[x + Math.cos(a) * a0, y + Math.sin(a) * a0], [x + Math.cos(a) * a1, y + Math.sin(a) * a1]]} hand={0} w={INK.w * 0.8} seed={`rp${i}`} />;
      })}
    </g>
  );
};

/**
 * The machine's copy of the idea: a perfect ruled circle with the draughtsman's centre mark, and nothing
 * inside it. (x, y) its centre, `r` its radius; `pop` scales it in.
 */
export const EmptyCircle: React.FC<{ x: number; y: number; r: number; pop?: number; seed?: string; opacity?: number }> = ({ x, y, r, pop = 1, seed = 'empty', opacity = 1 }) => {
  if (pop <= 0.01) return null;
  const rr = r * pop;
  const ring: Pt[] = [];
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2 - Math.PI / 2;
    ring.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  const m = rr + 9 * pop;
  return (
    <g opacity={opacity}>
      <Stroke pts={ring} closed hand={0} w={INK.w * 1.05} fill={PAPER.ground} seed={`${seed}:r`} />
      <Stroke pts={[[x - m, y], [x + m, y]]} hand={0} w={INK.w * 0.36} rulerColor={RULER.hatch} seed={`${seed}:h`} />
      <Stroke pts={[[x, y - m], [x, y + m]]} hand={0} w={INK.w * 0.36} rulerColor={RULER.hatch} seed={`${seed}:v`} />
    </g>
  );
};
