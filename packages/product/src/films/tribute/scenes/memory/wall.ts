import { clock } from '../../grid';
import { TYPE } from '../../look';
import { BEAD } from './handoff';
import { POOL, hash01, lerp, span, easeOut, type CardPost } from './pool';

/**
 * Cut 2, "Remembered.": the scan wall, in the launch film's S05Scan look (a tilted masonry wall of his
 * posts, the app's scan beam sweeping it in a diagonal wave, each post coming into colour with a check),
 * then everything streams into one point: the full stop of "Remembered.", the memory.
 *
 * Pure geometry. The wall is a plane tilted back (its top farther away) and turned a little; each tile is
 * drawn at its projected centre and scale with the plane's tilt, so it can leave the wall on its own.
 */
const C = clock('memory');

export const WALL = {
  /** Bar downbeat and chord change: the whip lands on the wall and "Remembered" arrives. */
  in: C.b(4),
  /** The whip-in settles. */
  settled: C.b(4) + 10,
  /** The scan wave: first pass starts, last pass starts. */
  scan: [C.b(4) + 3, C.b(4) + 21] as const,
  /** One beam pass over a post, in frames. */
  pass: 10,
  /** The kick the full stop is born on: the nearest posts start pouring into it, the rest lean in. */
  stream: C.b(6),
  /** The kick everything else pours in on, all at once. */
  implode: C.b(7),
  /** The camera dives into the full stop (the memory, where the next scene opens) as the last posts go in. */
  dive: C.b(7) + 2,
  end: C.len - 1,
} as const;

/* ------------------------------------------------------------------ layout */

const COL_W = 380;
const GAP = 28;
const COLS = 7;
/** Column offsets (masonry), px. */
const OFFSETS = [-120, 60, -260, 20, -180, 110, -60];
const RX = (20 * Math.PI) / 180;
const RZ = (-5 * Math.PI) / 180;
export const TILT = { rx: 20, rz: -5 } as const;
export const P2 = 2400;

export type WallTile = { id: string; post: CardPost; u: number; v: number; w: number; h: number; col: number };

/** The posts down the wall: every post once, then again in another order to fill the columns. */
const order = [...POOL, ...POOL]
  .map((p, i) => ({ p, k: hash01(`memory-wall-${i}-${p.key}`) + (i >= POOL.length ? 1 : 0) }))
  .sort((a, b) => a.k - b.k)
  .map((o) => o.p);

const HEIGHT = 2500;

export const TILES: WallTile[] = (() => {
  const out: WallTile[] = [];
  const y = OFFSETS.map((o) => o - HEIGHT / 2);
  let k = 0;
  // Fill the shortest column next, so the wall stays even.
  for (let guard = 0; guard < 200; guard++) {
    let col = 0;
    for (let c = 1; c < COLS; c++) if (y[c] < y[col]) col = c;
    if (y[col] > HEIGHT / 2) break;
    const post = order[k % order.length];
    k++;
    const h = (COL_W * post.h) / post.w;
    const u = (col - (COLS - 1) / 2) * (COL_W + GAP);
    out.push({ id: `w${out.length}`, post, u, v: y[col] + h / 2, w: COL_W, h, col });
    y[col] += h + GAP;
  }
  return out;
})();

/* ------------------------------------------------------------------ camera */

/**
 * The whip lands from the right at whip speed and decelerates, then the camera keeps drifting and pushing
 * in. The pan runs along the wall, which wraps round (it is wider than the frame by more than a frame), so
 * the whip never runs out of wall.
 */
const WALL_W = COLS * (COL_W + GAP);
const camU = (f: number) => -1800 * (1 - easeOut(span(f, WALL.in, WALL.settled))) + 140 * span(f, WALL.settled, WALL.end);
const camY = (f: number) => lerp(-40, 40, span(f, WALL.in, WALL.end));
const camZ = (f: number) => lerp(0, 420, span(f, WALL.in, WALL.end));
const wrapU = (u: number) => ((((u + WALL_W / 2) % WALL_W) + WALL_W) % WALL_W) - WALL_W / 2;

export type Placed = { x: number; y: number; s: number; d: number };

/** Where a tile draws on the wall at frame f (screen px, and its scale relative to COL_W). */
export const placeTile = (t: WallTile, f: number): Placed => {
  const x0 = wrapU(t.u - camU(f));
  const y0 = t.v * Math.cos(RX);
  const z0 = t.v * Math.sin(RX);
  const x = x0 * Math.cos(RZ) - y0 * Math.sin(RZ);
  const y = x0 * Math.sin(RZ) + y0 * Math.cos(RZ);
  const d = P2 - z0 - camZ(f);
  const s = P2 / d;
  return { d, s, x: 960 + x * s, y: 540 + (y - camY(f)) * s };
};

/* -------------------------------------------------------------------- scan */

/** The diagonal wave, top-left to bottom-right, as on the launch film's wall. */
const waveKey = (t: WallTile) => t.u + t.v * 0.7;
const keys = TILES.map(waveKey);
const kMin = Math.min(...keys);
const kMax = Math.max(...keys);
export const scanStart = (i: number) => lerp(WALL.scan[0], WALL.scan[1], (keys[i] - kMin) / (kMax - kMin));

/* ------------------------------------------------------------------ stream */

/** "Remembered." is set at TYPE.super with its full stop on the bead (handoff.ts). */
export const REMEMBERED_SIZE = TYPE.super;

/** The flight of one post into the dot, in frames: the first trickle slower, the implosion fast. */
const TRICKLE = 8;
const FLIGHT = 7;
/** How many of the nearest posts trickle in before the implosion. */
const FIRST = 9;
/**
 * Each post's release and flight. From the dot's kick a few posts from across the visible wall trickle in,
 * nearest first, so the wall thins evenly; on the next kick everything else goes at once, the farthest
 * last.
 */
const releases = (() => {
  const dot = BEAD;
  const at = TILES.map((t) => placeTile(t, WALL.stream - 1));
  const dist = at.map((p, i) => Math.hypot(p.x - dot.x, p.y - dot.y) + hash01(`memory-rel-${TILES[i].id}`) * 120);
  const order = [...dist.keys()].sort((a, b) => dist[a] - dist[b]);
  const visible = order.filter((i) => at[i].x > 80 && at[i].x < 1840 && at[i].y > 60 && at[i].y < 1020);
  const trickle = Array.from({ length: Math.min(FIRST, visible.length) }, (_, k) => visible[Math.round((k * (visible.length - 1)) / Math.max(1, FIRST - 1))]);
  const rest = order.filter((i) => !trickle.includes(i));
  const out = new Array<{ at: number; len: number }>(TILES.length);
  trickle.forEach((i, k) => {
    out[i] = { at: lerp(WALL.stream, WALL.implode - 3, k / Math.max(1, trickle.length - 1)), len: TRICKLE };
  });
  rest.forEach((i, k) => {
    out[i] = { at: WALL.implode + 3 * (k / Math.max(1, rest.length - 1)), len: FLIGHT };
  });
  return out;
})();

/** Before it goes, every post leans a little toward the dot, as if pulled. */
export const leanOf = (i: number, f: number) => 0.06 * span(f, WALL.stream, releases[i].at);

/** How far post i is on its flight into the dot at frame f, 0 → 1, linear. */
export const flightOf = (i: number, f: number) => span(f, releases[i].at, releases[i].at + releases[i].len);

/** The fraction of the wall that has arrived in the dot by frame f (smooth). */
export const absorbedOf = (f: number) => {
  let n = 0;
  for (let i = 0; i < TILES.length; i++) n += span(f, releases[i].at + releases[i].len - 2, releases[i].at + releases[i].len);
  return n / TILES.length;
};

/** The pour accelerates into the dot, like water into a drain, and turns as it goes. */
const SWIRL = 40;
export const pourEase = (t: number) => Math.pow(t, 2.2);

/** Where a tile draws at flight progress t: from its place on the wall into the dot, arriving about the dot's size. */
export const poured = (from: Placed, t: number, tileH: number, dot: { x: number; y: number }): Placed & { spin: number } => {
  const e = pourEase(t);
  const dx = from.x - dot.x;
  const dy = from.y - dot.y;
  const a = (SWIRL * e * Math.PI) / 180;
  const k = 1 - e;
  const sEnd = 30 / tileH;
  return {
    d: from.d,
    s: sEnd + (from.s - sEnd) * (1 - Math.pow(t, 1.5)),
    x: dot.x + (dx * Math.cos(a) - dy * Math.sin(a)) * k,
    y: dot.y + (dx * Math.sin(a) + dy * Math.cos(a)) * k,
    spin: SWIRL * 0.6 * e,
  };
};

/** How fast the wall is moving at frame f, 0 → 1, for the motion blur. */
export const wallSpeedOf = (f: number) => Math.min(1, Math.abs(camU(f + 0.5) - camU(f - 0.5)) / 120);

/**
 * The dive: from the kick, the camera flies into the full stop until the dot fills the frame (the
 * memory, where the Understood scene opens). Slow at first, so "Remembered." holds its reading time,
 * then all at once.
 */
const DIVE_MAX = 75;
export const diveOf = (f: number) => Math.exp(Math.log(DIVE_MAX) * Math.pow(span(f, WALL.dive, WALL.end), 3));
