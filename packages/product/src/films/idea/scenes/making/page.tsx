import React from 'react';
import { type Pt, type Reaction, Audience, PostCard, Pin, hash, lerp, seedOf, springAt } from '../../kit';

/**
 * Making's page of posts: hand-drawn post cards pinned to the page, each with a few tiny audience
 * members peeking over its top edge and reacting. Pure layout data plus one component, so the next
 * scene can draw exactly the same page (scenes/Making.tsx → HANDOFF.page, <PageOfPosts>).
 *
 * Geometry (world px, the floor at y 0): two rows of cards, ROW_A high, ROW_B low; an audience member's
 * feet are 45 px below its card's top edge (hidden behind the card), so it peeks out from the waist up.
 */
export type CardKind = 'photo' | 'video' | 'face' | 'text';
export type AudienceSpec = {
  x: number;
  y: number;
  react: Reaction;
  since: number;
  face: number;
  hair: number;
  seed: string;
  /** a second reaction it switches to (the ovation): from `then.since` it plays `then.react` */
  then?: { react: Reaction; since: number };
};
export type CardSpec = {
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  kind: CardKind;
  seed: string;
  /** frame it lands on the page (pinned); audiences pop up after */
  at: number;
  audience: AudienceSpec[];
};

export const CARD = { w: 156, h: 190 } as const;
export const ROW_A = -440;
export const ROW_B = -170;
const PITCH = 210;
/** an audience member's feet sit this far below the card's top edge (it peeks out from the waist up) */
export const PEEK = 45;

const KINDS: CardKind[] = ['video', 'photo', 'face', 'text'];
const REACTS: Reaction[] = ['cheer', 'heartHands', 'laugh', 'clap', 'tear', 'heart', 'cheer', 'laugh'];

/** Audience members over a card: 1–3 of them, spread along its top edge, popping up `delay` after it lands. */
const audienceFor = (c: { x: number; y: number; w: number; h: number; seed: string; at: number }, n: number, delay: number, first?: Reaction[]): AudienceSpec[] => {
  const s = seedOf(c.seed);
  const top = c.y - c.h / 2;
  return Array.from({ length: n }, (_, i) => {
    const u = n === 1 ? 0.5 : 0.18 + (0.64 * i) / (n - 1);
    const react = first?.[i] ?? REACTS[Math.floor(hash(s, i + 3) * REACTS.length)];
    return {
      x: c.x - c.w / 2 + c.w * u + (hash(s, i + 9) - 0.5) * 14,
      y: top + PEEK,
      react,
      since: c.at + delay + i * 2,
      face: (hash(s, i + 5) > 0.5 ? 1 : -1) * (0.25 + 0.35 * hash(s, i + 6)),
      hair: Math.floor(hash(s, i + 7) * 5),
      seed: `${c.seed}a${i}`,
    };
  });
};

/**
 * A page's worth of cards: ROW_A across the top, ROW_B along the bottom (on the floor row), skipping
 * ROW_B slots inside the x ranges of `keepClear` (where the creator stands). `xA` / `xB` override the
 * columns; `at` is when they land (negative: already there), `spread` scatters that.
 */
export const pageLayout = (seed: string, opts: { at?: number; spread?: number; keepClear?: Array<[number, number]>; xA?: number[]; xB?: number[] } = {}): CardSpec[] => {
  const s = seedOf(seed);
  const xA = opts.xA ?? Array.from({ length: 11 }, (_, i) => -390 + i * PITCH);
  const xB = opts.xB ?? Array.from({ length: 11 }, (_, i) => -390 + i * PITCH);
  const clear = opts.keepClear ?? [];
  const free = (x: number) => !clear.some(([a, b]) => x + CARD.w / 2 > a && x - CARD.w / 2 < b);
  const cards: CardSpec[] = [];
  const add = (x: number, y: number, i: number) => {
    const c = {
      x: x + (hash(s, i) - 0.5) * 18,
      y: y + (hash(s, i + 40) - 0.5) * 22,
      w: CARD.w,
      h: CARD.h,
      rot: (hash(s, i + 80) - 0.5) * 9,
      kind: KINDS[Math.floor(hash(s, i + 120) * KINDS.length)],
      seed: `${seed}c${i}`,
      at: (opts.at ?? 0) + (opts.spread ?? 0) * hash(s, i + 160),
    };
    cards.push({ ...c, audience: audienceFor(c, 1 + Math.floor(hash(s, i + 200) * 2.4), 3) });
  };
  xA.forEach((x, i) => add(x, ROW_A, i));
  xB.forEach((x, i) => (free(x) ? add(x, ROW_B, i + 50) : null));
  return cards;
};

/** One card on the page: it flies in from `from` (or pops), lands with a squash, is pinned, and its audience peeks up. */
export const CardOnPage: React.FC<{ c: CardSpec; t: number; frame: number; from?: Pt; flight?: number }> = ({ c, t, frame, from, flight = 5 }) => {
  if (t < c.at - (from ? flight : 0)) return null;
  let x = c.x;
  let y = c.y;
  let rot = c.rot;
  let sc = 1;
  if (from && t < c.at) {
    const u = (t - (c.at - flight)) / flight;
    const e = 1 - (1 - u) * (1 - u);
    x = lerp(from[0], c.x, e);
    y = lerp(from[1], c.y, e) - Math.sin(u * Math.PI) * 60;
    rot = lerp(-18, c.rot, e);
    sc = lerp(0.55, 1, e);
  } else if (!from) {
    sc = Math.max(0, springAt(t, c.at - 3, 2.2, 0.45));
  }
  const landed = t >= c.at;
  const squash = landed && t - c.at < 3 ? 0.06 * (1 - (t - c.at) / 3) : 0;
  const pin = landed ? springAt(frame, c.at, 2.4, 0.4) : 0;
  return (
    <g>
      {/* the audience peeks out from behind the card, so they are drawn first */}
      {landed
        ? c.audience.map((a) => {
            if (t < a.since) return null;
            const rise = Math.min(1.08, springAt(t, a.since, 2, 0.5));
            const now = a.then && t >= a.then.since ? { react: a.then.react, since: a.then.since } : { react: a.react, since: a.since + 2 };
            return <Audience key={a.seed} x={a.x} y={a.y + (1 - rise) * 120} react={now.react} t={t} since={now.since} face={a.face} hair={a.hair} seed={a.seed} />;
          })
        : null}
      <g transform={`translate(${x} ${y}) scale(${sc * (1 + squash)} ${sc * (1 - squash)}) translate(${-x} ${-y})`}>
        <PostCard x={x} y={y} w={c.w} h={c.h} rot={rot} kind={c.kind} seed={c.seed} />
      </g>
      <Pin x={c.x + Math.sin((c.rot * Math.PI) / 180) * (c.h / 2 - 14)} y={c.y - c.h / 2 + 14} pop={pin} seed={`${c.seed}pin`} />
    </g>
  );
};

/** A whole page of posts at drawing time t (cards that have landed, their audiences reacting). */
export const PageOfPosts: React.FC<{ cards: CardSpec[]; t: number; frame: number }> = ({ cards, t, frame }) => (
  <g>
    {cards.map((c) => (
      <CardOnPage key={c.seed} c={c} t={t} frame={frame} />
    ))}
  </g>
);
