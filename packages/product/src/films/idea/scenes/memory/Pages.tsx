import React, { useId } from 'react';
import { INK, PAPER, PostCard, type Pt, Stroke, place, roundRect } from '../../kit';
import { CARD, type CardSpec } from '../making/page';
import { PAGE, SPINE_X } from './plan';

/**
 * THE PAGES: the machine's empty copies (the pile scene 5 leaves), a post flying free of its page, and
 * the notebook's gutter. The pages of posts themselves are scene 3's (making/page: pinned cards, tiny
 * audiences peeking over their tops), so flipping back shows the same pages we watched being made.
 */

/** The grey the machine fills a copy's picture with (as scene 4 draws its copies). */
const BLANK = '#d4d4d8';

/** A copy as the machine made it: the frame, perfect and ruled; inside, nothing (flat grey, two bars). */
export const CopyCard: React.FC<{ x: number; y: number; rot?: number; s?: number; seed: string }> = ({ x, y, rot = 0, s = 1, seed }) => {
  const w = CARD.w;
  const h = CARD.h;
  const pad = 15;
  const picH = h * 0.56;
  const top = -h / 2 + pad;
  const left = -w / 2 + pad;
  const pw = w - pad * 2;
  const P = (l: Pt[]) => place(l, [x, y], rot, s);
  const frame = P(roundRect(-w / 2, -h / 2, w, h, 14));
  const pic = P(roundRect(left, top, pw, picH, 7));
  const bars: Pt[][] = [
    P([
      [left + 2, top + picH + 21],
      [left + pw * 0.84, top + picH + 21],
    ]),
    P([
      [left + 2, top + picH + 38],
      [left + pw * 0.5, top + picH + 38],
    ]),
  ];
  return (
    <g>
      <Stroke pts={frame} closed fill={PAPER.ground} hand={0} w={INK.w * 1.05} seed={`${seed}:f`} />
      <path d={'M' + pic.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L') + 'Z'} fill={BLANK} />
      <Stroke pts={pic} closed hand={0} w={INK.w * 0.6} seed={`${seed}:p`} />
      {bars.map((b, i) => (
        <Stroke key={i} pts={b} hand={0} w={INK.w * 0.6} seed={`${seed}:b${i}`} />
      ))}
    </g>
  );
};

/** The pile of copies the creator climbed out of: [x, y, rot, scale] (world px, the floor is 0). */
const COPIES: Array<[number, number, number, number]> = [
  // the bottom layer, lying every which way
  [70, -64, -78, 1],
  [196, -70, 84, 1.02],
  [330, -66, -86, 1],
  [452, -62, 80, 0.98],
  [548, -54, -70, 0.94],
  // the middle
  [140, -170, -22, 0.98],
  [270, -186, 14, 1],
  [396, -172, -30, 0.98],
  [500, -140, 38, 0.94],
  // the top
  [216, -268, 8, 0.96],
  [340, -282, -16, 0.98],
  [276, -352, 26, 0.92],
  // spilled at its foot
  [-6, -36, -84, 0.9],
];

export const CopyPile: React.FC<{ x?: number }> = ({ x = 0 }) => (
  <g>
    {COPIES.map(([cx, cy, rot, s], i) => (
      <CopyCard key={i} x={x + cx} y={cy} rot={rot} s={s} seed={`copy${i}`} />
    ))}
  </g>
);

/** A post off its page (no pin, no audience): the kit's PostCard at its page size, scaled about its centre. */
export const Post: React.FC<{ c: CardSpec; x?: number; y?: number; rot?: number; s?: number }> = ({ c, x, y, rot, s = 1 }) => (
  <g transform={`translate(${x ?? c.x} ${y ?? c.y}) rotate(${rot ?? c.rot}) scale(${s})`}>
    <PostCard x={0} y={0} w={c.w} h={c.h} kind={c.kind} seed={c.seed} />
  </g>
);

/** The notebook's gutter: a soft shade into the spine, both sides. */
export const Gutter: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const h = PAGE.y1 - PAGE.y0;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`gr${uid}`} x1={SPINE_X} y1="0" x2={SPINE_X + 120} y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#54422a" stopOpacity={0.2} />
          <stop offset="0.25" stopColor="#54422a" stopOpacity={0.08} />
          <stop offset="1" stopColor="#54422a" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`gl${uid}`} x1={SPINE_X} y1="0" x2={SPINE_X - 70} y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#54422a" stopOpacity={0.16} />
          <stop offset="1" stopColor="#54422a" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect x={SPINE_X} y={PAGE.y0} width={120} height={h} fill={`url(#gr${uid})`} />
      <rect x={SPINE_X - 70} y={PAGE.y0} width={70} height={h} fill={`url(#gl${uid})`} />
      <rect x={SPINE_X - 1} y={PAGE.y0} width={2} height={h} fill="#54422a" opacity={0.12} />
    </g>
  );
};
