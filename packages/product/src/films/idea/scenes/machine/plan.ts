import { SCENES, sceneLen, supersOf } from '../../timeline';
import { HANDOFF as MAKING } from '../Making';
import { type CardSpec } from '../making/page';
import {
  type CamKey,
  type Expr,
  type PageRect,
  type Pose,
  type Pt,
  EXPR,
  POSES,
  addPose,
  armTo,
  breathe,
  dist,
  exprTrack,
  hash,
  jointsOf,
  lerp,
  mirror,
  poseTrack,
  ramp,
  seedOf,
  settleOf,
  superHold,
  superReady,
  withPose,
} from '../../kit';
import { cardHeap } from './heap';
import { type Script } from './wall';
import { body as makingBody, face as makingFace, LEN as MAKING_LEN } from '../making/plan';

/**
 * The Machine's plan (scene 4, 195 frames): every moment, place and move as data. Machine.tsx draws it.
 *
 * Geography (world px, the floor at y 0), all inherited from Making's last page (HANDOFF): two rows of the
 * creator's posts across the page (row A high, row B low, a gap in row B where the creator stands), a few
 * little people peeking over every card. The machine comes in from the page's LEFT edge (x −620) along the
 * floor and parks in the gap behind the creator (MX). Its station (where it stamps) is the creator's own
 * spot, right under the post it scans (row A's video card). Copies leave the station in ruler-straight
 * lines and land exactly on the creator's posts, nearest first; the rest pile into the gap over the creator.
 */
export const LEN = sceneLen('machine');
export const FILM0 = SCENES.machine[0];

/** Scene-relative frames of the key moments (for fitting the film to music with lib/Warp). */
export const SYNC = {
  /** the creator's eyes flick back: something is coming */
  peek: 9,
  /** the machine bursts in from the page's left edge */
  arrive: 12,
  /** THUNK: it stops dead behind the creator, its stamp over the creator's head; the cheering stops dead */
  thunk: 20,
  /** the take: "!", it spins round and scrambles away */
  take: 22,
  /** the lens snaps to the creator… */
  lensYou: 28,
  /** …and up to the post above the creator's spot */
  lensPost: 32,
  /** the scan sweeps that post, top to bottom */
  scan: 34,
  scanEnd: 44,
  /** the stamp ratchets back: tick, tick, tick */
  ratchet: 45,
  /** STAMP: the copy, where the creator stood. Perfect, and empty */
  stamp: 54,
  /** every head on the page turns to the copy */
  crane: 56,
  /** the copy flies up onto its own original; from here every stamp sends a copy onto a post */
  cover: 66,
  /** the first yawn (it ripples out over the page as the posts go grey) */
  yawn: 77,
  /** the first back turned (the same ripple) */
  away: 111,
  /** copies start piling up around the creator: waist-deep (96), chest-deep (108) */
  pile: 90,
  /** it holds the idea up out of the paper */
  holdUp: 98,
  /** it looks up: the tower of copies on its right teeters; 112–121 it slides down over it (the avalanche) */
  flood: 110,
  /** gone: the last copy lands on the idea */
  bury: 121,
  /** the camera pulls back to the whole page */
  wide: 118,
  /** "Machines can make anything now." starts printing */
  line: 124,
  /** the last stamp before the cut (silence) */
  last: 194,
} as const;

/* ------------------------------------------------------------------ places */

/** Making's page as a sheet (its riffle's page): paper inside, the desk beyond. The machine enters from x0. */
export const PAGE: PageRect = { x0: -620, y0: -1164, x1: 1980, y1: 356 };
export const CARDS: CardSpec[] = MAKING.page.cards as unknown as CardSpec[];
export const HOME: Pt = [MAKING.creator.at[0], MAKING.creator.at[1]];

/**
 * The machine: the kit's, a touch bigger than the kit's default (scale 1.1: its antenna slips between two of
 * row A's posts), parked in the gap behind the creator, close enough that its stamp hangs over the
 * creator's head when it stops.
 */
export const MS = 1.1;
export const MX = -10;
/** where it starts (off the page, on the desk) */
export const MX0 = -1180;

/** The post it scans: row A's video card above the creator's spot. Its copy is stamped straight below it. */
export const ORIGINAL = CARDS.find((c) => c.seed === 'careerc3') as CardSpec;
/** the station: the copy's centre (row B's height, under the original) */
export const STATION: Pt = [ORIGINAL.x, -170];
/** the stamp's face: down (on the copy), up (ready), and at rest over the creator's head when it arrives */
export const STAMP_DOWN: Pt = [STATION[0], STATION[1] - 36];
export const STAMP_UP: Pt = [STATION[0], -296];
export const STAMP_REST: Pt = [246, -312];
/** the ratchet back before the first stamp: three clicks */
export const STAMP_COCK: Pt[] = [
  [232, -308],
  [218, -303],
  [204, -298],
];
/** the lens (world) and the front of the treads (the pivot it pitches over when it stops dead) */
export const LENS: Pt = [MX + 44 * MS, -186 * MS];
export const PIVOT: Pt = [MX + 148 * MS, 0];

/** Where the creator scrambles to (clear of the copy that takes its place). */
export const BACK_X = 440;
/** The pile banks up against the station's copy: no card's centre left of this (the station stays clear). */
export const HEAP_MIN_X = 392;

/* ----------------------------------------------------------------- stamps */

/** Every stamp (scene frames): 12, 10, 8, 6, 6 apart, then a hammering 4. */
export const STAMPS: number[] = (() => {
  const out: number[] = [SYNC.stamp];
  let f: number = SYNC.stamp;
  for (const g of [12, 10, 8, 6, 6, 4]) out.push((f += g));
  while (f + 4 <= SYNC.last) out.push((f += 4));
  return out;
})();

/** Copies fly ruler-straight at this speed (px per frame), no arc, no spin: the machine never misses. */
const SPEED = 125;
const flightFrames = (d: number) => Math.max(4, Math.round(3 + d / SPEED));

/**
 * A copy's trip: leaves the station at `eject`, lands at `land` (on a post, or on the heap). `slide`: after
 * landing it slides on, from `to` to `slide.to` over [at, at + dur) (the avalanche).
 */
export type Trip = {
  id: string;
  eject: number;
  land: number;
  from: Pt;
  to: Pt;
  rot: number;
  onCard?: CardSpec;
  slide?: { at: number; dur: number; to: Pt; rot: number };
  /** flies and rests behind the creator (the tower on its right), until it slides */
  back?: boolean;
};

/** Where a landed trip rests at frame f (after its slide, if any): a fall, accelerating. */
export const restAt = (tr: Trip, f: number): { x: number; y: number; rot: number } => {
  if (!tr.slide || f < tr.slide.at) return { x: tr.to[0], y: tr.to[1], rot: tr.rot };
  const u = Math.min(1, (f - tr.slide.at) / tr.slide.dur);
  const e = u * u;
  return { x: lerp(tr.to[0], tr.slide.to[0], e), y: lerp(tr.to[1], tr.slide.to[1], e), rot: lerp(tr.rot, tr.slide.rot, e) };
};

/**
 * The covering: the first copy goes onto its own original, then one copy per stamp onto every other post,
 * nearest the station first (a grey wave spreading over the page).
 */
export const COVERS: Trip[] = (() => {
  const rest = CARDS.filter((c) => c !== ORIGINAL).sort((a, b) => dist([a.x, a.y], STATION) - dist([b.x, b.y], STATION));
  return [ORIGINAL, ...rest].map((c, k) => {
    const eject = STAMPS[k + 1];
    const d = dist(STATION, [c.x, c.y]);
    return { id: `cover${k}`, eject, land: eject + flightFrames(d), from: STATION, to: [c.x, c.y], rot: c.rot, onCard: c };
  });
})();

/** When each post goes grey (its copy lands on it), by seed. */
export const COVERED_AT: Record<string, number> = Object.fromEntries(COVERS.map((c) => [c.onCard!.seed, c.land]));

/**
 * The burial, card by card, placed by hand around the creator (it stands at BACK_X facing the machine:
 * head at about (460, −260), the idea held up at about (380, −280)). Each is flung from the station at `eject`:
 * - two on their sides over its legs (waist-deep by 96), two over its chest (chest-deep by 108);
 * - meanwhile a tower of copies on its right, five high, teetering;
 * - then the tower's top three slide down over it (`slide`): its head (117), its shoulder, and last the idea (121).
 */
type Burial = { eject: number; to: Pt; rot: number; slide?: { at: number; to: Pt; rot: number }; back?: boolean };
const BURIAL: Burial[] = [
  { eject: SYNC.pile, to: [430, -88], rot: 80 },
  { eject: SYNC.pile, to: [600, -96], rot: 8, back: true },
  { eject: SYNC.pile + 6, to: [520, -92], rot: -76 },
  { eject: SYNC.pile + 6, to: [676, -100], rot: -10, back: true },
  { eject: SYNC.pile + 10, to: [632, -198], rot: -16, slide: { at: SYNC.flood + 6, to: [392, -322], rot: -14 }, back: true },
  { eject: SYNC.pile + 10, to: [646, -386], rot: 22, slide: { at: SYNC.flood + 2, to: [476, -262], rot: -8 }, back: true },
  { eject: SYNC.pile + 14, to: [404, -120], rot: 12 },
  { eject: SYNC.pile + 14, to: [600, -292], rot: 9, slide: { at: SYNC.flood + 4, to: [556, -250], rot: 15 }, back: true },
  { eject: SYNC.pile + 18, to: [536, -114], rot: -9 },
];
const SLIDE = 5;

/**
 * The pile: the burial, then one copy a stamp onto the heap's right side, which keeps growing through the
 * wide (stacked by the height map on top of the burial).
 */
export const HEAP: { trips: Trip[] } = (() => {
  const s = seedOf('heap');
  const trips: Trip[] = BURIAL.map((b, k) => ({
    id: `bury${k}`,
    eject: b.eject,
    land: b.eject + flightFrames(dist(STATION, b.to)) + (k % 2),
    from: STATION,
    to: b.to,
    rot: b.rot,
    slide: b.slide ? { at: b.slide.at, dur: SLIDE, to: b.slide.to, rot: b.slide.rot } : undefined,
    back: b.back,
  }));
  // the wide: one a stamp after the burial, onto the right of the heap
  const lastBurial = Math.max(...BURIAL.map((b) => b.eject));
  const after = STAMPS.filter((f) => f > lastBurial);
  const drops = after.map((f, i) => ({ x: 480 + 460 * hash(s, i + 50), eject: f, i }));
  const timed = drops.map((d) => ({ ...d, land: d.eject + flightFrames(dist(STATION, [d.x, -260])) }));
  timed.sort((a, b) => a.land - b.land || a.i - b.i);
  const finals = BURIAL.map((b) => (b.slide ? b.slide.to : b.to));
  const slots = cardHeap(
    timed.map((d) => ({ x: d.x })),
    { r: 60, seed: 'heap', lift: 66, maxRot: 32, minX: HEAP_MIN_X, preset: finals.map((p) => ({ x: p[0], y: p[1] })) },
  );
  timed.forEach((d, k) => trips.push({ id: `heap${k}`, eject: d.eject, land: d.land, from: STATION, to: [slots[k].x, slots[k].y], rot: slots[k].rot }));
  return { trips };
})();

/** Every copy in the air or landed, in landing order. */
export const TRIPS: Trip[] = [...COVERS, ...HEAP.trips].sort((a, b) => a.land - b.land);

/* ------------------------------------------------------------ the machine */

/** The machine's x (ones: it moves like a machine, smooth and even, while the drawing lives on twos). */
export const machineX = (f: number) => (f <= SYNC.arrive ? MX0 : f >= SYNC.thunk ? MX : lerp(MX0, MX, (f - SYNC.arrive) / (SYNC.thunk - SYNC.arrive)));

/** Its jolt as it stops dead: a pitch forward over the front of its treads, and back (deg). */
export const pitchAt = (f: number) => {
  const d = f - SYNC.thunk;
  if (d < 0 || d > 9) return 0;
  return 5.5 * Math.exp(-d * 0.42) * Math.cos(d * 1.45);
};

/** The stamp's face (world) and squash at frame f. */
export const stampAt = (f: number): { at: Pt; thump: number } => {
  if (f < SYNC.ratchet) return { at: STAMP_REST, thump: 0 };
  if (f < SYNC.stamp) {
    // the ratchet: three clicks back, a hold, then the slam
    const k = Math.min(2, Math.floor((f - SYNC.ratchet) / 2.5));
    return { at: STAMP_COCK[k], thump: 0 };
  }
  // which stamp cycle we're in
  let i = STAMPS.length - 1;
  while (i > 0 && STAMPS[i] > f) i--;
  const F = STAMPS[i];
  const next = STAMPS[i + 1] ?? F + 6;
  const d = f - F;
  const thump = d < 1 ? 1 : d < 2 ? 0.5 : d < 3 ? 0.15 : 0;
  if (d < 1.5) return { at: STAMP_DOWN, thump };
  // up again, quick and even; at a slow pace it waits at the top
  const upBy = Math.min(3, (next - F) / 2);
  const u = Math.min(1, (d - 1.5) / Math.max(0.5, upBy - 1));
  const at: Pt = [STAMP_DOWN[0], lerp(STAMP_DOWN[1], STAMP_UP[1], u)];
  return { at, thump };
};

/** Where the lens looks (−1..1): it snaps, it never glides. */
export const lookAt = (f: number): [number, number] => {
  if (f < SYNC.thunk) return [1, 0];
  if (f < SYNC.lensYou) return [0.6, -0.4];
  if (f < SYNC.lensPost) return [1, 0.1];
  if (f < SYNC.stamp) return [0.75, -1];
  if (f < SYNC.cover) return [1, 0.35];
  // then the post each copy is aimed at
  const next = COVERS.find((c) => c.eject >= f - 2);
  if (!next) return [0.9, -0.3];
  const dx = next.to[0] - LENS[0];
  const dy = next.to[1] - LENS[1];
  const L = Math.hypot(dx, dy) || 1;
  return [Math.max(-1, Math.min(1, (dx / L) * 1.2)), Math.max(-1, Math.min(1, (dy / L) * 1.2))];
};

/** The scan line across the original (world), 0 when off. */
export const scanAt = (f: number) => {
  if (f < SYNC.scan || f >= SYNC.scanEnd + 1) return null;
  const top = ORIGINAL.y - ORIGINAL.h / 2 + 6;
  const bot = ORIGINAL.y + ORIGINAL.h / 2 - 6;
  const u = Math.min(1, (f - SYNC.scan) / (SYNC.scanEnd - SYNC.scan));
  return { x0: ORIGINAL.x - ORIGINAL.w / 2 + 4, x1: ORIGINAL.x + ORIGINAL.w / 2 - 4, y: lerp(top, bot, u), on: f >= SYNC.scanEnd ? 0.4 : 1 };
};

/** The shake the stamps put through the page (screen px, and degrees). */
export const shakeAt = (f: number) => {
  const hits: Array<[number, number]> = [[SYNC.thunk, 15], ...STAMPS.map((s, i) => [s, i === 0 ? 13 : i < 4 ? 8 - i : 3] as [number, number])];
  let dx = 0;
  let dy = 0;
  let dr = 0;
  for (const [at, amp] of hits) {
    const d = f - at;
    if (d < 0 || d > 9) continue;
    const k = amp * Math.exp(-d * 0.5);
    dx += k * Math.sin(d * 2.7 + at) * 0.6;
    dy += k * Math.cos(d * 3.1 + at * 1.3);
    dr += k * 0.025 * Math.sin(d * 2.2 + at * 0.7);
  }
  return { dx, dy, dr };
};

/* ------------------------------------------------------------ the creator */

/** Put a hand on a WORLD point for a rig standing at `x` (unsquashed). */
const handTo = (p: Pose, side: 'F' | 'B', world: Pt, x: number, bend: 1 | -1 = 1): Pose => {
  const j = jointsOf(p);
  const { dy } = settleOf(p, j);
  return armTo(p, side, [world[0] - x, world[1] - dy], bend);
};

/** Making's last drawing (on twos): the creator exactly as Making leaves it, and Making's clock at our frame 0. */
const MAKING_LAST = MAKING_LEN - 2;
export const PAGE_T0 = MAKING.pageTime(0);
const PROUD: Pose = makingBody(MAKING_LAST);
const START_FACE: Expr = makingFace(MAKING_LAST);
/** its eyes flick back over its shoulder (something is coming) */
const PEEK: Pose = withPose(PROUD, { look: [-1, -0.1], tilt: -2 });
/** the take, facing the machine: thrown back, hands up, the idea clutched high */
const TAKE: Pose = mirror(withPose(POSES.stand, { lean: -16, bow: -0.22, tilt: -12, armF: [128, 34], armB: [112, 50], legF: [22, -46], legB: [-26, -22], squash: -0.16, face: 0.75, look: [0.9, -0.5], grip: 1 }));
/** scrambling backwards: knees up, arms windmilling */
const SCRAMBLE_A: Pose = mirror(withPose(POSES.stand, { lean: -10, bow: -0.1, tilt: -6, armF: [96, 40], armB: [-40, -30], legF: [-30, -60], legB: [28, -10], face: 0.7, look: [1, -0.4], grip: 1 }));
const SCRAMBLE_B: Pose = mirror(withPose(POSES.stand, { lean: -8, tilt: -4, armF: [70, 60], armB: [-70, -20], legF: [24, -8], legB: [-34, -66], face: 0.7, look: [1, -0.3], grip: 1 }));
/** stock-still, staring at the machine, the idea held to its chest in both hands */
const hugBody: Pose = mirror(withPose(POSES.stand, { lean: -5, tilt: -3, face: 0.72, look: [1, -0.1], legF: [10, -4], legB: [-12, 4], grip: 1 }));
const STARE: Pose = handTo(handTo(hugBody, 'F', [BACK_X - 14, -176], BACK_X, 1), 'B', [BACK_X - 2, -170], BACK_X, -1);
/** following the beam up to its post, worried */
const WATCH_UP: Pose = withPose(STARE, { tilt: -16, look: [0.55, -1], lean: 2, face: 0.55 * -1 });
/** eyes on the stamp as it cocks back */
const WATCH_STAMP: Pose = withPose(STARE, { tilt: -10, look: [0.95, -0.7], lean: 6 });
/** the slam: a flinch */
const FLINCH: Pose = withPose(STARE, { squash: 0.15, tilt: 10, lean: 9, look: [0.5, 0.4] });
/** the double take: the copy (down left), the original (up), the copy again */
const AT_COPY: Pose = withPose(STARE, { tilt: 8, lean: -6, look: [1, 0.5], face: -0.85 });
const AT_POST: Pose = withPose(STARE, { tilt: -14, lean: 0, look: [0.6, -1], face: -0.6 });
const AT_COPY2: Pose = withPose(STARE, { tilt: 12, lean: -14, bow: 0.15, look: [1, 0.6], face: -0.9, squash: -0.04 });
/** it watches the copy fly up onto its post: jaw drops */
const GASP: Pose = withPose(STARE, { tilt: -18, lean: 6, bow: -0.15, look: [0.55, -1], face: -0.55, squash: -0.05 });
/** turning to see its posts go grey, a hand on its cap */
const dismayBody = (face: number, look: [number, number]): Pose => {
  const p0 = withPose(POSES.stand, { face: Math.abs(face), look, lean: 0, tilt: -8, grip: 1, legF: [12, -4], legB: [-12, 4] });
  const p1 = face > 0 ? p0 : mirror(p0);
  const j = jointsOf(p1);
  const cap: Pt = [j.head[0] - Math.sign(face) * 8, j.head[1] - 36];
  return armTo(handTo(p1, 'F', [BACK_X + Math.sign(face) * 30, -186], BACK_X, 1), 'B', cap, -1);
};
const DISMAY_R: Pose = dismayBody(0.65, [0.9, -0.5]);
const DISMAY_L: Pose = dismayBody(-0.65, [0.9, -0.4]);
const DISMAY_R2: Pose = dismayBody(0.75, [1, -0.1]);
/**
 * The pile rises: facing the machine, it holds the idea up high on the far side from the tower of copies
 * (so the idea is the last thing to go under), the other arm flailing.
 */
const HOLD_A: Pose = mirror(withPose(POSES.holdUp, { face: 0.3, tilt: -14, lean: -4, look: [0.3, -1], armB: [-128, -30], grip: 1 }));
const HOLD_B: Pose = mirror(withPose(POSES.holdUp, { face: 0.25, tilt: -8, lean: 3, look: [0.6, -0.9], armB: [-70, -60], squash: 0.04, grip: 1 }));
/** the avalanche: it looks back over its shoulder and up at the teetering tower, idea still high */
const FLOOD: Pose = mirror(withPose(POSES.holdUp, { face: -0.15, tilt: 12, lean: -8, bow: -0.2, look: [0.6, -1], armB: [-150, -10], squash: -0.06, grip: 1 }));

export const body = poseTrack([
  [0, PROUD],
  [SYNC.peek, PEEK, 'snap'],
  [SYNC.thunk + 1, PEEK, 'linear'],
  [SYNC.take, TAKE, 'snap'],
  [SYNC.take + 3, SCRAMBLE_A, 'snap'],
  [SYNC.take + 5, SCRAMBLE_B, 'linear'],
  [SYNC.take + 7, SCRAMBLE_A, 'linear'],
  [SYNC.take + 10, STARE, 'over'],
  [SYNC.scan, STARE, 'linear'],
  [SYNC.scan + 4, WATCH_UP, 'inOut'],
  [SYNC.ratchet, WATCH_UP, 'linear'],
  [SYNC.ratchet + 4, WATCH_STAMP, 'inOut'],
  [SYNC.stamp, WATCH_STAMP, 'linear'],
  [SYNC.stamp + 1, FLINCH, 'snap'],
  [SYNC.stamp + 4, AT_COPY, 'over'],
  [SYNC.stamp + 7, AT_COPY, 'linear'],
  [SYNC.stamp + 9, AT_POST, 'snap'],
  [SYNC.cover - 1, AT_POST, 'linear'],
  [SYNC.cover + 1, AT_COPY2, 'snap'],
  [SYNC.cover + 4, GASP, 'snap'],
  [SYNC.cover + 10, GASP, 'linear'],
  // its posts go grey one after another: it turns from one to the next, a hand on its cap
  [SYNC.cover + 14, DISMAY_R, 'inOut'],
  [SYNC.cover + 18, DISMAY_R, 'linear'],
  [SYNC.cover + 21, DISMAY_L, 'snap'],
  [SYNC.cover + 24, DISMAY_L, 'linear'],
  [SYNC.cover + 26, DISMAY_R2, 'snap'],
  [SYNC.holdUp - 2, DISMAY_R2, 'linear'],
  // waist-deep: it holds the idea up out of the paper, the other arm flailing
  [SYNC.holdUp + 1, HOLD_A, 'snap'],
  [SYNC.holdUp + 4, HOLD_B, 'inOut'],
  [SYNC.holdUp + 7, HOLD_A, 'inOut'],
  [SYNC.flood - 1, HOLD_B, 'inOut'],
  // it looks up at the stack teetering over it
  [SYNC.flood + 2, FLOOD, 'snap'],
  [LEN, FLOOD],
]);

/** Its pose with the idle breath on the held stretches. */
export const bodyAt = (t: number): Pose => (t < SYNC.thunk ? addPose(body(t), breathe(t + 40), 1) : body(t));

/** Where it stands: home, a hop back at the take, the scramble to BACK_X. */
export const rootAt = (t: number): Pt => {
  if (t < SYNC.take) return HOME;
  if (t < SYNC.take + 10) {
    const u = ramp(t, SYNC.take, SYNC.take + 10, 'out');
    const hop = Math.sin(Math.min(1, (t - SYNC.take) / 4) * Math.PI) * 26;
    return [lerp(HOME[0], BACK_X, u), -hop];
  }
  return [BACK_X, 0];
};

export const face = exprTrack(
  [
    [0, START_FACE],
    [SYNC.peek, { ...EXPR.grin, open: 0.15, smile: 0.6, browY: 0.3, brow: 0.6 }],
    [SYNC.thunk + 1, { ...EXPR.neutral, size: 1.15, brow: 0.8, browY: 0.5 }],
    [SYNC.take, EXPR.surprised],
    [SYNC.take + 8, { ...EXPR.surprised, bang: 0, size: 1.35, open: 0.5 }],
    [SYNC.scan + 4, { ...EXPR.think, browTilt: 0.7, smile: -0.2, eyes: 0.6 }],
    [SYNC.ratchet + 2, { ...EXPR.neutral, size: 1.25, brow: 1, browY: 0.7, browTilt: 0.4, smile: -0.1 }],
    [SYNC.stamp + 1, { ...EXPR.frustrated, eyes: 0, wave: 0.5 }],
    [SYNC.stamp + 4, { ...EXPR.neutral, size: 1.2, brow: 0.8, browY: 0.3 }],
    [SYNC.stamp + 9, { ...EXPR.think, eyes: 0.7 }],
    [SYNC.cover + 1, { ...EXPR.surprised, bang: 0.7, size: 1.5, open: 0.4 }],
    [SYNC.cover + 4, { ...EXPR.surprised, bang: 0, size: 1.3, open: 0.95, mouthW: 0.8 }],
    [SYNC.cover + 14, { ...EXPR.frustrated, browTilt: 0.9, browY: 0.2, open: 0.35, sweat: 0.5, eyes: 0.9 }],
    [SYNC.holdUp, { ...EXPR.frustrated, browTilt: 0.8, open: 0.6, sweat: 1, wave: 0.4 }],
    [SYNC.flood, EXPR.surprised],
  ],
  [16, 48, 84],
);

/** Its front hand (world): the idea rides it. */
export const handFAt = (t: number) => {
  const r = rootAt(t);
  const p = bodyAt(t);
  const j = jointsOf(p);
  const { map } = settleOf(p, j);
  const q = map(j.handF);
  return [r[0] + q[0], r[1] + q[1]] as Pt;
};



/* ------------------------------------------------------------ the audience */

/**
 * Each little person's script on the page (wall.tsx): cheering until the thunk, frozen and staring at the
 * machine, craning at the copy, looking down as its own post goes grey, a yawn, its back. The yawns and the
 * backs ripple out over the page the way Making's ovation rippled out from the creator.
 */
export const SCRIPTS: Record<string, Script> = (() => {
  const out: Record<string, Script> = {};
  for (const c of CARDS) {
    const covered = COVERED_AT[c.seed] ?? LEN + 60;
    for (const a of c.audience) {
      const toMachine = Math.abs(a.x - MX);
      const toCopy = dist([a.x, a.y], STATION);
      const yawn = covered + 5 + Math.round(hash(seedOf(a.seed), 5) * 3);
      out[a.seed] = {
        freeze: SYNC.thunk + Math.min(6, Math.round(toMachine / 380)),
        freezeFace: a.x > MX ? -0.6 : 0.6,
        crane: SYNC.crane + Math.round(toCopy / 260),
        craneFace: a.x < STATION[0] - 20 ? 0.6 : a.x > STATION[0] + 20 ? -0.6 : 0.1,
        covered,
        yawn,
        away: yawn + 34,
      };
    }
  }
  return out;
})();

/* --------------------------------------------------------------------- type */

export const LINE = supersOf('machine')[0];
export const SUPER = { text: LINE, at: SYNC.line, x: 170, y: 148, size: 94 } as const;
/** It is still up at the cut and leaves over the Idea scene's first frames (Idea renders it with this `out`). */
export const SUPER_OUT_IN_IDEA = 9;
if (LEN + SUPER_OUT_IN_IDEA - superReady(LINE, SUPER.at) < superHold(LINE))
  throw new Error(`Machine: "${LINE}" is legible for ${LEN + SUPER_OUT_IN_IDEA - superReady(LINE, SUPER.at)} frames, needs ${superHold(LINE)}`);

/* ------------------------------------------------------------------ camera */

/** Making's wide page framing: the bookend. The same page, gone grey. */
export const WIDE_CAM = { x: 680, y: -404, zoom: 0.8 } as const;
export const END_CAM = { x: WIDE_CAM.x - 20, y: WIDE_CAM.y + 10, zoom: WIDE_CAM.zoom * 1.1 } as const;

export const SHOTS: CamKey[] = [
  // Making's last framing, easing in toward the creator
  { f: 0, x: MAKING.cam.x, y: MAKING.cam.y, zoom: MAKING.cam.zoom },
  { f: SYNC.peek, x: 440, y: -336, zoom: 1.08, ease: 'inOut' },
  // it bursts in from the left edge (off the desk): the camera swings to meet it, catching the edge
  { f: SYNC.arrive + 4, x: 230, y: -318, zoom: 1.0, ease: 'inOut' },
  { f: SYNC.thunk, x: 190, y: -302, zoom: 1.1, ease: 'out' },
  // THUNK: a snap in on the stop (the stamp hanging over the creator's head), then the take and the stare
  { f: SYNC.thunk + 3, x: 200, y: -292, zoom: 1.3, ease: 'snap' },
  { f: SYNC.take + 8, x: 190, y: -282, zoom: 1.42, ease: 'out' },
  // the scan, the stamp cocking back
  { f: SYNC.ratchet + 4, x: 230, y: -322, zoom: 1.46, ease: 'inOut' },
  // the copy beside its original, the creator's double take: close
  { f: SYNC.stamp + 6, x: 280, y: -300, zoom: 1.62, ease: 'inOut' },
  { f: SYNC.cover, x: 286, y: -312, zoom: 1.66, ease: 'linear' },
  // the grey wave: back, to see the posts go
  { f: SYNC.cover + 18, x: 470, y: -330, zoom: 1.1, ease: 'inOut' },
  // the pile rises over it, the stack teeters, the avalanche: close
  { f: SYNC.pile + 8, x: 478, y: -282, zoom: 1.5, ease: 'inOut' },
  { f: SYNC.wide, x: 482, y: -286, zoom: 1.54, ease: 'linear' },
  // the reveal: Making's wide page, gone grey
  { f: SYNC.wide + 16, x: WIDE_CAM.x, y: WIDE_CAM.y, zoom: WIDE_CAM.zoom, ease: 'inOut' },
  { f: LEN, x: END_CAM.x, y: END_CAM.y, zoom: END_CAM.zoom, ease: 'linear' },
];
