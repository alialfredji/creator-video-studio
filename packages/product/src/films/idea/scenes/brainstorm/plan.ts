import { SCENES, sceneLen, supersOf } from '../../timeline';
import { HANDOFF } from '../Nothing';
import {
  type BallSpec,
  type CamKey,
  type Expr,
  type Pose,
  type Pt,
  EXPR,
  POSES,
  addPose,
  armTo,
  balance,
  breathe,
  creatorJoints,
  exprTrack,
  lerp,
  mirror,
  pileSlots,
  poseTrack,
  ramp,
  spin,
  superHold,
  superReady,
  walk,
  withPose,
} from '../../kit';

/**
 * Brainstorm's plan: every moment, place and move, as data. Brainstorm.tsx only draws it.
 *
 * Geography (world px, the floor is y 0): the creator sits at HOME facing right with its thought cloud
 * up and to the right; it throws its drafts over its shoulder onto the PILE behind it (left), which grows
 * into a mountain. It paces right and back, does a headstand at HEAD_X, topples onto its back (head
 * left), and a new cloud forms over it. The spark pings there; it springs up, catches it overhead and
 * lands at LAND_X: the mountain on its left, the line on the right.
 */
export const LEN = sceneLen('brainstorm');
export const FILM0 = SCENES.brainstorm[0];

/** Scene-relative frames of the key moments (for fitting to music with lib/Warp). */
export const SYNC = {
  /** it drops onto the page, cross-legged */
  sit: 8,
  /** the thought cloud pops up */
  cloud: 15,
  /** the light bulb gets crossed out */
  cross: 30,
  /** it grabs the thought and crumples it */
  crumple: 41,
  /** the first draft leaves its hands, and lands on the floor behind it */
  toss1: 48,
  land1: 57,
  /** the second draft */
  toss2: 58,
  land2: 65,
  /** the frenzy: drafts fly in a stream, the pile becomes a mountain */
  flurry: 59,
  flurryEnd: 71,
  /** stops, spent, and looks back at the mountain */
  spent: 72,
  lookBack: 76,
  /** stands up and paces */
  stand: 81,
  turn: 91,
  /** dives into a headstand, holds, topples onto its back */
  headstand: 106,
  topple: 111,
  lie: 116,
  /** a new thought forms over it */
  cloud3: 121,
  /** ping: the blue spark */
  spark: 126,
  /** "!" */
  bang: 128,
  /** the cloud pops and leaves the spark hanging in the air */
  burst: 130,
  /** springs up, airborne */
  leap: 137,
  /** the catch (and the full stop of "Something out of nothing.") */
  catch: 144,
  /** lands, squashed */
  land: 151,
  /** holds it up, triumphant */
  hold: 159,
} as const;

/* ------------------------------------------------------------------ places */

export const HOME: Pt = [HANDOFF.at[0], HANDOFF.at[1]];
export const CLOUD1 = { x: HOME[0] + 182, y: -382, w: 330, h: 214 } as const;
export const PILE = { x: -120, y: 0, r: 30, spread: 160, seed: 'drafts' } as const;
export const BALLS = 30;
export const SLOTS: BallSpec[] = pileSlots(BALLS, PILE);
const PACE_TO = HOME[0] + 100;
/** where its head is in the headstand (and stays as it topples) */
export const HEAD_X = 128;
/** the hip when it lies on its back, head left */
export const LIE_X = HEAD_X + 143;
/** where the spark appears (in the new cloud, then hanging in the air): up and ahead of where it lies */
export const SPARK: Pt = [LIE_X + 60, -436];
export const CLOUD3 = { x: SPARK[0] + 18, y: SPARK[1] + 8, w: 300, h: 188 } as const;

/* ------------------------------------------------------------------- poses */

const S: Pose = POSES.sit;
const ST: Pose = POSES.sitThink;
const S_REACH: Pose = withPose(S, { armF: [126, 16], armB: [138, 6], lean: -6, bow: -0.05, tilt: -18, look: [0.55, -1] });
const crumpleBody: Pose = withPose(S, { lean: 2, tilt: -6, look: [0.6, -0.5], grip: 1 });
/** the point (rig px, before plant) its hands squeeze the thought into */
const CRUMPLE_AT: Pt = [72, -156];
const S_CRUMPLE: Pose = armTo(armTo(crumpleBody, 'F', [CRUMPLE_AT[0] + 7, CRUMPLE_AT[1]], 1), 'B', [CRUMPLE_AT[0] - 7, CRUMPLE_AT[1] + 2], -1);
const S_SQUEEZE: Pose = armTo(armTo(crumpleBody, 'F', [CRUMPLE_AT[0] + 3, CRUMPLE_AT[1] + 4], 1), 'B', [CRUMPLE_AT[0] - 3, CRUMPLE_AT[1] + 5], -1);
const S_WINDUP: Pose = withPose(S, { lean: 18, bow: 0.32, armF: [76, 40], armB: [64, 34], tilt: 8, grip: 1, look: [0.3, 0.3] });
const S_THROW: Pose = withPose(S, { lean: -15, bow: -0.22, armF: [-126, -12], armB: [-138, -6], tilt: -12, look: [-0.2, -0.6], grip: 0 });
const S_THROW2: Pose = withPose(S_THROW, { armF: [-112, -30], armB: [-150, 10], lean: -11 });
const S_WIND2: Pose = withPose(S_WINDUP, { armF: [96, 44], armB: [48, 30], lean: 12 });
const S_TIRED: Pose = withPose(S, { lean: 15, bow: 0.46, tilt: 15, armF: [10, 22], armB: [-6, 26], look: [0.2, 0.6] });
const S_LOOKBACK: Pose = withPose(S_TIRED, { face: -0.5, tilt: -10, lean: -2, bow: 0.22, look: [0.6, -0.8] });
const RISE: Pose = withPose(S, { lean: 30, bow: 0.3, squash: 0.12, armF: [40, 20], armB: [30, 24], tilt: 6 });
const UP: Pose = withPose(POSES.stand, { squash: -0.1, tilt: -6, armF: [30, 20], armB: [-26, -16] });
/** pacing with a hand on the chin */
const thinkWalk = (phase: number, left = false): Pose => {
  const p = walk(phase, { from: POSES.think, arms: 0.25 });
  return left ? mirror(p) : p;
};
const DIVE: Pose = mirror(withPose(POSES.stand, { rot: 68, lean: 24, bow: 0.3, tilt: 26, armF: [104, 24], armB: [86, 30], legF: [-6, -18], legB: [26, -70], look: [0.3, 0.6] }));
const HS: Pose = mirror(POSES.headstand);
const HS_WOB: Pose = addPose(HS, { legF: [10, -12], legB: [-8, 14], squash: 0.02 });
const LIE: Pose = spin(POSES.lie, -360);
const LIE_HIT: Pose = withPose(LIE, { squash: 0.14, legF: [36, -76] });
const LIE_PERK: Pose = withPose(LIE, { tilt: 8, bow: -0.15, legF: [40, -84], look: [0.9, 0.3] });
const CURL: Pose = withPose(LIE, { rot: -112, legF: [78, -128], legB: [66, -116], armF: [-150, -16], armB: [-162, -8], squash: 0.1, tilt: -6 });
const CROUCH: Pose = withPose(POSES.crouch, { squash: 0.16, armF: [-44, 10], armB: [-58, 8], tilt: -10, look: [0.3, -1] });
const LEAP: Pose = withPose(POSES.leap, { armF: [146, 2], armB: [160, -4], lean: 2, tilt: -16, look: [0.2, -1] });
const catchBody: Pose = { ...POSES.catch, lean: 1, tilt: -18, legF: [8, -30], legB: [-22, -20], squash: -0.06, look: [0.2, -1] };
/**
 * Both hands together up and ahead of its face, arms at full stretch. (Straight overhead would hide the
 * catch: a stick figure's arms barely reach the top of its big head.)
 */
const CATCH_AT: Pt = [86, -262];
const CATCH: Pose = armTo(armTo(catchBody, 'F', [CATCH_AT[0] + 6, CATCH_AT[1]], -1), 'B', [CATCH_AT[0] - 6, CATCH_AT[1] + 2], 1);
const FALL: Pose = withPose(CATCH, { legF: [30, -60], legB: [4, -40], squash: -0.04 });
const LAND: Pose = withPose(CATCH, { hy: -84, lean: 10, legF: [56, -96], legB: [30, -76], squash: 0.28, tilt: -4 });
const HOLD: Pose = withPose(POSES.holdUp, { face: 0.35 });

/* ------------------------------------------------------- the creator's track */

const turnAt = SYNC.turn;
/** a quick, fretful pace: 10 frames a cycle (two steps), so its feet keep up with the floor */
const paceOut = (t: number) => thinkWalk((t - SYNC.stand - 3) / 10);
const paceBack = (t: number) => thinkWalk((t - turnAt) / 10, true);

export const body = poseTrack([
  [0, HANDOFF.pose],
  [3, withPose(POSES.stand, { squash: -0.07, armF: [34, 20], armB: [-32, -18], tilt: -5, face: 0.5 }), 'out'],
  [SYNC.sit, withPose(S, { squash: 0.24, lean: 5 }), 'in'],
  [11, S, 'over'],
  [15, ST, 'snap'],
  [28, addPose(ST, { tilt: 4, lean: 2, look: [0.1, 0.1] }), 'soft'],
  // the bulb is crossed out: a little "hmph"
  [SYNC.cross + 1, withPose(ST, { squash: 0.1, tilt: 11, lean: 22 }), 'snap'],
  [36, withPose(ST, { squash: 0.02, tilt: 6 }), 'soft'],
  // grab it, crumple it, wind up, throw it over the shoulder
  [40, S_REACH, 'snap'],
  [43, S_CRUMPLE, 'snap'],
  [45, S_SQUEEZE, 'snap'],
  [47, S_WINDUP, 'inOut'],
  [SYNC.toss1, S_THROW, 'snap'],
  [51, withPose(ST, { lean: 8 }), 'out'],
  [53, S_REACH, 'snap'],
  [55, S_CRUMPLE, 'snap'],
  [57, S_WINDUP, 'snap'],
  [SYNC.toss2, S_THROW, 'snap'],
  // the frenzy: a blur of arms
  [60, S_WIND2, 'linear'],
  [62, S_THROW2, 'linear'],
  [64, S_WINDUP, 'linear'],
  [66, S_THROW, 'linear'],
  [68, S_WIND2, 'linear'],
  [SYNC.flurryEnd - 1, S_THROW2, 'linear'],
  // spent: slumps, then turns to see what it made
  [SYNC.spent + 2, S_TIRED, 'out'],
  // the take: it turns, sees the mountain, and holds it
  [SYNC.lookBack, S_LOOKBACK, 'snap'],
  [SYNC.stand - 1, withPose(S_LOOKBACK, { tilt: -12, bow: 0.18 }), 'soft'],
  [SYNC.stand + 1, RISE, 'in'],
  [SYNC.stand + 3, UP, 'snap'],
  // paces: out to the right, a turn, back to the left
  [SYNC.stand + 5, paceOut, 'out'],
  [turnAt - 1, paceOut, 'linear'],
  [turnAt + 1, paceBack, 'inOut'],
  [100, paceBack, 'linear'],
  // dives into a headstand, wobbles, topples onto its back
  [103, DIVE, 'in'],
  [SYNC.headstand, HS, 'over'],
  [SYNC.topple - 1, HS_WOB, 'soft'],
  [SYNC.lie, LIE, 'in'],
  [SYNC.lie + 1, LIE_HIT, 'snap'],
  [SYNC.lie + 4, LIE, 'over'],
  [SYNC.spark, addPose(LIE, { tilt: 2 }), 'soft'],
  // ping! it perks up, coils, springs
  [SYNC.bang, LIE_PERK, 'snap'],
  [133, CURL, 'out'],
  [135, CROUCH, 'snap'],
  [SYNC.leap, LEAP, 'snap'],
  [SYNC.catch, CATCH, 'out'],
  [148, FALL, 'in'],
  [SYNC.land, LAND, 'in'],
  [155, withPose(UP, { armF: [130, 6], armB: [-20, -20], grip: 1 }), 'snap'],
  [SYNC.hold, HOLD, 'over'],
  [LEN, HOLD],
]);

/** Two small hops of joy during the hold: [take-off, landing] frames. */
export const HOPS: Array<[number, number]> = [
  [172, 178],
  [181, 187],
];
/** 0 → 1 → 0 through a hop (the height), and the squash around it (anticipation and landing). */
const hopAt = (t: number) => {
  for (const [a, b] of HOPS) {
    if (t >= a - 2 && t < a) return { h: 0, sq: 0.12 };
    if (t >= a && t < b) {
      const u = (t - a) / (b - a);
      return { h: Math.sin(u * Math.PI), sq: -0.1 * Math.sin(u * Math.PI) };
    }
    if (t >= b && t < b + 2) return { h: 0, sq: 0.14 };
  }
  return { h: 0, sq: 0 };
};

/** The creator's pose: the track, then the hold's breath, gaze and hops of joy. */
export const bodyAt = (t: number): Pose => {
  const p = body(t);
  if (t < SYNC.hold) return p;
  const hop = hopAt(t);
  // it gazes up at the spark, then at us
  const gaze = ramp(t, 166, 171, 'inOut');
  return addPose(addPose(p, breathe(t), 1.4), { squash: hop.sq, tilt: -6 * (1 - gaze) + 4 * hop.h, look: [0.3 * gaze - 0.1, 0.9 * gaze - 0.7] });
};

/* --------------------------------------------------------------- root motion */

/** Hands together (world) for a pose placed at (x, y). */
const handsMid = (p: Pose, x: number, y: number): Pt => {
  const j = creatorJoints(p, { x, y });
  return [(j.handF[0] + j.handB[0]) / 2, (j.handF[1] + j.handB[1]) / 2];
};
/** Where the rig must be at the catch so its hands close on the spark. */
const off = handsMid(CATCH, 0, 0);
export const CATCH_ORIGIN: Pt = [SPARK[0] - off[0], SPARK[1] - off[1]];
export const LAND_X = CATCH_ORIGIN[0] + 12;

/** The rig's point on the page (it walks, pivots through the topple, flies) at drawing time t. */
export const rootAt = (t: number): Pt => {
  if (t < SYNC.stand + 4) return HOME;
  if (t < turnAt) {
    const u = ramp(t, SYNC.stand + 4, turnAt, 'linear');
    return [lerp(HOME[0], PACE_TO, u), 0];
  }
  if (t < 101) {
    const u = ramp(t, turnAt + 1, 101, 'out');
    return [lerp(PACE_TO, HEAD_X, u), 0];
  }
  if (t < SYNC.topple) return [HEAD_X, 0];
  if (t < SYNC.lie) {
    // it pivots on its head: the hip swings over to the right as it falls
    const u = ramp(t, SYNC.topple, SYNC.lie, 'in');
    return [lerp(HEAD_X, LIE_X, u), 0];
  }
  if (t < 135) return [LIE_X, 0];
  if (t < SYNC.leap) return [lerp(LIE_X, LIE_X - 6, ramp(t, 135, SYNC.leap)), 0];
  if (t < SYNC.catch) {
    const u = (t - SYNC.leap) / (SYNC.catch - SYNC.leap);
    return [lerp(LIE_X - 6, CATCH_ORIGIN[0], u), lerp(0, CATCH_ORIGIN[1], 1 - Math.pow(1 - u, 2.2))];
  }
  if (t < SYNC.land) {
    const u = (t - SYNC.catch) / (SYNC.land - SYNC.catch);
    return [lerp(CATCH_ORIGIN[0], LAND_X, u), lerp(CATCH_ORIGIN[1], 0, Math.pow(u, 2))];
  }
  const hop = hopAt(t);
  return [LAND_X, -26 * hop.h];
};

/* ------------------------------------------------------------------- faces */

const tiredBack: Expr = { ...EXPR.tired, eyes: 1, size: 1.2, open: 0.5, smile: -0.3, sweat: 1 };

export const face = exprTrack(
  [
    [0, { ...EXPR.determined, smile: 0.35, browTilt: -0.4 }],
    [8, EXPR.neutral],
    [14, EXPR.think],
    [SYNC.cross, EXPR.think],
    [SYNC.cross + 1, EXPR.frustrated],
    [39, EXPR.frustrated],
    [41, { ...EXPR.determined, wave: 0.6 }],
    [SYNC.toss1, EXPR.frustrated],
    [51, EXPR.think],
    [55, EXPR.determined],
    [SYNC.flurry, { ...EXPR.frustrated, open: 0.3 }],
    [SYNC.spent + 1, EXPR.tired],
    [SYNC.lookBack, tiredBack],
    [SYNC.stand - 1, { ...EXPR.neutral, smile: -0.1 }],
    [SYNC.stand + 4, EXPR.think],
    [SYNC.topple, { ...EXPR.surprised, bang: 0, open: 0.4 }],
    [SYNC.lie + 2, EXPR.blank],
    [SYNC.spark, EXPR.blank],
    [SYNC.bang, EXPR.surprised],
    [133, { ...EXPR.surprised, bang: 0.6 }],
    [SYNC.leap, { ...EXPR.determined, smile: 0.4 }],
    [SYNC.catch, EXPR.joy],
    [SYNC.hold + 4, { ...EXPR.grin, open: 0.5, size: 1.15 }],
    [170, { ...EXPR.grin, open: 0.35 }],
    [172, EXPR.joy],
    [LEN, EXPR.joy],
  ],
  [22, 52, 86, 120, 168, 186],
);

/* ------------------------------------------------------------------- drafts */

export type Throw = { slot: number; release: number; land: number };

/** The two drafts it throws properly, then the frenzy: one every ~0.45 frames, landing in slot order. */
export const THROWS: Throw[] = [
  { slot: 0, release: SYNC.toss1, land: SYNC.land1 },
  { slot: 1, release: SYNC.toss2, land: SYNC.land2 },
  ...Array.from({ length: BALLS - 2 }, (_, i) => {
    const release = SYNC.flurry + (i * (SYNC.flurryEnd - SYNC.flurry)) / (BALLS - 3);
    return { slot: i + 2, release, land: release + 8 + (i % 3) };
  }),
];

/** Where the drafts leave its hands (world): its hands at the release drawing. */
export const handsAt = (t: number): Pt => {
  const r = rootAt(t);
  return handsMid(bodyAt(t), r[0], r[1]);
};

/* --------------------------------------------------------------------- type */

export const LINE = balance(supersOf('brainstorm')[0]);
export const SUPER = { text: LINE, at: SYNC.spark, x: 1010, y: 360, size: 112, stopAt: SYNC.catch } as const;
if (LEN - superReady(LINE, SUPER.at) < superHold(LINE)) throw new Error(`Brainstorm: "${LINE}" is legible for ${LEN - superReady(LINE, SUPER.at)} frames, needs ${superHold(LINE)}`);

/* ------------------------------------------------------------------ camera */

export const SHOTS: CamKey[] = [
  { f: 0, x: HANDOFF.cam.x, y: HANDOFF.cam.y, zoom: HANDOFF.cam.zoom },
  // the Thinker and its cloud, close
  { f: 11, x: HOME[0] + 116, y: -252, zoom: 1.6, ease: 'inOut' },
  { f: 36, x: HOME[0] + 126, y: -262, zoom: 1.66, ease: 'linear' },
  // wide enough for the throws: the cloud comes down, the drafts arc over its shoulder onto the pile
  { f: 46, x: -30, y: -246, zoom: 1.44, ease: 'inOut' },
  { f: 70, x: -36, y: -236, zoom: 1.5, ease: 'linear' },
  // spent, the mountain beside it
  { f: SYNC.lookBack + 2, x: 30, y: -196, zoom: 1.64, ease: 'inOut' },
  // pacing
  { f: SYNC.stand + 4, x: 150, y: -206, zoom: 1.56, ease: 'inOut' },
  { f: turnAt, x: 212, y: -208, zoom: 1.58, ease: 'linear' },
  { f: SYNC.headstand, x: 168, y: -214, zoom: 1.62, ease: 'inOut' },
  // from the topple on, the action sits left of centre: the right is kept clear for the line
  { f: SYNC.lie + 4, x: 520, y: -270, zoom: 1.4, ease: 'inOut' },
  { f: SYNC.leap - 3, x: 530, y: -284, zoom: 1.36, ease: 'linear' },
  { f: SYNC.catch, x: 548, y: -306, zoom: 1.3, ease: 'inOut' },
  // the hero: mountain left, the creator and the spark, the line right
  { f: SYNC.hold, x: LAND_X + 246, y: -300, zoom: 1.5, ease: 'inOut' },
  { f: LEN, x: LAND_X + 236, y: -304, zoom: 1.58, ease: 'linear' },
];

/** Cloud-1's scribbles, cloud-local px, with the frames each draws over. */
export const CLOUD1_MARKS = {
  question: { at: [16, 20], c: [-104, -22] as Pt, size: 74 },
  tangle: { at: [18, 25], c: [-18, 8] as Pt, rx: 50, ry: 42 },
  arrow: { at: [22, 26], from: [24, 56] as Pt, to: [84, 22] as Pt },
  bulb: { at: [24, 29], c: [94, -20] as Pt, size: 88 },
  cross: { at: [SYNC.cross, SYNC.cross + 2], c: [94, -20] as Pt, size: 96 },
} as const;
