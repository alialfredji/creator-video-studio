import { clock } from '../../grid';
import { BEAD } from './handoff';
import { POOL, hash01, lerp, span, easeIn, type CardPost } from './pool';

/**
 * Cut 2, "Every idea you've posted.": his posts burst out of the blue ink (the idea, where the machines
 * scene leaves it) and stream past the lens, dense and fast, surging on every kick; on the last off-beat
 * the camera whips sideways into the scan wall.
 *
 * Pure geometry. The camera flies forward down one axis through a tunnel of cards that face it. A card at
 * depth d draws at scale P / d about the vanishing point, which is the idea itself: the ink's bead, where
 * the machines scene leaves the dot and where this line's full stop lands (handoff.ts). So every post
 * streams out of the idea. The bead sits right of centre, so the tunnel fans out to the open left.
 */
const C = clock('memory');

export const TUN = {
  /** Bar downbeat: the burst out of the ink. */
  burst: C.b(0),
  /** The kicks the camera surges on. */
  kicks: [C.b(1), C.b(2), C.b(3)],
  /** The whip into the wall, from the off-beat to the next downbeat. */
  whip: [C.b(3.5), C.b(4)] as const,
} as const;

export const P = 1500;
export const VP = BEAD;
/** The fan to the left, in world px: near cards open toward the wide side of the frame. */
const FAN = -560;

/* ------------------------------------------------------------------ travel */

const SURGES = [{ at: TUN.burst, d: 2300, tau: 4.5 }, ...TUN.kicks.map((at) => ({ at, d: 1050, tau: 4 }))];
const GLIDE = 24;

/** How far the camera has flown at frame f (continuous for motion-blur sub-frames). */
export const travel = (f: number) => {
  let t = GLIDE * Math.max(0, f);
  for (const s of SURGES) if (f > s.at) t += s.d * (1 - Math.exp(-(f - s.at) / s.tau));
  return t;
};

/** The whip: the camera pans right, faster and faster, so everything streaks left into the cut. */
const WHIP = 3200;
export const whipOf = (f: number) => WHIP * easeIn(span(f, TUN.whip[0], TUN.whip[1]));

/** A slow roll of the whole tunnel, so it never sits still between kicks. */
const roll = (f: number) => (lerp(-3, 4, span(f, 0, TUN.whip[1])) * Math.PI) / 180;

/* --------------------------------------------------------------- the cards */

export type TunnelCard = { id: string; post: CardPost; x: number; y: number; d0: number; rz: number; ry: number };

/**
 * The tunnel: N cards on a golden-angle spiral around the axis (so no two neighbours line up), one every
 * SPACING px of depth, from just behind the ink drop to past where the camera ends up. The posts cycle,
 * re-shuffled each time round, so a post never comes back while it is still on screen.
 */
const N = 84;
const SPACING = 132;
const D_FIRST = 4000;

const cycleOrder = (cycle: number) =>
  POOL.map((p, i) => ({ p, k: hash01(`memory-tunnel-${cycle}-${p.key}-${i}`) }))
    .sort((a, b) => a.k - b.k)
    .map((o) => o.p);

export const CARDS: TunnelCard[] = Array.from({ length: N }, (_, k) => {
  const cycle = Math.floor(k / POOL.length);
  const post = cycleOrder(cycle)[k % POOL.length];
  const theta = k * 2.39996323 + hash01(`memory-theta-${k}`) * 0.5;
  // Area-even radii from the edge of the line's block out past the frame's corners.
  const r = 330 + 900 * Math.sqrt((k * 0.6180339887) % 1);
  return {
    id: `t${k}`,
    post,
    x: Math.cos(theta) * r * 1.25,
    y: Math.sin(theta) * r * 0.78,
    d0: D_FIRST + k * SPACING + hash01(`memory-d-${k}`) * 60,
    rz: (hash01(`memory-rz-${k}`) * 2 - 1) * 3,
    ry: (hash01(`memory-ry-${k}`) * 2 - 1) * 9,
  };
});

export type Placed = { x: number; y: number; s: number; d: number };

/** Where a card draws at frame f. */
export const placeCard = (c: TunnelCard, f: number): Placed => {
  const d = Math.max(40, c.d0 - travel(f));
  const s = P / d;
  const a = roll(f);
  const x = c.x * Math.cos(a) - c.y * Math.sin(a);
  const y = c.x * Math.sin(a) + c.y * Math.cos(a);
  return { d, s, x: VP.x + (x + FAN) * s - whipOf(f) * s, y: VP.y + y * s };
};

/** Out of the dark: far cards come up from black. */
export const fogOf = (s: number) => span(s, 0.18, 0.34);
/** Past the lens: cards that fill the frame go. */
export const nearOf = (s: number) => 1 - span(s, 1.35, 1.9);
/** Depth of field: blur in screen px for a card at scale s (sharp around the middle of the stream). */
export const dofOf = (s: number) => Math.min(12, 11 * Math.abs(s - 0.62));

/** How fast the stream is moving at frame f, 0 → 1, for the motion blur. */
export const speedOf = (f: number) => {
  const d = travel(f + 0.5) - travel(f - 0.5);
  const w = whipOf(f + 0.5) - whipOf(f - 0.5);
  return Math.min(1, d / 260 + w / 300);
};
