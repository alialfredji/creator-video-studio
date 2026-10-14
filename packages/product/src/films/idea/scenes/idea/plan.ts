import { SCENES, sceneLen, supersOf } from '../../timeline';
import {
  type CamKey,
  type Expr,
  type Pose,
  type Pt,
  EXPR,
  POSES,
  armTo,
  blendPose,
  creatorJoints,
  exprTrack,
  jointsOf,
  lerp,
  mirror,
  poseTrack,
  ramp,
  settleOf,
  superHold,
  superReady,
  withPose,
} from '../../kit';
import { C0, M0, SHOTS as MEMORY_SHOTS, bodyAt as memoryBody, faceAt as memoryFace, machineAt as memoryMachine } from '../memory/plan';

/**
 * The Idea's plan (scene 5, 90 frames): silence, the idea, and the machine's empty copies of it. Idea.tsx
 * draws it.
 *
 * THE REVERSE ANGLE. Scene 4 ends wide on the grey page, the machine on the left facing right at its heap.
 * The cut (the stamping stops dead: silence) goes round to the other side: the pile of empty copies in the
 * middle, the stalled machine beyond it on the right, now facing left at it, and the notebook's spine on the
 * left. That is the world scene 6 (Memory) opens on, so this scene plays in Memory's coordinates and its
 * last frame IS Memory's frame 0: the camera (memory/plan SHOTS[0]), the creator (C0, its pose and face at
 * drawing 0, its dot in hand B), the machine (memory/plan machineAt(0), drawn mirrored like memory/Friend)
 * and the pile (memory/Pages COPIES, mirrored here as PILE).
 */
export const LEN = sceneLen('idea');
export const FILM0 = SCENES.idea[0];

/** Scene-relative frames of the key moments (for fitting to music with lib/Warp). */
export const SYNC = {
  /** the cut: dead silence */
  silence: 0,
  /** a copy on top of the pile twitches */
  stir: 4,
  /** a hand pushes up out of the pile holding the idea: the only colour on the page */
  poke: 6,
  /** the lens snaps to it */
  lens: 12,
  /** the scan */
  scan: 13,
  scanEnd: 18,
  /** the stamp cocks: two clicks */
  cock: 18,
  /** STAMP: out comes an empty circle ("Except the idea." prints) */
  stamp: 21,
  /** the lens: the circle… the idea */
  look: 25,
  /** it tries again: another empty circle */
  again: 31,
  /** it sputters: the lens flicks circle, idea, circle, idea; a twitch; the circles pop (nothing in them) */
  sputter: 37,
  pop1: 41,
  pop2: 44,
  /** the arm wilts down onto the copies: stalled */
  wilt: 46,
  /** the pile heaves */
  heave: 50,
  /** the creator's head pops out beside its hand */
  head: 52,
  /** it hauls itself up over the top of the pile… */
  climb: 54,
  /** …and slides down its left side to the floor by the spine */
  slide: 60,
  down: 66,
  /** relief: it sags, the idea at its chest (Memory's opening pose) */
  relief: 72,
} as const;

/* ------------------------------------------------------------------ places */

/** The notebook's spine (memory/plan SPINE_X): the earlier pages are over it, on the left. */
export { SPINE_X } from '../memory/plan';

/**
 * The pile of empty copies (memory/Pages COPIES, the values copied: that file is locked and doesn't export
 * them): [x, y, rot, scale]. Drawn in this order with memory/Pages CopyCard and the same seeds (`copy${i}`).
 */
export const PILE: Array<[number, number, number, number]> = [
  [70, -64, -78, 1],
  [196, -70, 84, 1.02],
  [330, -66, -86, 1],
  [452, -62, 80, 0.98],
  [548, -54, -70, 0.94],
  [140, -170, -22, 0.98],
  [270, -186, 14, 1],
  [396, -172, -30, 0.98],
  [500, -140, 38, 0.94],
  [216, -268, 8, 0.96],
  [340, -282, -16, 0.98],
  [276, -352, 26, 0.92],
  [-6, -36, -84, 0.9],
];

/**
 * Inside the pile: a polygon well within its silhouette. The buried creator is drawn behind the copies AND
 * clipped out of this, so it shows only where it has come up out of the pile (never through a gap between
 * two copies).
 */
export const PILE_INSIDE: Pt[] = [
  [-70, 30],
  [-74, -86],
  [0, -136],
  [58, -206],
  [128, -246],
  [138, -332],
  [168, -352],
  [214, -370],
  [262, -436],
  [352, -404],
  [420, -340],
  [508, -246],
  [600, -168],
  [640, -60],
  [640, 30],
];

/** Where the hand comes up, between the two copies at the top left (a notch in the pile's top). */
export const NOTCH: Pt = [178, -432];

/* --------------------------------------------------------------- the machine */

/** The machine, stalled where Memory finds it: facing left at x M0, the kit's at scale 1. */
export const MX = M0;
/** Memory's machine at its drawing 0: the end of this scene. */
export const MACHINE_END = memoryMachine(0);

/** The stamp's face at its two tries, and the empty circles they leave (centred under where the block was). */
export const STAMP_FACES: Pt[] = [
  [606, -300],
  [600, -232],
];
export const CIRCLE_R = 28;
export const CIRCLES: Array<{ at: Pt; born: number; pops: number }> = [
  { at: [STAMP_FACES[0][0], STAMP_FACES[0][1] - 18], born: SYNC.stamp, pops: SYNC.pop1 },
  { at: [STAMP_FACES[1][0], STAMP_FACES[1][1] - 18], born: SYNC.again, pops: SYNC.pop2 },
];

/**
 * Where it holds its stamp before it tries (up, and back over its own front, clear of the circles), and
 * cocks it (two clicks up and back). The arm reaches only so far (176 px from its shoulder): all in reach.
 */
const READY: Pt = [700, -320];
const COCK: Pt[] = [
  [712, -322],
  [722, -318],
];

/** The stamp's face (world px) and its squash (0..1) at frame f (ones: it's a machine). */
export const stampAt = (f: number): { at: Pt; thump: number } => {
  const limp = MACHINE_END.reach;
  if (f < SYNC.cock) {
    // at the cut its arm still hangs where its last stamp left it, low over the pile; it lifts to look
    const u = ramp(f, SYNC.lens - 2, SYNC.lens + 3, 'out');
    return { at: [lerp(620, READY[0], u), lerp(-120, READY[1], u)], thump: 0 };
  }
  if (f < SYNC.stamp) return { at: COCK[f < SYNC.cock + 2 ? 0 : 1], thump: 0 };
  const hit = (face: Pt, at: number, up: Pt) => {
    const d = f - at;
    const thump = d < 1 ? 1 : d < 2 ? 0.5 : d < 3 ? 0.15 : 0;
    if (d < 2) return { at: face, thump };
    const u = Math.min(1, (d - 2) / 3);
    return { at: [lerp(face[0], up[0], u), lerp(face[1], up[1], u)] as Pt, thump };
  };
  if (f < SYNC.again - 3) return hit(STAMP_FACES[0], SYNC.stamp, READY);
  if (f < SYNC.again) return { at: COCK[Math.min(1, f - (SYNC.again - 3))], thump: 0 };
  if (f < SYNC.sputter) return hit(STAMP_FACES[1], SYNC.again, READY);
  // the sputter: the arm judders, then wilts down onto the copies (Memory's limp arm)
  const d = f - SYNC.sputter;
  if (f < SYNC.wilt) {
    const j = Math.sin(d * 2.7) * 12 * (1 - d / (SYNC.wilt - SYNC.sputter));
    return { at: [READY[0] + j * 0.5, READY[1] + j], thump: 0 };
  }
  const u = ramp(f, SYNC.wilt, SYNC.wilt + 8, 'in');
  return { at: [lerp(READY[0], limp[0], u), lerp(READY[1], limp[1], u)], thump: 0 };
};

/** The idea, held up out of the pile (world px): where the lens and the scan look. */
export const IDEA_HELD: Pt = [NOTCH[0] - 4, NOTCH[1] - 22];

/** The iris's direction for a world target (screen terms, as memory/Friend's `look`: −1 is toward screen left). */
const LENS: Pt = [MX - 44, -186];
const toward = (p: Pt): [number, number] => {
  const dx = p[0] - LENS[0];
  const dy = p[1] - LENS[1];
  const L = Math.hypot(dx, dy) || 1;
  return [Math.max(-1, Math.min(1, (dx / L) * 1.25)), Math.max(-1, Math.min(1, (dy / L) * 1.25))];
};

/** Where the lens looks: down at its pile; the idea; the circle; the idea; circle, idea… faster; then down, done. */
export const lookAt = (f: number): [number, number] => {
  if (f < SYNC.lens) return [-0.5, 0.6];
  if (f < SYNC.stamp) return toward(IDEA_HELD);
  if (f < SYNC.look + 2) return toward(CIRCLES[0].at);
  if (f < SYNC.again) return toward(IDEA_HELD);
  if (f < SYNC.again + 3) return toward(CIRCLES[1].at);
  if (f < SYNC.wilt) {
    const flips = [0, 3, 5, 7, 8, 9, 10, 11, 12];
    const d = f - (SYNC.again + 3);
    let k = 0;
    while (k < flips.length - 1 && flips[k + 1] <= d) k++;
    return k % 2 === 0 ? toward(IDEA_HELD) : toward(CIRCLES[k % 4 === 1 ? 0 : 1].at);
  }
  // then it watches the creator climb out, and slumps to Memory's opening gaze
  if (f < SYNC.relief) return [-0.9, -0.35];
  const u = ramp(f, SYNC.relief, SYNC.relief + 8, 'inOut');
  return [lerp(-0.9, MACHINE_END.look[0], u), lerp(-0.35, MACHINE_END.look[1], u)];
};

/** Its body: lean (deg, + tips its top toward the creator), squash, a judder; it slumps into Memory's opening stance. */
export const bodyOfMachine = (f: number) => {
  const d = f - SYNC.sputter;
  const twitch = d >= 0 && d < 9 ? (d % 2 === 0 ? 1.8 : -1.4) * (1 - d / 9) : 0;
  const hit = (at: number) => (f >= at && f < at + 6 ? 0.05 * Math.exp(-(f - at) * 0.6) : 0);
  const slump = ramp(f, SYNC.wilt, SYNC.wilt + 10, 'inOut');
  return {
    lean: lerp(0, MACHINE_END.lean, slump) + twitch + (f >= SYNC.stamp && f < SYNC.stamp + 4 ? 1.5 : 0) + (f >= SYNC.again && f < SYNC.again + 4 ? 1.5 : 0),
    squash: lerp(0, MACHINE_END.squash, slump) + hit(SYNC.stamp) + hit(SYNC.again),
    shiver: (d >= 0 && d < 9 ? [(d % 2 === 0 ? 3 : -3) * (1 - d / 9), 0] : [0, 0]) as Pt,
  };
};

/** The scan across the idea. */
export const scanAt = (f: number) => {
  if (f < SYNC.scan || f > SYNC.scanEnd) return null;
  const u = (f - SYNC.scan) / (SYNC.scanEnd - SYNC.scan);
  return { x0: IDEA_HELD[0] - 30, x1: IDEA_HELD[0] + 30, y: lerp(IDEA_HELD[1] - 28, IDEA_HELD[1] + 28, u), top: IDEA_HELD[1] - 28 };
};

/** The ruled "?" over it (world): pops in at the sputter, then the stalled machine forgets it. */
export const QUESTION = { at: [MX - 20, -372] as Pt, size: 70, from: SYNC.sputter + 3, to: SYNC.relief + 4 };

/** The shake the stamps put through the page (screen px, deg). */
export const shakeAt = (f: number) => {
  const hits: Array<[number, number]> = [
    [SYNC.stamp, 9],
    [SYNC.again, 7],
  ];
  let dx = 0;
  let dy = 0;
  let dr = 0;
  for (const [at, amp] of hits) {
    const d = f - at;
    if (d < 0 || d > 9) continue;
    const k = amp * Math.exp(-d * 0.5);
    dx += k * Math.sin(d * 2.7 + at) * 0.6;
    dy += k * Math.cos(d * 3.1 + at * 1.3);
    dr += k * 0.02 * Math.sin(d * 2.2 + at * 0.7);
  }
  return { dx, dy, dr };
};

/* ------------------------------------------------------------ the creator */

/** Memory's creator at its drawing 0: this scene ends on it. */
export const END_POSE: Pose = memoryBody(0);
export const END_FACE: Expr = memoryFace(0);
export const END_AT: Pt = [C0[0], C0[1]];

/** Put hand B on a WORLD point for a rig standing at `root` (unsquashed; the plant's drop accounted for). */
const handBTo = (p: Pose, world: Pt, root: Pt, bend: 1 | -1 = 1): Pose => {
  const { dy } = settleOf(p, jointsOf(p));
  return armTo(p, 'B', [world[0] - root[0], world[1] - root[1] - dy], bend);
};

/**
 * The poke: only a hand and forearm come up out of the notch (a stick figure's hand barely clears its own
 * head, so the arm is a cartoon's, rising from behind the copy below the notch; nothing else shows yet).
 * `base` is hidden behind that copy (it is drawn before the pile).
 */
export const POKE_BASE: Pt = [206, -350];
export const pokeArmAt = (t: number): { show: boolean; hand: Pt } => {
  if (t < SYNC.poke || t >= SYNC.head) return { show: false, hand: IDEA_HELD };
  const up = ramp(t, SYNC.poke, SYNC.poke + 3, 'out');
  const wob = Math.sin((t - SYNC.poke) * 0.55) * 4 * (1 - ramp(t, SYNC.poke + 6, SYNC.poke + 16));
  const low: Pt = [POKE_BASE[0] - 12, POKE_BASE[1] - 22];
  return { show: true, hand: [lerp(low[0], IDEA_HELD[0], up) + wob, lerp(low[1], IDEA_HELD[1], up) + (t >= SYNC.heave && t < SYNC.head ? 6 : 0)] };
};

/** The head pops out of the notch (the body still in the pile), the idea held up in hand B. */
export const HEAD_AT: Pt = [192, -152];
const headBody: Pose = withPose(POSES.stand, { face: 0.3, lean: -6, bow: -0.12, tilt: -14, squash: -0.08, look: [0.2, -0.7], armF: [60, 40], grip: 1 });
const HEAD: Pose = handBTo(headBody, [IDEA_HELD[0] - 8, IDEA_HELD[1] + 6], HEAD_AT, -1);
/** it hauls itself out onto the left slope, leaning down it */
export const OUT_AT: Pt = [112, -214];
const outBody: Pose = mirror(withPose(POSES.crouch, { face: 0.45, lean: 22, bow: 0.26, tilt: 8, squash: 0.08, look: [0.5, 0.7], armF: [60, 30], grip: 1 }));
const OUT: Pose = handBTo(outBody, [OUT_AT[0] + 16, OUT_AT[1] - 210], OUT_AT, 1);
/** down the slope on its seat, the idea held up */
const slideBody: Pose = mirror(withPose(POSES.sit, { face: 0.4, lean: -10, bow: -0.1, tilt: -6, look: [0.4, -0.2], legF: [76, -116], legB: [-60, 100], grip: 1 }));
const SLIDE: Pose = handBTo(slideBody, [OUT_AT[0] - 20, OUT_AT[1] - 170], OUT_AT, 1);
/** off the foot of the pile onto its feet: a stumble, a turn back to the pile */
const STUMBLE: Pose = withPose(POSES.stand, { face: 0.4, lean: 12, bow: 0.18, tilt: 10, squash: 0.14, look: [0.3, 0.3], legF: [26, -22], legB: [-22, 12], armF: [20, 20], grip: 1 });

/** Down the pile's left side: the seat's path over the copies' top edges, then the drop to the floor. */
const SLIDE_PATH: Pt[] = [
  [112, -214],
  [40, -230],
  [-6, -166],
  [-78, -118],
  [-90, -60],
  [-92, 0],
];
const along = (path: Pt[], u: number): Pt => {
  const k = Math.max(0, Math.min(path.length - 1.0001, u * (path.length - 1)));
  const i = Math.floor(k);
  const f = k - i;
  return [lerp(path[i][0], path[i + 1][0], f), lerp(path[i][1], path[i + 1][1], f)];
};

/** Its root on the page at drawing time t (from the head's pop on). */
export const rootAt = (t: number): Pt => {
  if (t < SYNC.head) return [HEAD_AT[0], HEAD_AT[1] + 70];
  if (t < SYNC.climb) {
    const u = ramp(t, SYNC.head, SYNC.climb, 'out');
    return [HEAD_AT[0], lerp(HEAD_AT[1] + 70, HEAD_AT[1], u)];
  }
  if (t < SYNC.slide) {
    const u = ramp(t, SYNC.climb, SYNC.slide, 'inOut');
    return [lerp(HEAD_AT[0], OUT_AT[0], u), lerp(HEAD_AT[1], OUT_AT[1], u) - Math.sin(u * Math.PI) * 10];
  }
  if (t < SYNC.down) return along(SLIDE_PATH, Math.pow((t - SYNC.slide) / (SYNC.down - SYNC.slide), 1.3));
  return [lerp(SLIDE_PATH[SLIDE_PATH.length - 1][0], END_AT[0], ramp(t, SYNC.down, SYNC.relief, 'out')), 0];
};

export const body = poseTrack([
  [0, HEAD],
  [SYNC.head, HEAD, 'linear'],
  [SYNC.climb, withPose(HEAD, { squash: 0.02 }), 'over'],
  [SYNC.climb + 3, OUT, 'inOut'],
  [SYNC.slide, OUT, 'linear'],
  [SYNC.slide + 2, SLIDE, 'snap'],
  [SYNC.down - 1, SLIDE, 'linear'],
  [SYNC.down + 1, STUMBLE, 'snap'],
  [SYNC.relief, END_POSE, 'inOut'],
  [LEN, END_POSE],
]);

/**
 * Where hand B holds the idea while it comes out (world px): straight from the notch up over its head as it
 * leans out, never down behind a copy (blending the poses alone would swing the hand through an arc).
 */
const HOLD_PATH: Array<[number, Pt]> = [
  [SYNC.head, [IDEA_HELD[0] - 8, IDEA_HELD[1] + 6]],
  [SYNC.climb, [IDEA_HELD[0] - 10, IDEA_HELD[1] + 4]],
  [SYNC.slide, [OUT_AT[0] + 14, OUT_AT[1] - 226]],
];
const holdAt = (t: number): Pt => {
  for (let i = 1; i < HOLD_PATH.length; i++) {
    if (t <= HOLD_PATH[i][0]) {
      const u = ramp(t, HOLD_PATH[i - 1][0], HOLD_PATH[i][0], 'inOut');
      return [lerp(HOLD_PATH[i - 1][1][0], HOLD_PATH[i][1][0], u), lerp(HOLD_PATH[i - 1][1][1], HOLD_PATH[i][1][1], u)];
    }
  }
  return HOLD_PATH[HOLD_PATH.length - 1][1];
};

/** Its pose (Memory's opening pose, exactly, from the relief on). */
export const bodyAt = (t: number): Pose => {
  if (t >= SYNC.relief + 4) return END_POSE;
  if (t >= SYNC.relief) return blendPose(body(t), END_POSE, ramp(t, SYNC.relief, SYNC.relief + 4));
  const p = body(t);
  if (t >= SYNC.head && t < SYNC.slide) return handBTo(p, holdAt(t), rootAt(t), -1);
  return p;
};

export const face = exprTrack(
  [
    [0, { ...EXPR.determined, smile: 0.2 }],
    [SYNC.head, { ...EXPR.surprised, bang: 0, size: 1.35, open: 0.85, mouthW: 0.7 }],
    [SYNC.climb + 3, { ...EXPR.determined, open: 0.3, sweat: 0.5 }],
    [SYNC.slide + 2, { ...EXPR.surprised, bang: 0, open: 0.6, size: 1.2 }],
    [SYNC.down + 1, { ...EXPR.tired, open: 0.4 }],
    [SYNC.relief, END_FACE],
    [LEN, END_FACE],
  ],
  [],
);
/** Its face (Memory's opening face, exactly, from the relief on). */
export const faceAt = (t: number): Expr => (t >= SYNC.relief + 4 ? END_FACE : face(t));

/** Out of the pile: from the slide on it is drawn over the copies (Memory draws it over them too). */
export const outAt = (t: number) => t >= SYNC.slide;

/** The idea rides hand B (world px). */
export const handBAt = (t: number): Pt => {
  const r = t >= SYNC.relief + 4 ? END_AT : rootAt(t);
  return creatorJoints(bodyAt(t), { x: r[0], y: r[1] }).handB;
};

/* --------------------------------------------------------------------- type */

export const LINE = supersOf('idea')[0];
/** Top left, where Memory's first line will print (it is gone before the cut: Memory's frame 0 has no line). */
export const SUPER = { text: LINE, at: SYNC.stamp, x: 170, y: 136, size: 112, out: 81 } as const;
if (SUPER.out - superReady(LINE, SUPER.at) < superHold(LINE)) throw new Error(`Idea: "${LINE}" is legible for ${SUPER.out - superReady(LINE, SUPER.at)} frames, needs ${superHold(LINE)}`);
if (SUPER.out + 8 > LEN - 1) throw new Error('Idea: the line must be gone by the last frame (Memory opens without it)');

/* ------------------------------------------------------------------ camera */

/** Memory's first framing: the end of this scene. */
export const END_CAM = { x: MEMORY_SHOTS[0].x as number, y: MEMORY_SHOTS[0].y as number, zoom: MEMORY_SHOTS[0].zoom as number };

export const SHOTS: CamKey[] = [
  // the reverse angle, close: the top of the pile, silent
  { f: 0, x: 196, y: -318, zoom: 2.1 },
  { f: SYNC.poke, x: 194, y: -322, zoom: 2.14, ease: 'linear' },
  // back, to find the machine across the pile: it has seen the idea
  { f: SYNC.stamp - 3, x: 318, y: -292, zoom: 1.34, ease: 'inOut' },
  { f: SYNC.sputter, x: 314, y: -290, zoom: 1.36, ease: 'linear' },
  // the climb out, and the camera settles where Memory begins
  { f: SYNC.relief, x: END_CAM.x + 4, y: END_CAM.y - 1, zoom: END_CAM.zoom * 0.995, ease: 'inOut' },
  { f: LEN - 1, x: END_CAM.x, y: END_CAM.y, zoom: END_CAM.zoom, ease: 'out' },
];
