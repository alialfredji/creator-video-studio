import { SCENES, sceneLen, supersOf } from '../../timeline';
import {
  type CamKey,
  type Expr,
  type Pose,
  type Pt,
  EXPR,
  POSES,
  addPose,
  balance,
  breathe,
  exprTrack,
  lerp,
  poseTrack,
  ramp,
  superHold,
  superReady,
  track,
  withPose,
} from '../../kit';
import { OPEN_CAM, OPEN_CREATOR, OPEN_MACHINE, ROLL_FROM } from './handin';
import { IDEA_AT, MACHINE_SEAT, SEAT, armToWorld } from './world';

/**
 * Next's plan: every moment, place and move, as data. Next.tsx only draws it.
 *
 * Geography: see world.ts. The creator stays on Memory's mark (SEAT) and sits down there; the machine
 * trundles in from Memory's mark to MACHINE_SEAT, facing it. The page that turns is Memory's page.
 */
export const LEN = sceneLen('next');
export const FILM0 = SCENES.next[0];

/** Scene-relative frames of the key moments (for fitting the film to the music with lib/Warp). */
export const SYNC = {
  /** the page's far edge lifts */
  lift: 3,
  /** Memory's spark (the suggestion they made a post of) floats over into the machine's eye… */
  spark: 4,
  /** …and is remembered: its eye glows */
  remembered: 14,
  /** the sheet sweeps over the two of them */
  over: 14,
  /** it stands on the spine, then tips over */
  spine: 21,
  /** it lies on the left page: a fresh page */
  landed: 30,
  /** the machine trundles closer (from Memory's mark) */
  roll: 26,
  /** the creator plops down beside it */
  sit: 32,
  /** "Here's to what you make next" starts printing (its full stop waits for the idea) */
  words: 38,
  /** they look up at the empty page */
  wonder: 40,
  /** they look at each other */
  share: 52,
  /** the creator eyes the empty spot between them: a hand to its chin, "hmm…" */
  aim: 60,
  /** it reaches */
  reach: 68,
  /** its hand touches the dot: it turns blue, and the full stop lands */
  place: 78,
  /** the machine lights up */
  glow: 80,
  /** the hold: the two of them and the new idea */
  hold: 90,
} as const;

/* ---------------------------------------------------------------- the page */

/** PageTurn's p at frame f (on ones: the sheet is a big, smooth move). */
export const turnAt = (f: number) =>
  track(f, [
    [SYNC.lift, 0],
    // the far edge lifts off-screen: the old page leans away from us
    [10, 0.28, 'in'],
    // the sheet sweeps across the frame…
    [17, 0.46, 'linear'],
    // …slows as it stands up on the spine…
    [SYNC.spine, 0.5, 'out'],
    // …tips over and settles on the left page on its cushion of air
    [24, 0.57, 'in'],
    [SYNC.landed, 1, 'out'],
  ]);

/* ------------------------------------------------------------- the creator */

/** The point the creator's hand touches: the grid dot's near side (the hand's rim on the dot). */
export const TOUCH: Pt = [IDEA_AT[0] - 9, IDEA_AT[1] + 3];

const S: Pose = POSES.stand;
const SIT: Pose = withPose(POSES.sit, { face: 0.55 });
/** the page lifts: it looks up and ahead, at the light changing */
const NOTICE: Pose = withPose(S, { face: 0.5, lean: -6, bow: -0.12, tilt: -18, look: [0.5, -0.95], armF: [22, 14], armB: [-20, -12], squash: -0.03 });
/** the sheet goes over its head to the spine: it turns its head to watch it go */
const FOLLOW: Pose = withPose(S, { face: -0.3, lean: -10, bow: -0.2, tilt: -24, look: [-0.2, -1], armF: [26, 18], armB: [-16, -12], squash: -0.05 });
/** a fresh page: it turns back to it */
const TURN_BACK: Pose = withPose(S, { face: 0.52, lean: 3, tilt: -6, look: [0.7, -0.3], armF: [18, 10], armB: [-16, -8] });
/** a little rise on its toes before it sits (anticipation) */
const RISE: Pose = withPose(S, { squash: -0.07, armF: [36, 22], armB: [-34, -20], tilt: -5, face: 0.52, look: [0.7, -0.1] });
const PLOP: Pose = withPose(SIT, { squash: 0.22, lean: 5 });
/** looking up at the fresh page, the whole empty sheet of it */
const WONDER: Pose = withPose(SIT, { lean: -3, bow: 0.04, tilt: -20, look: [0.3, -1], face: 0.5 });
const WONDER2: Pose = withPose(WONDER, { tilt: -16, look: [0.55, -0.9] });
/** it looks at its friend (the machine's lens is at its eye height) */
const SHARE: Pose = withPose(SIT, { lean: 2, tilt: -4, look: [0.95, -0.15], face: 0.58 });
const NOD: Pose = withPose(SHARE, { tilt: 8, lean: 6 });
/** the empty spot between them: a hand to its chin, "hmm…" (the anticipation before the reach) */
const AIM_BODY: Pose = withPose(SIT, { lean: 6, bow: 0.18, tilt: 6, look: [0.85, 0.45], face: 0.58 });
const AIM: Pose = armToWorld(AIM_BODY, 'F', [SEAT[0] + 18, -150], SEAT, -1);
/** the reach: slow, careful, all the way out */
const REACH_BODY: Pose = withPose(SIT, { lean: 6, bow: 0.16, tilt: 4, look: [0.9, 0.5], face: 0.6 });
const REACH: Pose = armToWorld(REACH_BODY, 'F', TOUCH, SEAT, -1);
/** the touch: a little press */
const PRESS: Pose = armToWorld(withPose(REACH_BODY, { lean: 7 }), 'F', [TOUCH[0] + 2, TOUCH[1] + 1], SEAT, -1);
/** it lifts its hand off, slowly, so we see what it left */
const LIFT_OFF: Pose = armToWorld(withPose(SIT, { lean: 6, bow: 0.16, tilt: 2, look: [0.9, 0.45], face: 0.58 }), 'F', [TOUCH[0] - 34, TOUCH[1] - 6], SEAT, -1);
/** back on its knee, leaning back a little: content */
const HOLD: Pose = withPose(SIT, { lean: -5, bow: 0.02, tilt: -5, look: [0.85, 0.42], face: 0.56 });

export const body = poseTrack([
  [0, OPEN_CREATOR.pose],
  [5, OPEN_CREATOR.pose, 'soft'],
  [9, NOTICE, 'out'],
  [14, withPose(NOTICE, { tilt: -22, look: [0.2, -1], face: 0.2 }), 'inOut'],
  [20, FOLLOW, 'inOut'],
  [26, withPose(FOLLOW, { tilt: -20, face: -0.36 }), 'soft'],
  [28, TURN_BACK, 'snap'],
  [30, RISE, 'out'],
  [SYNC.sit, PLOP, 'in'],
  [35, SIT, 'over'],
  [SYNC.wonder, WONDER, 'inOut'],
  [48, WONDER2, 'soft'],
  [SYNC.share, SHARE, 'inOut'],
  [56, NOD, 'snap'],
  [SYNC.aim, SHARE, 'out'],
  [SYNC.reach, AIM, 'inOut'],
  [SYNC.place - 2, REACH, 'soft'],
  [SYNC.place, PRESS, 'out'],
  [SYNC.place + 2, PRESS, 'soft'],
  [88, LIFT_OFF, 'soft'],
  [98, HOLD, 'inOut'],
  [LEN, HOLD],
]);

/** Multiples (ghost limbs on fast moves) only where the drawing is fast: the turn, the rise, the plop. */
export const smearAt = (t: number) => t >= 24 && t <= 36;

/** How deeply it breathes in the hold (Mark carries the same breath on). */
export const HOLD_BREATH = 1.4;

/** The pose with its breath: never stiff while it sits and looks. */
export const bodyAt = (t: number): Pose => {
  const p = body(t);
  if (t < SYNC.sit + 4) return p;
  // a held breath through the reach and the touch, breathing again after
  const k = t < SYNC.aim ? 1.3 : t < SYNC.place + 4 ? 0.25 : HOLD_BREATH;
  return addPose(p, breathe(t), k);
};

const AWE: Expr = { ...EXPR.surprised, bang: 0, open: 0.45, size: 1.25, smile: 0.25 };
const FOCUS: Expr = { ...EXPR.neutral, eyes: 0.82, brow: 0.6, browY: 0.15, browTilt: 0.1, smile: 0.25, mouthW: 0.75 };

export const face = exprTrack(
  [
    [0, OPEN_CREATOR.expr],
    [6, OPEN_CREATOR.expr],
    [9, AWE],
    [20, { ...AWE, open: 0.6, size: 1.3, smile: 0.35 }],
    [27, { ...EXPR.grin, open: 0.3 }],
    [SYNC.sit, { ...EXPR.joy, open: 0.5 }],
    [36, { ...EXPR.neutral, smile: 0.45, size: 1.1 }],
    [SYNC.wonder, { ...EXPR.neutral, eyes: 1, size: 1.2, brow: 0.6, browY: 0.5, smile: 0.5 }],
    [SYNC.share, { ...EXPR.neutral, eyes: 1, size: 1.1, smile: 0.7, mouthW: 1.1 }],
    [56, { ...EXPR.content, smile: 0.9, mouthW: 1.2 }],
    [61, { ...EXPR.grin, open: 0.2, size: 1.05 }],
    [SYNC.aim + 2, { ...EXPR.think, eyes: 0.6, smile: 0.1 }],
    [SYNC.reach, FOCUS],
    [SYNC.place - 2, { ...FOCUS, smile: 0.15, mouthW: 0.6, browY: 0.25 }],
    [SYNC.place, { ...EXPR.surprised, bang: 0, open: 0.35, size: 1.35, smile: 0.4 }],
    [83, { ...EXPR.joy, open: 0.7 }],
    [96, { ...EXPR.content, smile: 0.85 }],
    [LEN, { ...EXPR.content, smile: 0.8 }],
  ],
  [46, 102, 116],
);

/* ------------------------------------------------------------- the machine */

/** Its origin (it faces left): Memory's mark, a rock back (anticipation), trundles in, overshoots, settles. */
export const machineX = (t: number) =>
  track(t, [
    [SYNC.roll, OPEN_MACHINE.x],
    [SYNC.roll + 2, OPEN_MACHINE.x + 7, 'out'],
    [36, MACHINE_SEAT - 7, 'inOut'],
    [40, MACHINE_SEAT, 'out'],
  ]);

/** Where it rests its stamp: on the floor in front of its treads (its elbow stays clear of its eye). */
const restAt = (x: number): Pt => [x - 210, -2];

/** Where its stamp's face is, world px: holding the phone up, lowering it, resting, a hand up for joy. */
export const reachAt = (t: number): Pt => {
  const x = machineX(t);
  const lowered: Pt = [OPEN_MACHINE.reach[0] + 22, -96];
  // a toast: its stamp raised up and forward, like a glass ("here's to…"), under the line
  const joy: Pt = [MACHINE_SEAT - 200, -188];
  if (t < 8) return OPEN_MACHINE.reach;
  if (t < 16) return lerpPt2(OPEN_MACHINE.reach, lowered, ramp(t, 8, 16, 'inOut'));
  if (t < 28) return lerpPt2(lowered, restAt(OPEN_MACHINE.x), ramp(t, 16, 28, 'inOut'));
  if (t < SYNC.glow) return restAt(x);
  if (t < 92) return lerpPt2(restAt(x), joy, ramp(t, SYNC.glow, 86, 'over'));
  return lerpPt2(joy, restAt(x), ramp(t, 92, 104, 'inOut'));
};
const lerpPt2 = (a: Pt, b: Pt, u: number): Pt => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];

/** The phone it filmed with: 0 on its stamp … 1 folded down into the stamp (put away) as it lowers it. */
export const phoneFoldAt = (t: number) => ramp(t, 8, 16, 'in');
/** The frame the phone snaps into the stamp. */
export const PHONE_IN = 16;

/** Memory's spark, floating by the creator's head as it performed (Memory.tsx: `sparkFloat`, on ones). */
export const SPARK = { r: 12, glow: 1.2, seed: 61 } as const;
/**
 * Where the spark is at frame f: floating by the head (Memory's float, its clock continued), then an arc
 * over into the machine's eye (`iris`, world px), shrinking into it. Null once it is in.
 */
export const sparkAt = (f: number, memF: number, head: Pt, iris: Pt): { at: Pt; r: number } | null => {
  if (f >= SYNC.remembered) return null;
  const float: Pt = [head[0] + 70 + 5 * Math.sin(memF * 0.11), head[1] - 70 + 5 * Math.sin(memF * 0.16)];
  const u = ramp(f, SYNC.spark, SYNC.remembered, 'inOut');
  const arcUp = 70 * Math.sin(u * Math.PI);
  return { at: [lerp(float[0], iris[0], u), lerp(float[1], iris[1], u) - arcUp], r: lerp(SPARK.r, 7, ramp(f, SYNC.remembered - 4, SYNC.remembered, 'in')) };
};

/** A keyed pair (each key's ease shapes the move into it). */
const track2 = (t: number, ks: Array<[number, number, number]>): [number, number] => [
  track(t, ks.map(([f, a]): [number, number, 'inOut'] => [f, a, 'inOut'])),
  track(t, ks.map(([f, , b]): [number, number, 'inOut'] => [f, b, 'inOut'])),
];

export type FriendState = {
  x: number;
  roll: number;
  reach: Pt;
  /** deg: + tips its top toward the creator (screen left), on its front tread */
  lean: number;
  squash: number;
  lift: number;
  /** screen terms: -1 is toward the creator */
  look: [number, number];
  smile: number;
  /** 0 open, 0.5 half, 1 shut, 2 shut in a smile */
  blink: number;
  /** its eye's glow (the memory in its lens) */
  glow: number;
};

/** The machine at drawing time t (its eye's glow on ones: pass the frame). */
export const machineAt = (t: number, frame = t): FriendState => {
  const x = machineX(t);
  // lean: Memory's gentle sway; startled back by the page; the roll's inertia (back as it goes, tipping
  // forward as it stops); a nod at the shared look; a wiggle of joy; then the sway again
  const sway = 1.6 * Math.sin((t + 92) / 13);
  const lean =
    t < SYNC.roll
      ? lerp(OPEN_MACHINE.lean, -3, ramp(t, 8, 14, 'out')) * (1 - ramp(t, 20, SYNC.roll, 'inOut'))
      : t < 44
        ? track(t, [
            [SYNC.roll, 0],
            [SYNC.roll + 2, 3, 'out'],
            [31, -5, 'inOut'],
            [37, 7, 'out'],
            [44, 0, 'over'],
          ])
        : t < SYNC.share
          ? sway * ramp(t, 44, 50, 'inOut')
          : t < 66
            ? 6 * Math.sin(((t - SYNC.share) / 12) * Math.PI) + sway * 0.3
            : t < SYNC.glow
              ? 2 * ramp(t, 66, SYNC.place, 'inOut')
              : t < 92
                ? 2 + 4 * Math.sin(((t - SYNC.glow) / 6) * Math.PI) * (1 - ramp(t, 86, 92))
                : lerp(2, sway, ramp(t, 92, 100, 'inOut'));
  const squash =
    (t >= 37 && t < 45 ? 0.07 * Math.sin(((t - 37) / 8) * Math.PI * 2) * (1 - (t - 37) / 8) : 0) +
    (t >= SYNC.glow - 2 && t < SYNC.glow ? 0.08 : 0) +
    (t >= SYNC.glow + 6 && t < SYNC.glow + 10 ? 0.1 * (1 - (t - SYNC.glow - 6) / 4) : 0);
  const lift = t >= SYNC.glow && t < SYNC.glow + 6 ? 14 * Math.sin(((t - SYNC.glow) / 6) * Math.PI) : 0;
  const look = track2(t, [
    [0, OPEN_MACHINE.look[0], OPEN_MACHINE.look[1]],
    [8, OPEN_MACHINE.look[0], OPEN_MACHINE.look[1]],
    // the page lifts behind it: it looks up, and follows the sheet over to the spine
    [12, -0.2, -1],
    [20, -0.9, -0.8],
    [26, -1, -0.3],
    [32, -1, 0],
    // the fresh page, up there
    [SYNC.wonder + 2, -0.3, -1],
    [50, -0.55, -0.9],
    // the shared look
    [SYNC.share + 1, -1, 0.12],
    // its friend's hand, the dot
    [SYNC.reach, -1, 0.55],
    [SYNC.place, -1, 0.62],
    [LEN, -1, 0.6],
  ]);
  // a happy squint (its eye shut in a smile) with the creator's; blinks for life
  const blink = t >= 56 && t < 62 ? 2 : (t >= 46 && t < 48) || (t >= 104 && t < 106) ? 1 : t === 44 || t === 48 || t === 102 || t === 106 ? 0.5 : 0;
  const pulse = (at: number, amp: number, decay: number) => (frame < at ? 0 : amp * Math.exp(-(frame - at - 3) * decay) * ramp(frame, at, at + 4, 'out'));
  const glow = 0.55 + pulse(SYNC.remembered, 0.8, 0.12) + pulse(SYNC.place, 1.1, 0.08);
  return { x, roll: ROLL_FROM - x, reach: reachAt(t), lean, squash, lift, look, smile: 1, blink, glow };
};

/* --------------------------------------------------------------------- type */

export const LINE = balance(supersOf('next')[0]);
/** The line, in the clear page space over the creator; its full stop lands with the idea. */
export const SUPER = { text: LINE, at: SYNC.words, x: 170, y: 150, size: 112, stopAt: SYNC.place } as const;
// Reading time (lib/read.ts): legible from its last word to the cut (Mark finishes its exit).
if (LEN - superReady(LINE, SUPER.at) < superHold(LINE)) throw new Error(`Next: "${LINE}" is legible for ${LEN - superReady(LINE, SUPER.at)} frames, needs ${superHold(LINE)}`);

/* ------------------------------------------------------------------- camera */

/** On the two of them and the gap between them, the line's clear space top left. */
export const KEY_CAM = { x: 98, y: -216, zoom: 1.9 } as const;
/** Where the camera ends (and Mark starts): a slow push toward the idea. */
export const END_CAM = { x: 76, y: -206, zoom: 1.98 } as const;

export const SHOTS: CamKey[] = [
  { f: 0, x: OPEN_CAM.x, y: OPEN_CAM.y, zoom: OPEN_CAM.zoom },
  // a breath back as the page lifts and goes over them (wide enough to see it go)
  { f: 15, x: 196, y: -340, zoom: 1.34, ease: 'inOut' },
  { f: SYNC.roll, x: 176, y: -318, zoom: 1.4, ease: 'linear' },
  // in on the two of them
  { f: 46, x: KEY_CAM.x, y: KEY_CAM.y, zoom: KEY_CAM.zoom, ease: 'inOut' },
  { f: LEN, x: END_CAM.x, y: END_CAM.y, zoom: END_CAM.zoom, ease: 'linear' },
];
