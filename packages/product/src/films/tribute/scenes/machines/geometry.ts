import { BEAT } from '../../grid';
import { H, W } from '../../look';

/**
 * The machine (cut 2): grey cards stamped on every beat and half-beat, nine times as many each time (9,
 * 81, 729, then the whole frame), while the camera pulls back fast. Pure geometry and timing here
 * (Wall.tsx draws it).
 *
 * World units are canvas px at the first stamp, centred on the seed card. The camera maps a world point
 * (x, y) to the canvas as  X = SEED.cx + x · s(f),  Y = SEED.cy + y · s(f), so everything rushes back
 * toward the seed. Card (i, j) is centred at (i · PITCH.x, j · PITCH.y): the seed is (0, 0). The first
 * block is 3×3 and each is 3× wider and taller than the last, centred on the seed (an odd count keeps it
 * in the middle, no pan). The seed itself sits clear below the line; the wall around it fills the frame
 * from the first stamp and runs under the line's darkened band, as the stills do.
 */
export const SEED = { w: 463, h: 600, cx: W / 2, cy: 770 } as const;
export const GAP = 40;
export const PITCH = { x: SEED.w + GAP, y: SEED.h + GAP } as const;
export const RADIUS = 14;

/** The card's insides (world px from its top-left): a picture block and three caption bars. No circles: the circle belongs to the idea. */
export const INSIDE = {
  pad: 34,
  image: { y: 34, h: 384, r: 8 },
  bars: [
    { y: 452, h: 26, w: 0.86 },
    { y: 494, h: 26, w: 0.64 },
    { y: 536, h: 26, w: 0.4 },
  ],
} as const;

export type Timing = {
  /** The beats and half-beats the machine stamps on: 9, 81, 729 cards. */
  stamps: readonly number[];
  /** The half-beat it floods the whole frame on. */
  flood: number;
  /** The frame everything cuts out (the camera stops with it). */
  stop: number;
  /** The camera's scale change per beat (the pull-back). */
  perBeat: number;
};

/** The camera's scale at frame f (fractional for motion blur): an exponential pull-back from the first stamp. */
export const scaleAt = (f: number, t: Timing) => Math.pow(t.perBeat, (Math.min(Math.max(f, t.stamps[0]), t.stop) - t.stamps[0]) / BEAT);

/** Half the side of block n (0 is the 3×3 around the seed). */
const half = (n: number) => (Math.pow(3, n + 1) - 1) / 2;

/** The frame card (i, j) is stamped on: the first block that holds it, or the flood. */
export const stampOf = (i: number, j: number, t: Timing) => {
  for (let n = 0; n < t.stamps.length; n++) if (Math.abs(i) <= half(n) && Math.abs(j) <= half(n)) return t.stamps[n];
  return t.flood;
};

export type Card = { x: number; y: number; w: number; h: number; stamped: number };

/**
 * Every card on (or just off) the canvas at camera time `fc`, of those stamped by frame `f` (stamps are
 * decided on whole frames, so a stamp is never half there inside a motion-blur sample).
 */
export const cardsAt = (fc: number, f: number, t: Timing): Card[] => {
  const s = scaleAt(fc, t);
  const m = 2; // cards of margin
  const iMax = Math.ceil(W / 2 / s / PITCH.x) + m;
  const jUp = Math.ceil(SEED.cy / s / PITCH.y) + m;
  const jDown = Math.ceil((H - SEED.cy) / s / PITCH.y) + m;
  const w = SEED.w * s;
  const h = SEED.h * s;
  const out: Card[] = [];
  for (let j = -jUp; j <= jDown; j++) {
    for (let i = -iMax; i <= iMax; i++) {
      const stamped = stampOf(i, j, t);
      if (stamped > f) continue;
      const X = SEED.cx + i * PITCH.x * s - w / 2;
      const Y = SEED.cy + j * PITCH.y * s - h / 2;
      if (X > W || Y > H || X + w < 0 || Y + h < 0) continue;
      out.push({ x: X, y: Y, w, h, stamped });
    }
  }
  return out;
};
