import { SCENES, sceneLen, supersOf } from '../../timeline';
import { CAM_SEED as FILM_CAM_SEED } from '../Nothing';
import { type AudienceSpec, type CardSpec, pageLayout } from '../making/page';
import {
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
  poseTrack,
  ramp,
  superHold,
  superReady,
  walk,
  withPose,
} from '../../kit';

/**
 * The Memory's plan: every moment, place and move, as data. Memory.tsx only draws it.
 *
 * Geography (world px, the floor is y 0). The notebook's spine runs down the left (SPINE_X). The creator
 * starts just right of it, where it climbed out of the pile of empty copies; the stalled machine stands
 * beyond the pile, facing left (mirrored), its arm limp on the copies. The creator flings the earlier
 * pages back over the spine; they land over the copies, and the last one is a page of its posts with
 * their little audiences. The posts lift off and swirl into the dot in its hands; grid dots all over
 * the page light up and follow (every idea on every page). The machine trundles over to the light,
 * takes the memory as its eye, learns the hand, offers a spark, draws a phone and films.
 *
 * The opening recreates scene 5's end with the kit (Idea exported no HANDOFF when this was built): to
 * match it later, the state lives in C0 + START (the creator, its dot in hand B), M0 + machineAt's first
 * keys (the machine, stalled), the copies in memory/Pages COPIES, and SHOTS[0].
 */
export const LEN = sceneLen('memory');
export const FILM0 = SCENES.memory[0];
/** The handheld float's seed, shared with the other scenes so it carries across the cuts. */
export const CAM_SEED = FILM_CAM_SEED;

/** Scene-relative frames of the key moments (for fitting the film to the music with lib/Warp). */
export const SYNC = {
  /** the creator looks from its dot to the notebook's earlier pages: "!" */
  idea: 6,
  /** it turns and reaches for the spine */
  reach: 10,
  /** it grabs the page edge and flings it: the pages turn back */
  flip: 14,
  /** the last page lands: its posts and their audiences */
  landed: 34,
  /** the posts lift off the page */
  lift: 42,
  /** every grid dot on the page lights up and joins the swirl */
  wave: 54,
  /** the machine trundles over, drawn to the light */
  roll: 74,
  /** the last idea merges: one glowing memory */
  memory: 80,
  /** the creator steps up and offers it */
  offer: 92,
  /** the memory floats into the machine's lens */
  give: 98,
  /** it lands as its eye */
  eye: 104,
  /** the ruler lines start to wobble */
  wobble: 104,
  /** the rush: grey turns to ink */
  ink: 110,
  /** the creator's hand, a blue eye */
  inked: 120,
  /** it looks at the creator, and smiles */
  look: 125,
  smile: 128,
  /** its first suggestion: a spark held out on its stamp ("try this?") */
  spark: 136,
  /** the creator considers it… and grins */
  grin: 150,
  take: 158,
  /** the machine draws a phone and raises it */
  phone: 164,
  /** filming: the creator performs */
  filming: 178,
  /** they share a look: friends */
  friends: 230,
  // the moments by their story names (aliases of the above)
  pageFlip: 14,
  swirl: 42,
  handOver: 98,
  transformation: 110,
  firstSpark: 136,
} as const;

/* ------------------------------------------------------------------ places */

/** The notebook's spine (the earlier pages turn back over it). */
export const SPINE_X = -230;
/** The page that turns back (and every earlier page): from the spine right, the whole visible height. */
export const PAGE = { x0: SPINE_X, y0: -1300, x1: SPINE_X + 1560, y1: 520 } as const;
/** Where the creator starts: just climbed out of the pile, next to the spine. */
export const C0: Pt = [-110, 0];
/** One step toward the machine, to hand it the memory. */
export const C1: Pt = [-4, 0];
/** Its mark for the performance: a hop back from the machine. */
export const C2: Pt = [-150, 0];
/**
 * The machine (it faces left): stalled beyond the pile (M0), trundles over to the creator (M1), and the
 * rush of the transformation pushes it back a little (M2), where it offers the spark and films.
 */
export const M0 = 806;
export const M1 = 318;
export const M2 = 366;

/* ---------------------------------------------------------------- the pages */

/**
 * The earlier pages are scene 3's kind of page (making/page: pinned posts, tiny audiences peeking over
 * their tops). The one that stays keeps clear of the creator, the machine and the first line's corner:
 * its top row only right of the line, its bottom row between the two of them.
 */
export const POSTS: CardSpec[] = pageLayout('memC', { at: -60, keepClear: [[-210, -26], [630, 990]], xA: [700, 912, 1124], xB: [64, 268, 476, 1130] });
/** Two earlier pages that riffle past on the way: a career of posts (their top rows, too, leave the line's corner clear). */
const COLS = [-120, 90, 300, 510, 720, 930, 1140];
const TOP = [720, 930, 1140];
export const RIFFLE: CardSpec[][] = [pageLayout('memA', { at: -80, xA: TOP, xB: COLS }), pageLayout('memB', { at: -80, xA: [690, 900, 1110], xB: COLS })];

/**
 * The riffle: three pages turn back over the spine (PageTurn p 1 → 0), each a few frames behind the
 * last. [first frame on screen, frame it stands on the spine (p 0.5), frame it lands].
 */
export const TURNS: Array<[number, number, number]> = [
  [SYNC.flip, 16.5, 24],
  [17, 19.5, 28],
  [20, 23, SYNC.landed],
];
/**
 * PageTurn's p for one page at frame f (ones: the sheet is a big, smooth move). Off the spine its free
 * edge is driven directly: it leaves fast and glides in to land, so the sweep across the frame reads.
 */
export const turnP = (k: number, f: number) => {
  const [a, mid, land] = TURNS[k];
  if (f <= a) return 0.64;
  if (f < mid) return lerp(0.64, 0.5, (f - a) / (mid - a));
  if (f < land) {
    const u = (f - mid) / (land - mid);
    const edge = 1 - Math.pow(1 - u, 2.1);
    return Math.acos(Math.min(1, edge)) / Math.PI;
  }
  // a breath of air under it as it settles
  const d = f - land;
  return d < 6 ? 0.03 * Math.sin((d / 6) * Math.PI) : 0;
};

/* ------------------------------------------------------------------- swirl */

/** The order the posts leave the page in: the nearest to the creator first. */
export const LIFT_ORDER: number[] = POSTS.map((c, i) => ({ i, d: Math.hypot(c.x - C0[0], (c.y + 300) * 0.8) }))
  .sort((a, b) => a.d - b.d)
  .map((o) => o.i);
/** The posts lift off one after another and swirl into the creator's dot: [lift, pop into a dot, merge], by POSTS index. */
export const POST_FLIGHT: Array<[number, number, number]> = POSTS.map((_, i) => {
  const k = LIFT_ORDER.indexOf(i);
  const lift = SYNC.lift + k * 2.4;
  return [lift, lift + 12 + k * 0.6, Math.min(SYNC.memory - 2, lift + 20 + k * 1.2)];
});

/** Grid dots that light up all over the page and fly in (every idea, on every page): [grid i, j, born]. */
export const WAVE: Array<{ i: number; j: number; born: number; merge: number }> = (() => {
  const cells: Array<[number, number]> = [
    [5, -4], [8, -2], [11, -5], [3, -7], [14, -3], [9, -8], [16, -6], [22, -4],
    [12, -9], [1, -4], [18, -2], [15, -10], [4, -1], [10, -1], [17, -9], [7, -6],
    [13, -1], [21, -8], [19, -5], [11, -11],
  ];
  return cells.map(([i, j], k) => {
    const born = SYNC.wave + (k % 10) * 0.9 + Math.floor(k / 10) * 1.5;
    return { i, j, born, merge: Math.min(SYNC.memory - 1, born + 13 + (k % 4)) };
  });
})();

/** Every audience member on the page, with its post. */
export const FANS: Array<AudienceSpec & { card: number }> = POSTS.flatMap((c, i) => c.audience.map((a) => ({ ...a, card: i })));
/** Each, as its post leaves, pops into a heart that follows it in: [pop, merge]. */
export const FAN_FLIGHT: Array<[number, number]> = FANS.map((f, i) => {
  const [lift, , M] = POST_FLIGHT[f.card];
  const pop = lift + 1 + (i % 2) * 2;
  return [pop, Math.min(SYNC.memory, Math.max(pop + 10, M + 2))];
});

/** The dot the creator holds grows as the ideas merge into it. */
export const MEMORY_R0 = 16;
export const memoryR = (f: number) => {
  let r = MEMORY_R0;
  for (const [, , m] of POST_FLIGHT) r += f >= m ? 2 : 0;
  for (const w of WAVE) r += f >= w.merge ? 0.5 : 0;
  return r;
};
/** Every merge frame (for the jiggle and the pops). */
export const MERGES: number[] = [...POST_FLIGHT.map((p) => p[2]), ...WAVE.map((w) => w.merge)].sort((a, b) => a - b);

/* ---------------------------------------------------------------- creator */

const S: Pose = POSES.stand;
/** the dot (in hand B) held in front of its chest */
const DOT_AT: Pt = [40, -166];
const holdDot = (p: Pose, at: Pt = DOT_AT): Pose => armTo(p, 'B', at, 1);
/** both hands around one point (rig px), elbows out */
const bothAt = (p: Pose, at: Pt, spread = 8): Pose => armTo(armTo(p, 'F', [at[0] + spread / 2, at[1]], 1), 'B', [at[0] - spread / 2, at[1] + 2], -1);

const START: Pose = holdDot(withPose(S, { lean: 7, bow: 0.22, tilt: 14, look: [0.3, 0.8], face: 0.5, armF: [8, 6] }));
const LOOKUP: Pose = holdDot(withPose(S, { lean: 2, bow: 0.1, tilt: -2, look: [0.5, -0.3], face: 0.5, armF: [10, 8] }));
/** "!": it looks back over its shoulder at the spine */
const IDEA: Pose = holdDot(withPose(S, { lean: -3, bow: -0.05, tilt: -10, look: [0.8, -0.1], face: -0.35, squash: -0.05, armF: [16, 12] }), [34, -176]);
/** turned to the spine, crouched, its free hand down at the page edge */
const REACH: Pose = mirror(
  armTo(holdDot(withPose(POSES.crouch, { lean: 24, bow: 0.28, tilt: 8, face: 0.6, look: [0.7, 0.4], armB: [30, 30] }), [34, -126]), 'F', [108, -112], -1),
);
const GRAB: Pose = withPose(REACH, { grip: 1, squash: 0.06 });
/** the fling: its arm sweeps up over its head as it turns back to the right */
const FLING_TOP: Pose = holdDot(withPose(S, { face: 0.05, lean: -6, bow: -0.15, tilt: -8, armF: [-178, -4], squash: -0.1, look: [0, -1], grip: 1 }), [28, -170]);
const FOLLOW: Pose = holdDot(withPose(S, { face: 0.45, lean: -9, bow: -0.18, tilt: -12, armF: [-232, 14], legF: [20, -10], legB: [-16, 4], look: [0.5, -0.6], grip: 0, squash: -0.04 }), [36, -168]);
const WATCH: Pose = holdDot(withPose(S, { face: 0.48, lean: -2, tilt: -6, armF: [16, 10], look: [0.6, -0.35] }));

/** the swirl: it cups the dot (anticipation), then lifts it up and ahead in both hands */
const CUP: Pose = bothAt(withPose(S, { face: 0.5, lean: 6, bow: 0.2, tilt: 8, squash: 0.06, look: [0.4, 0.7] }), [34, -138]);
/** then holds it up high in one hand, like a torch, the other arm open: everything swirls into it */
const RAISE_AT: Pt = [72, -298];
const RAISE: Pose = armTo(withPose(S, { face: 0.42, lean: -7, bow: -0.2, tilt: -14, squash: -0.07, look: [0.45, -0.9], armB: [-52, -30], legF: [16, -4], legB: [-15, 4], grip: 1 }), 'F', RAISE_AT, -1);
const WONDER: Pose = armTo(withPose(S, { face: 0.4, lean: -10, bow: -0.26, tilt: -17, squash: -0.05, look: [0.4, -1], armB: [-70, -34], legF: [18, -4], legB: [-16, 4], grip: 1 }), 'F', [66, -306], -1);
/** the memory, brought down to its chest and looked at */
const CHEST_AT: Pt = [58, -158];
const CHERISH: Pose = bothAt(withPose(S, { face: 0.5, lean: 4, bow: 0.12, tilt: 8, look: [0.3, 0.75] }), CHEST_AT);
const TO_MACHINE: Pose = bothAt(withPose(S, { face: 0.55, lean: 1, tilt: -2, look: [0.8, -0.1] }), CHEST_AT);
/** a step toward the machine, the memory held out (one step: half a walk cycle over frames 89–96) */
const stepTo = (t: number) => bothAt(walk(0.5 * ramp(t, 89, 96, 'linear'), { from: withPose(S, { face: 0.55, look: [0.8, -0.1] }), arms: 0 }), CHEST_AT);
const OFFER_AT: Pt = [104, -206];
const OFFER: Pose = bothAt(withPose(S, { face: 0.56, lean: 9, bow: 0.06, tilt: 4, look: [0.9, -0.2], legF: [20, -6], legB: [-14, 6] }), OFFER_AT, 16);
const LET_GO: Pose = withPose(OFFER, { grip: 0 });
/** hands clasped under its chin: will it work? */
const HOPE: Pose = bothAt(withPose(S, { face: 0.52, lean: 3, bow: 0.1, tilt: 2, look: [0.85, -0.25] }), [30, -214], 4);
const DELIGHT: Pose = withPose(POSES.celebrate, { face: 0.45, squash: -0.08, look: [0.7, -0.2] });
/** considering the spark: the Thinker, leaning in */
const CONSIDER: Pose = withPose(POSES.think, { face: 0.6, lean: 8, tilt: 6, look: [0.9, 0.1] });
const CONSIDER2: Pose = withPose(CONSIDER, { tilt: -4, look: [0.9, -0.5], lean: 4 });
const GRIN: Pose = withPose(POSES.akimbo, { face: 0.5, tilt: -6, look: [0.8, -0.1], squash: -0.04 });
const NOD: Pose = withPose(GRIN, { tilt: 12, lean: 4, look: [0.8, 0.3] });
const TAKE_AT: Pt = [104, -239];
const TAKE: Pose = armTo(withPose(S, { face: 0.55, lean: 8, tilt: -2, look: [0.9, -0.2], grip: 1 }), 'F', TAKE_AT, -1);
const HOLD: Pose = withPose(POSES.holdUp, { face: 0.4, tilt: -8, look: [0.4, -0.7] });
/** the performance (it faces the phone): ta-da, present, point, arms wide */
const TADA: Pose = withPose(POSES.celebrate, { face: 0.4, lean: -4, squash: -0.06, look: [0.8, -0.1] });
const PRESENT: Pose = armTo(withPose(S, { face: 0.4, lean: -2, tilt: -4, look: [0.9, -0.1], armB: [-62, -40] }), 'F', [92, -236], -1);
const POINT: Pose = withPose(S, { face: 0.5, lean: 6, tilt: 4, armF: [96, 4], armB: [-30, -26], look: [0.9, 0], legF: [24, -8], legB: [-16, 6] });
const WIDE: Pose = withPose(POSES.celebrate, { face: 0.35, armF: [104, 10], armB: [-104, -10], lean: -2, tilt: -6, look: [0.8, -0.2] });
/** the shared look: it turns its grin up to the machine, and waves */
const LOOK_AT_IT: Pose = withPose(POSES.stand, { face: 0.55, lean: 3, tilt: -6, armF: [138, 12], armB: [-24, -20], look: [1, 0.15], squash: -0.03 });
const WAVE_A: Pose = withPose(LOOK_AT_IT, { armF: [146, 18] });
const WAVE_B: Pose = withPose(LOOK_AT_IT, { armF: [128, -24] });
const FRIENDS: Pose = withPose(POSES.akimbo, { face: 0.5, tilt: -8, look: [0.9, -0.2] });

/** 0 → 1 → 0 over a hop (height) and the squash around it. */
const hopAt = (t: number, hops: Array<[number, number]>) => {
  for (const [a, b] of hops) {
    if (t >= a - 2 && t < a) return { h: 0, sq: 0.12 };
    if (t >= a && t < b) {
      const u = (t - a) / (b - a);
      return { h: Math.sin(u * Math.PI), sq: -0.08 * Math.sin(u * Math.PI) };
    }
    if (t >= b && t < b + 2) return { h: 0, sq: 0.14 };
  }
  return { h: 0, sq: 0 };
};
/** two hops back to its mark, and a little hop of joy when the machine smiles */
const HOPS_BACK: Array<[number, number]> = [
  [168, 173],
  [174, 179],
];
const HOPS_JOY: Array<[number, number]> = [[128, 134]];

export const body = poseTrack([
  [0, START],
  [3, START, 'soft'],
  [5, LOOKUP, 'out'],
  [SYNC.idea + 1, IDEA, 'snap'],
  [SYNC.reach - 1, withPose(IDEA, { face: -0.6, lean: 10, squash: 0.08 }), 'inOut'],
  [SYNC.reach + 2, REACH, 'out'],
  [SYNC.flip, GRAB, 'snap'],
  [16, withPose(GRAB, { hy: -100, squash: 0.1 }), 'in'],
  [18, FLING_TOP, 'snap'],
  [21, FOLLOW, 'out'],
  [26, withPose(FOLLOW, { armF: [-228, 20], tilt: -10 }), 'soft'],
  [30, WATCH, 'inOut'],
  [38, addPose(WATCH, { tilt: 4, look: [-0.2, 0.3] }), 'soft'],
  [SYNC.lift - 2, CUP, 'inOut'],
  [SYNC.lift + 2, RAISE, 'snap'],
  [SYNC.lift + 5, withPose(RAISE, { squash: 0 }), 'over'],
  [SYNC.wave, WONDER, 'soft'],
  [SYNC.memory - 2, WONDER, 'soft'],
  [SYNC.memory + 4, CHERISH, 'inOut'],
  [86, CHERISH, 'soft'],
  [88, TO_MACHINE, 'out'],
  [89, stepTo, 'out'],
  [95, stepTo, 'linear'],
  [SYNC.give - 2, OFFER, 'out'],
  [SYNC.give, OFFER, 'soft'],
  [SYNC.give + 2, LET_GO, 'snap'],
  [SYNC.eye + 2, HOPE, 'inOut'],
  [SYNC.inked - 2, withPose(HOPE, { lean: 6, look: [0.9, -0.3] }), 'soft'],
  [SYNC.inked + 2, withPose(HOPE, { lean: -4, squash: -0.06 }), 'snap'],
  [SYNC.smile, DELIGHT, 'over'],
  [134, withPose(DELIGHT, { armF: [70, 30], armB: [-60, -30] }), 'soft'],
  [SYNC.spark + 2, CONSIDER, 'inOut'],
  [142, CONSIDER2, 'soft'],
  [146, withPose(CONSIDER, { lean: 12, tilt: 8 }), 'soft'],
  [SYNC.grin, GRIN, 'snap'],
  [152, NOD, 'snap'],
  [154, GRIN, 'snap'],
  [156, NOD, 'snap'],
  [SYNC.take, TAKE, 'out'],
  [162, HOLD, 'over'],
  [167, withPose(HOLD, { squash: 0.1, hy: -100 }), 'in'],
  [179, withPose(HOLD, { face: 0.45 }), 'out'],
  // the performance: every gesture has its dip (anticipation) and its overshoot
  [181, withPose(HOLD, { face: 0.45, squash: 0.12, lean: 6 }), 'snap'],
  [185, TADA, 'over'],
  [191, withPose(TADA, { squash: 0.07, lean: 5 }), 'soft'],
  [196, PRESENT, 'over'],
  [203, withPose(PRESENT, { lean: -7, tilt: -9 }), 'soft'],
  [207, POINT, 'snap'],
  [214, withPose(POINT, { lean: 1, squash: 0.08 }), 'soft'],
  [219, WIDE, 'over'],
  [226, withPose(WIDE, { squash: 0.05 }), 'soft'],
  [SYNC.friends, LOOK_AT_IT, 'over'],
  [234, WAVE_A, 'soft'],
  [238, WAVE_B, 'soft'],
  [242, WAVE_A, 'soft'],
  [248, FRIENDS, 'inOut'],
  [LEN, FRIENDS],
]);

/** The creator's pose: the track, then breath, hops, and the talk's little bounce. */
export const bodyAt = (t: number): Pose => {
  let p = body(t);
  const hop = hopAt(t, [...HOPS_JOY, ...HOPS_BACK]);
  if (hop.sq) p = addPose(p, { squash: hop.sq });
  if (t >= SYNC.wave && t < SYNC.memory) p = addPose(p, breathe(t), 1.2);
  // a tiny jolt each time an idea merges into the dot
  if (t >= SYNC.lift && t < SYNC.memory + 2) {
    const m = MERGES.filter((f) => f <= t && t - f < 2).length;
    if (m) p = addPose(p, { squash: 0.025 * Math.min(2, m) });
  }
  if (t >= 182) p = addPose(p, breathe(t), 1.5);
  // it bobs its head as it talks to the camera
  if (t >= 186 && t < SYNC.friends) p = addPose(p, { tilt: 4 * Math.sin(((t - 186) / 6) * Math.PI) });
  return p;
};

/** The rig's point on the page (it steps, hops back, hops for joy). */
export const rootAt = (t: number): Pt => {
  let x = C0[0];
  if (t >= 89) x = lerp(C0[0], C1[0], ramp(t, 89, 96, 'inOut'));
  if (t >= HOPS_BACK[0][0]) x = lerp(C1[0], C2[0], ramp(t, HOPS_BACK[0][0], HOPS_BACK[1][1], 'inOut'));
  const hop = hopAt(t, [...HOPS_JOY, ...HOPS_BACK]);
  return [x, -hop.h * (t >= HOPS_BACK[0][0] ? 16 : 24)];
};

/* ------------------------------------------------------------------- faces */

const RELIEF: Expr = { ...EXPR.tired, sweat: 0, eyes: 0.7, smile: 0.2, open: 0.15 };
const AWE: Expr = { ...EXPR.surprised, bang: 0, open: 0.55, size: 1.3, smile: 0.25 };
const TALK: Expr = { ...EXPR.joy, eyes: 0.9, arc: 0, size: 1.1 };

export const face = exprTrack(
  [
    [0, RELIEF],
    [4, { ...EXPR.neutral, smile: 0.3, size: 1.1 }],
    [SYNC.idea, EXPR.surprised],
    [SYNC.reach, { ...EXPR.grin, open: 0.2 }],
    [SYNC.flip, EXPR.determined],
    [18, { ...EXPR.joy, open: 0.6 }],
    [30, { ...EXPR.content, smile: 0.85 }],
    [SYNC.lift - 2, { ...EXPR.neutral, smile: 0.4, size: 1.1 }],
    [SYNC.lift + 2, AWE],
    [66, { ...AWE, open: 0.75, size: 1.4 }],
    [SYNC.memory, EXPR.joy],
    [SYNC.memory + 5, { ...EXPR.content, smile: 0.8 }],
    [88, { ...EXPR.neutral, smile: 0.35, size: 1.1 }],
    [SYNC.offer, { ...EXPR.content, eyes: 1, arc: 0, smile: 0.55 }],
    [SYNC.eye, { ...EXPR.surprised, bang: 0, open: 0.35, size: 1.2 }],
    [SYNC.inked, { ...EXPR.surprised, bang: 0.9, open: 0.7 }],
    [SYNC.smile, EXPR.joy],
    [SYNC.spark, { ...EXPR.neutral, smile: 0.3, size: 1.15 }],
    [SYNC.spark + 3, EXPR.think],
    [146, { ...EXPR.think, browAsym: -1, mouthX: -0.6 }],
    [SYNC.grin, { ...EXPR.grin, open: 0.45, size: 1.1 }],
    [SYNC.take, EXPR.joy],
    [170, { ...EXPR.grin, open: 0.4 }],
    [182, TALK],
    [SYNC.friends, EXPR.joy],
    [244, { ...EXPR.grin, open: 0.5, size: 1.1 }],
    [LEN, { ...EXPR.grin, open: 0.45, size: 1.1 }],
  ],
  [2, 44, 86, 140, 200, 222, 246],
);

/** Talking to the camera: the mouth opens and closes on twos while it performs. */
export const faceAt = (t: number): Expr => {
  const e = face(t);
  if (t >= 184 && t < SYNC.friends) {
    const k = [0.75, 0.35, 0.9, 0.2, 0.6, 0.45, 0.95, 0.25][Math.floor(t / 4) % 8];
    return { ...e, open: k };
  }
  return e;
};

/** Where the creator's hands are, world px, for the dot it carries. */
export const handsAt = (t: number) => {
  const r = rootAt(t);
  const j = creatorJoints(bodyAt(t), { x: r[0], y: r[1] });
  return { F: j.handF, B: j.handB, mid: [(j.handF[0] + j.handB[0]) / 2, (j.handF[1] + j.handB[1]) / 2] as Pt, head: j.head, headR: j.headR };
};

/* ----------------------------------------------------------------- machine */

/** Where the machine stands (world x of the floor under its middle) at drawing time t. */
export const machineX = (t: number) => {
  if (t < SYNC.roll) return M0;
  // it rocks back before it goes (anticipation), trundles over, overshoots a touch, settles
  if (t < SYNC.roll + 2) return M0 + 8 * ramp(t, SYNC.roll, SYNC.roll + 2, 'out');
  if (t < SYNC.ink) return lerp(M0 + 8, M1, ramp(t, SYNC.roll + 2, 92, 'over'));
  // the rush of the transformation shoves it back a little
  return lerp(M1, M2, ramp(t, SYNC.ink, SYNC.inked - 2, 'snap'));
};

/** Its arm: where the stamp's face goes (world px), as a function of its place x. */
const reachAt = (t: number, x: number): Pt => {
  const k: Array<[number, Pt]> = [
    [0, [M0 - 196, -64]],
    [14, [M0 - 196, -64]],
    [17, [M0 - 168, -236]],
    [24, [M0 - 160, -46]],
    [44, [x - 156, -40]],
    [72, [x - 200, -92]],
    [80, [x - 156, -64]],
    [92, [x - 150, -60]],
    [SYNC.give, [x - 140, -40]],
    [SYNC.ink, [x - 150, -60]],
    [SYNC.inked - 3, [x - 196, -262]],
    [126, [x - 176, -96]],
    [SYNC.spark - 4, [x - 176, -110]],
    [SYNC.spark, SPARK_TRAY],
    [SYNC.take, SPARK_TRAY],
    [162, [x - 168, -132]],
    [SYNC.phone, [x - 186, -160]],
    [170, PHONE_TRAY],
    [LEN, PHONE_TRAY],
  ];
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (t < k[i][0]) {
      const u = ramp(t, k[i - 1][0], k[i][0], i === 2 ? 'snap' : 'inOut');
      return [lerp(k[i - 1][1][0], k[i][1][0], u), lerp(k[i - 1][1][1], k[i][1][1], u)];
    }
  }
  return k[k.length - 1][1];
};

/** The spark rides on the stamp's top like a tray: offset from the stamp face (world px). */
export const TRAY_SPARK: Pt = [-28, -46];
/** Where it holds the spark out, so its tray meets the creator's reaching hand. */
export const SPARK_AT: Pt = [100, -246];
const SPARK_TRAY: Pt = [SPARK_AT[0] - TRAY_SPARK[0], SPARK_AT[1] - TRAY_SPARK[1]];
/** The phone stands on the stamp's top: its centre over the stamp face. */
export const PHONE = { w: 92, h: 168 } as const;
export const TRAY_PHONE: Pt = [0, -34 - PHONE.h / 2 + 8];
const PHONE_TRAY: Pt = [92, -150];

export type MachineState = {
  x: number;
  /** its sputter's puff (0..1, outside: none) and twitch */
  puff: number;
  roll: number;
  reach: Pt;
  /** deg: + tips its top toward the creator (screen left), on its front tread */
  lean: number;
  squash: number;
  lift: number;
  look: [number, number];
  smile: number;
  blink: number;
};

/** The machine at drawing time t. */
export const machineAt = (t: number): MachineState => {
  const x = machineX(t);
  // lean: slumped, startled, drawn in by the light, the roll's inertia, bowing for the gift, the shove,
  // an eager "try this?", happy wiggles, a gentle sway while it films
  const lean =
    t < 15
      ? 2
      : t < 20
        ? lerp(-6, 0, ramp(t, 15, 20))
        : t < SYNC.roll
          ? lerp(1, 7, ramp(t, 40, 72, 'inOut'))
          : t < 92
            ? lerp(7, -5, ramp(t, SYNC.roll, 80, 'out')) * (1 - ramp(t, 84, 90)) + 8 * ramp(t, 86, 90, 'out') * (1 - ramp(t, 90, 96, 'inOut'))
            : t < SYNC.eye
              ? 6 * ramp(t, 92, SYNC.give, 'inOut')
              : t < SYNC.inked
                ? lerp(6, -6, ramp(t, SYNC.ink, SYNC.ink + 4, 'snap'))
                : t < SYNC.spark - 2
                  ? lerp(-6, 0, ramp(t, SYNC.inked, SYNC.inked + 6, 'over'))
                  : t < SYNC.grin
                    ? 6 * ramp(t, SYNC.spark - 2, SYNC.spark + 2, 'over')
                    : t < 162
                      ? 6 * (1 - ramp(t, SYNC.grin, 158)) + 4 * Math.sin(((t - SYNC.grin) / 4) * Math.PI) * (1 - ramp(t, 156, 160))
                      : 2 * Math.sin((t - 162) / 13);
  const jolt = (at: number, amp: number) => (t >= at && t < at + 12 ? amp * Math.exp(-(t - at) * 0.3) * Math.cos((t - at) * 1.2) : 0);
  const squash =
    0.04 * (1 - ramp(t, 15, 18)) +
    (t >= 15 && t < 21 ? (t < 19 ? -0.06 : 0.1) : 0) +
    0.05 * ramp(t, 92, SYNC.give) * (1 - ramp(t, SYNC.eye, SYNC.eye + 4)) +
    jolt(SYNC.eye, 0.12) +
    jolt(SYNC.inked - 2, 0.1) +
    (t >= 128 && t < 136 ? 0.07 * Math.sin(((t - 128) / 8) * Math.PI * 2) : 0) +
    (t >= SYNC.grin + 2 && t < SYNC.take ? 0.08 * Math.sin(((t - SYNC.grin - 2) / 3) * Math.PI) : 0) +
    (t >= 184 && t < SYNC.friends + 12 ? 0.035 * Math.max(0, Math.sin(((t - 184) / 12) * Math.PI * 2)) : 0) +
    // while the creator considers its spark it can't keep still: little hopeful bounces
    (t >= SYNC.spark + 4 && t < SYNC.grin ? 0.03 * Math.max(0, Math.sin(((t - SYNC.spark - 4) / 4) * Math.PI)) : 0);
  const lift = t >= 15 && t < 19 ? 16 * Math.sin(((t - 15) / 4) * Math.PI) : 0;
  // gaze (screen terms: -1 is toward the creator)
  const look: [number, number] =
    t < 15
      ? [-0.2, 0.9]
      : t < 20
        ? [-1, -0.4]
        : t < SYNC.lift
          ? [-0.9, -0.5]
          : t < SYNC.eye
            ? [-1, -0.1]
            : t < SYNC.look
              ? [0, -0.5]
              : t < SYNC.spark
                ? [-1, -0.25]
                : t < 142
                  ? [-1, 0.1]
                  : t < 146
                    ? [-1, -0.4]
                    : [-1, -0.15];
  const smile = ramp(t, SYNC.smile, SYNC.smile + 6, 'out');
  // blinks, and a happy squint (its eye shut in a smile) when the creator grins up at it
  const blink =
    t >= SYNC.friends + 2 && t < SYNC.friends + 12
      ? 2
      : (t >= 122 && t < 124) || (t >= 146 && t < 148) || (t >= 208 && t < 210)
        ? 1
        : (t >= 120 && t < 122) || (t >= 124 && t < 126) || t === 144 || t === 148 || t === SYNC.friends || t === SYNC.friends + 12
          ? 0.5
          : 0;
  // stalled: a sputter (a twitch, a puff off the antenna) as the scene opens, scene 5's last breath
  const puff = t >= 2 && t < 12 ? (t - 2) / 10 : -1;
  return { x, puff, roll: M0 - x, reach: reachAt(t, x), lean: lean + (t >= 2 && t < 6 ? (t % 4 === 2 ? 1.6 : -1.2) : 0), squash, lift, look, smile, blink };
};

/** The machine's hand: 0 the ruler until the memory lands, a wobble, then the rush into ink. */
export const handAt = (f: number) => {
  if (f < SYNC.wobble) return 0;
  if (f < SYNC.ink) return 0.12 * ramp(f, SYNC.wobble, SYNC.ink, 'in');
  // ahead of the ink front (inkAt) the ruler lines only loosen a little more
  if (f < SYNC.inked) return lerp(0.12, 0.3, ramp(f, SYNC.ink, SYNC.inked, 'in'));
  return 1;
};

/** The ink front: the radius (machine px, from its eye) inside which it is already the creator's hand. */
export const inkAt = (f: number) => (f <= SYNC.ink || f >= SYNC.inked ? 0 : 430 * Math.pow(ramp(f, SYNC.ink, SYNC.inked, 'linear'), 1.5));

/** How wobbly its lines are (an extra shiver on top of the boil the hand brings): 0 → 1 → 0. */
export const wobbleAt = (f: number) => {
  if (f < SYNC.wobble || f > SYNC.inked + 8) return 0;
  if (f < SYNC.ink + 2) return ramp(f, SYNC.wobble, SYNC.ink + 2, 'in');
  return 1 - ramp(f, SYNC.ink + 2, SYNC.inked + 8, 'inOut');
};

/* --------------------------------------------------------------------- type */

const [L1, L2, L3] = supersOf('memory').map(balance);
export type SuperSpec = { text: string; at: number; out?: number; x: number; y: number; size: number };
/** The three lines, each in clear space, handing over with a 4-frame overlap (they never share a place). */
export const SUPERS: SuperSpec[] = [
  { text: L1, at: 18, out: 93, x: 170, y: 136, size: 108 },
  { text: L2, at: 101, out: 175, x: 1000, y: 150, size: 108 },
  { text: L3, at: 179, x: 170, y: 150, size: 112 },
];
// Reading time (lib/read.ts): each line legible from its last word until it starts to leave (the last
// until the cut), and the last line held longest.
const legible = SUPERS.map((s) => (s.out ?? LEN) - superReady(s.text, s.at));
SUPERS.forEach((s, i) => {
  if (legible[i] < superHold(s.text)) throw new Error(`Memory: "${s.text}" is legible for ${legible[i]} frames, needs ${superHold(s.text)}`);
});
if (!(legible[2] > legible[0] && legible[2] > legible[1])) throw new Error(`Memory: the last line must hold longest (${legible.join(', ')})`);

/* ------------------------------------------------------------------- camera */

export const SHOTS: CamKey[] = [
  // the creator by the spine with its dot, the pile of copies, the stalled machine
  { f: 0, x: 292, y: -282, zoom: 1.4 },
  { f: 9, x: 262, y: -286, zoom: 1.45, ease: 'inOut' },
  // pull back as the pages turn back over it all, onto the page of posts
  { f: 15, x: 240, y: -290, zoom: 1.45, ease: 'linear' },
  { f: 30, x: 330, y: -300, zoom: 1.27, ease: 'inOut' },
  { f: SYNC.lift, x: 318, y: -298, zoom: 1.3, ease: 'linear' },
  // push in on the creator as everything swirls into its hand
  { f: 70, x: 120, y: -300, zoom: 1.5, ease: 'inOut' },
  { f: SYNC.memory + 4, x: 104, y: -292, zoom: 1.6, ease: 'inOut' },
  // the machine rolls up: the two of them
  { f: 96, x: 190, y: -282, zoom: 1.56, ease: 'inOut' },
  // the transformation, closer
  { f: SYNC.inked, x: 232, y: -268, zoom: 1.68, ease: 'inOut' },
  { f: SYNC.spark, x: 196, y: -270, zoom: 1.66, ease: 'inOut' },
  { f: SYNC.take, x: 180, y: -276, zoom: 1.64, ease: 'linear' },
  // the payoff: it films, the creator performs (the line top left); a slow push to the end
  { f: 184, x: 168, y: -292, zoom: 1.62, ease: 'inOut' },
  { f: LEN, x: 164, y: -294, zoom: 1.7, ease: 'linear' },
];

/** The camera's last key (and scene 7's first): for HANDOFF. */
export const END_CAM = { x: SHOTS[SHOTS.length - 1].x as number, y: SHOTS[SHOTS.length - 1].y as number, zoom: SHOTS[SHOTS.length - 1].zoom as number };

