import type { GlyphName } from './BrandGlyph';
import { readFrames } from './read';
import { channels } from '../data/memory';

/*
 * Channels → one memory → your AI, shared by the landscape film (S04Connect)
 * and the reels (R04Connect): who connects, the timing of the one continuous
 * shot, and the rails between the cards. Everything shows as already connected
 * (Mustafa, 2026-09-25: no loading states, "imagine that it's connected
 * already… just success states"); the rails and the flowing data are the motion. Each scene lays the board out for its
 * canvas and moves the camera across it.
 */

/** A channel on the board. Only his connected accounts carry a number; other sources say what Mysocial takes from them. */
export type ConnectChannel = { glyph: GlyphName; name: string; followers?: number; sub?: string };

/** His four connected accounts, with their real follower counts. */
export const CHANNELS: ConnectChannel[] = channels.map((c) => ({ glyph: c.vendor, name: c.name, followers: c.followers }));

/**
 * The four, then YouTube and Substack (Mustafa, 2026-09-25: "add YouTube and
 * Substack"). Those two are sources Mysocial analyzes, not his accounts, so
 * they carry no number and no "your", in the same words the power-up uses.
 */
export const SOURCES: ConnectChannel[] = [
  ...CHANNELS,
  { glyph: 'youtube', name: 'YouTube', sub: 'Transcripts' },
  { glyph: 'substack', name: 'Substack', sub: 'Newsletters' },
];

export const AIS: Array<{ glyph: GlyphName; name: string }> = [
  { glyph: 'claude', name: 'Claude' },
  { glyph: 'openai', name: 'ChatGPT' },
];

/**
 * One shot: the channels arrive and rail into the memory (a longer list
 * arrives a little faster), the camera moves to the AIs as they arrive, and
 * the memory rails into them.
 */
export const connectTiming = (n: number) => {
  const every = n > 4 ? 3 : 4;
  const appearAt = (i: number) => 2 + i * every;
  const connectAt = (i: number) => appearAt(i) + 7;
  const JOINED = connectAt(n - 1) + 8;
  const PAN = [JOINED + 5, JOINED + 27] as const;
  const LINK_AT = PAN[1];
  const linkedAt = (j: number) => LINK_AT + 8 + j * 3;
  return {
    appearAt,
    connectAt,
    JOINED,
    PAN,
    aiAppear: (j: number) => PAN[0] + 10 + j * 4,
    LINK_AT,
    linkedAt,
    len: linkedAt(1) + 2 + readFrames('Memory connected'),
  };
};

export type Pt = [number, number];
export const bez = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt => {
  const m = 1 - t;
  const a = m * m * m, b = 3 * m * m * t, c = 3 * m * t * t, d = t * t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
};
export const curvePath = (c: [Pt, Pt, Pt, Pt]) => `M${c[0].join(' ')} C${c[1].join(' ')} ${c[2].join(' ')} ${c[3].join(' ')}`;

