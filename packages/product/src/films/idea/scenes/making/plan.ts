import { SCENES, sceneLen, supersOf } from '../../timeline';
import { LAND_X, LEN as BRAINSTORM_LEN, SHOTS as BRAINSTORM_SHOTS, bodyAt as brainstormBody } from '../brainstorm/plan';
import {
  type CamKey,
  type Pose,
  type Pt,
  EXPR,
  POSES,
  SCRIBBLE,
  addPose,
  armTo,
  chinOf,
  creatorJoints,
  doodlePenAt,
  exprTrack,
  jointsOf,
  lerpPt,
  micPaths,
  place,
  camera,
  poseTrack,
  ramp,
  settleOf,
  superHold,
  superReady,
  withPose,
} from '../../kit';
import { type CardSpec, CARD, ROW_A, ROW_B, pageLayout } from './page';

/**
 * Making's plan (scene 3, 180 frames): the creator turns the idea into things, each thing into a post on
 * the page, and the page fills with people moved by them. A riffle of pages is a career. Every moment,
 * place and move is data here; Making.tsx draws it.
 */
export const LEN = sceneLen('making');
export const FILM0 = SCENES.making[0];

export const SYNC = {
  /** it brings the spark down and looks at it */
  look: 4,
  /** pulls it: the dot stretches into a phone */
  stretch: 12,
  /** the phone is made (ink over the blue; the idea stays as its record light) */
  phone: 24,
  /** films itself: selfie, a wave, a grin */
  film: 28,
  /** the phone turns into a post card, which flies onto the page… */
  card1: 41,
  /** …and is pinned; its audience pops up */
  pin1: 46,
  /** the idea at its fingertip draws a mic in the air */
  mic: 49,
  /** sings into it */
  sing: 60,
  /** the mic becomes a card, pinned */
  card2: 70,
  pin2: 74,
  /** writes, the idea glowing at the pencil's tip */
  write: 77,
  /** the writing is pinned up high */
  card3: 89,
  pin3: 93,
  /** the idea zips across the page leaving posts everywhere */
  fill: 96,
  fillEnd: 117,
  /** the pages riffle: a career */
  riffle: 118,
  /** the last page, full: the creator among its posts */
  page: 139,
} as const;

/* ------------------------------------------------------------------ places */

/** Where the creator stands for the whole scene (Brainstorm's landing spot). */
export const HOME: Pt = [LAND_X, 0];
/** The three things it makes become these cards (slots in the page's grid). */
export const C1: Pt = [470, ROW_B];
export const C2: Pt = [680, ROW_B];
export const C3: Pt = [450, ROW_A];
/** where the mic is drawn in the air, and the card it writes on */
export const MIC_AT: Pt = [HOME[0] + 76, -206];
export const MIC_SIZE = 0.92;
export const WRITE_AT: Pt = [HOME[0] + 132, -190];

/* --------------------------------------------------------------- the pages */

const firstCards: CardSpec[] = (() => {
  const make = (p: Pt, kind: CardSpec['kind'], at: number, seed: string, rot: number, reacts: CardSpec['audience'][number]['react'][]): CardSpec => {
    const c = { x: p[0], y: p[1], w: CARD.w, h: CARD.h, rot, kind, seed, at };
    const top = p[1] - CARD.h / 2;
    return {
      ...c,
      audience: reacts.map((react, i) => ({
        x: p[0] - CARD.w * 0.26 + i * CARD.w * 0.5,
        y: top + 45,
        react,
        since: at + 3 + i * 3,
        face: i === 0 ? 0.45 : -0.4,
        hair: (i * 2 + seed.length) % 5,
        seed: `${seed}a${i}`,
      })),
    };
  };
  return [
    make(C1, 'video', SYNC.pin1, 'mk1', 3, ['heartHands', 'cheer']),
    make(C2, 'face', SYNC.pin2, 'mk2', -4, ['laugh', 'clap']),
    make(C3, 'text', SYNC.pin3, 'mk3', 2, ['tear', 'heart']),
  ];
})();

/**
 * Page one: the three it made, then the frenzy fills the rest: row B to the right of what it made, then
 * all of row A (over the pile too), visited by the idea in that order: along the bottom to the right,
 * back along the top to the left.
 */
const fillCards: CardSpec[] = (() => {
  const rowB = pageLayout('fillB', { xA: [], xB: [890, 1100, 1310, 1520, 1730] }).sort((a, b) => a.x - b.x);
  const rowA = pageLayout('fillA', { xA: [-390, -180, 30, 240, 660, 870, 1080, 1290, 1500, 1710], xB: [] }).sort((a, b) => b.x - a.x);
  const order = [...rowB, ...rowA];
  const n = order.length;
  return order.map((c, i) => {
    const at = SYNC.fill + 2 + (i * (SYNC.fillEnd - SYNC.fill - 4)) / Math.max(1, n - 1);
    return { ...c, at, audience: c.audience.map((a, k) => ({ ...a, since: at + 3 + k * 2 })) };
  });
})();

export const PAGE1: CardSpec[] = [...firstCards, ...fillCards];

/** The riffle's pages (a career), already full. */
export const RIFFLE: CardSpec[][] = ['r1', 'r2', 'r3'].map((s) => pageLayout(s, { at: -40, keepClear: [[90, 440]] }));

/** When the ovation starts, and how fast it ripples out from the creator (frames per px). */
export const OVATION = { at: 146, perPx: 1 / 90 } as const;

/**
 * The last page: full of posts and people, a clear spot on the floor for the creator; a standing
 * ovation ripples out from the creator across the page (everyone switches to cheering). Scene 4 starts
 * here.
 */
export const FINAL: CardSpec[] = pageLayout('career', { at: -40, keepClear: [[90, 440]] }).map((c) => ({
  ...c,
  audience: c.audience.map((a) => ({ ...a, then: { react: 'cheer' as const, since: OVATION.at + Math.hypot(a.x - LAND_X, a.y + 150) * OVATION.perPx } })),
}));

/* ---------------------------------------------------------------- the idea */

/** The idea's path while it zips over the page leaving cards (world px at drawing time t). */
export const zipAt = (t: number): Pt => {
  const pts = fillCards;
  if (t <= pts[0].at - 2) return lerpPt(handFAt(SYNC.fill), [pts[0].x, pts[0].y], Math.max(0, (t - SYNC.fill) / 2));
  for (let i = 0; i < pts.length - 1; i++) {
    if (t < pts[i + 1].at) {
      const u = (t - pts[i].at) / (pts[i + 1].at - pts[i].at);
      return lerpPt([pts[i].x, pts[i].y], [pts[i + 1].x, pts[i + 1].y], Math.max(0, Math.min(1, u)));
    }
  }
  const last = pts[pts.length - 1];
  return [last.x, last.y];
};

/* ---------------------------------------------------------------- the body */

const START: Pose = brainstormBody(BRAINSTORM_LEN - 1);

/** Put a hand on a WORLD point (the rig stands at HOME, unsquashed). */
const handTo = (p: Pose, side: 'F' | 'B', world: Pt, bend: 1 | -1 = 1): Pose => {
  const j = jointsOf(p);
  const { dy } = settleOf(p, j);
  return armTo(p, side, [world[0] - HOME[0], world[1] - HOME[1] - dy], bend);
};
const handsTo = (p: Pose, world: Pt, spread = 10): Pose => handTo(handTo(p, 'F', [world[0] + spread / 2, world[1]], 1), 'B', [world[0] - spread / 2, world[1] + 2], -1);

const STAND: Pose = withPose(POSES.stand, { face: 0.5 });
const CUP: Pose = handsTo(withPose(STAND, { tilt: 14, lean: 6, bow: 0.1, look: [0.5, 0.8] }), [HOME[0] + 46, -152], 8);
/** the stretch: one hand up, one down, the idea pulled long between them */
export const PULL_TOP: Pt = [HOME[0] + 92, -224];
export const PULL_BOT: Pt = [HOME[0] + 88, -78];
const PULL: Pose = handTo(handTo(withPose(STAND, { tilt: 4, lean: 2, look: [0.6, 0.1] }), 'F', PULL_TOP, -1), 'B', PULL_BOT, 1);
/** the selfie: phone up and ahead, a wave with the other hand */
export const SELFIE_HAND: Pt = [HOME[0] + 98, -246];
const selfie = (t: number): Pose => {
  const base = handTo(withPose(STAND, { lean: -6, tilt: -6, face: 0.62, look: [0.7, -0.2] }), 'F', SELFIE_HAND, -1);
  const wave = Math.sin((t - SYNC.film) * 0.9) * 22;
  return withPose(base, { armB: [-128 + wave, -34 - wave * 0.6], squash: 0.02 * Math.sin((t - SYNC.film) * 0.9) });
};
const SLAP: Pose = handTo(withPose(STAND, { lean: 14, bow: 0.1, tilt: 6, look: [0.8, 0.3] }), 'F', [HOME[0] + 150, -168], 1);
/** drawing the mic in the air: the hand rides the pen */
const MIC_PATHS = micPaths(MIC_AT[0], MIC_AT[1], MIC_SIZE);
export const micDrawAt = (t: number) => ramp(t, SYNC.mic, SYNC.sing - 2, 'inOut');
export const micPen = (t: number): Pt => doodlePenAt(MIC_PATHS, micDrawAt(t), 0.1);
const drawMic = (t: number): Pose => handTo(withPose(STAND, { lean: 4, tilt: 8, look: [0.6, 0.4], face: 0.55 }), 'F', micPen(t), 1);
/** singing: the mic at its mouth, the other arm out, head back, a bob */
const singBody: Pose = withPose(STAND, { lean: -10, bow: -0.15, tilt: -14, face: 0.45 });
export const SING_MIC = (() => {
  const chin = chinOf(singBody);
  return { head: [HOME[0] + chin[0] + 44, chin[1] - 4] as Pt, rot: -30 };
})();
/** its hand on the mic's handle, a little below the band */
const singHand: Pt = place([[0, 74 * MIC_SIZE]], SING_MIC.head, SING_MIC.rot)[0];
const sing = (t: number): Pose => {
  const p = handTo(singBody, 'F', singHand, 1);
  const bob = Math.sin((t - SYNC.sing) * 0.7);
  return addPose(withPose(p, { armB: [-108 + bob * 10, -26] }), { squash: 0.03 * bob, tilt: 3 * bob });
};
/** writing: the card in one hand, the pencil in the other riding the lines */
export const WRITE_LINES = SCRIBBLE.textLines(WRITE_AT[0] - 40, WRITE_AT[1] - 30, 82, 4, 20, 'wr');
export const writeDrawAt = (t: number) => ramp(t, SYNC.write + 1, SYNC.card3 - 1, 'linear');
export const writePen = (t: number): Pt => doodlePenAt(WRITE_LINES, writeDrawAt(t), 0.25);
const write = (t: number): Pose => {
  const pen = writePen(t);
  const grip: Pt = [pen[0] + 24, pen[1] - 42];
  return handTo(handTo(withPose(STAND, { lean: 10, bow: 0.15, tilt: 14, look: [0.5, 0.7] }), 'B', [WRITE_AT[0] - 52, WRITE_AT[1] + 30], 1), 'F', grip, 1);
};
const TOSS_UP: Pose = handTo(withPose(STAND, { lean: -6, tilt: -12, look: [0.6, -0.8] }), 'F', [HOME[0] + 120, -300], -1);
/** conducting the frenzy: arms up and waving, a bounce */
const conduct = (t: number): Pose => {
  const w = Math.sin((t - SYNC.fill) * 0.8);
  return withPose(POSES.celebrate, { armF: [128 + 18 * w, 10], armB: [-128 + 18 * w, -10], squash: -0.03 * Math.abs(w), face: 0.4, tilt: -6 });
};
/** on the last page: proud, the idea held at its chest, a hand on its hip */
export const PROUD: Pose = handTo(withPose(POSES.akimbo, { face: 0.45, tilt: -4, look: [0.4, -0.1] }), 'F', [HOME[0] + 52, -172], 1);
/** the bow to its audience: [start, bowed, back up] */
const OVATION_BOW = [150, 156, 166] as const;
const BOW: Pose = handTo(withPose(POSES.akimbo, { face: 0.5, lean: 34, bow: 0.3, tilt: 18, look: [0.3, 0.8] }), 'F', [HOME[0] + 70, -120], 1);

export const body = poseTrack([
  [0, START],
  [SYNC.look + 4, CUP, 'inOut'],
  [SYNC.stretch, CUP, 'soft'],
  [SYNC.stretch + 8, PULL, 'over'],
  [SYNC.phone + 2, handTo(PULL, 'B', [HOME[0] + 60, -150], 1), 'out'],
  [SYNC.film, selfie, 'over'],
  [SYNC.card1 - 2, selfie, 'linear'],
  [SYNC.card1 + 1, SLAP, 'snap'],
  [SYNC.mic, drawMic, 'out'],
  [SYNC.sing - 2, drawMic, 'linear'],
  [SYNC.sing, sing, 'snap'],
  [SYNC.card2 - 1, sing, 'linear'],
  [SYNC.card2 + 1, SLAP, 'snap'],
  [SYNC.write, write, 'out'],
  [SYNC.card3 - 1, write, 'linear'],
  [SYNC.card3 + 1, TOSS_UP, 'snap'],
  [SYNC.fill, conduct, 'out'],
  [SYNC.riffle, conduct, 'linear'],
  [SYNC.riffle + 6, PROUD, 'inOut'],
  // the ovation: a small, pleased bow, and back up
  [OVATION_BOW[0], PROUD, 'linear'],
  [OVATION_BOW[1], BOW, 'inOut'],
  [OVATION_BOW[1] + 4, BOW, 'linear'],
  [OVATION_BOW[2], PROUD, 'over'],
  [LEN, PROUD],
]);

/** The creator's front hand (world) at drawing time t. */
export const handFAt = (t: number): Pt => creatorJoints(body(t), { x: HOME[0], y: HOME[1] }).handF;

export const face = exprTrack(
  [
    [0, EXPR.joy],
    [SYNC.look + 2, { ...EXPR.grin, open: 0.2, size: 1.1 }],
    [SYNC.stretch, { ...EXPR.determined, smile: 0.4 }],
    [SYNC.phone, { ...EXPR.surprised, bang: 0, open: 0.4 }],
    [SYNC.film, { ...EXPR.grin, open: 0.55 }],
    [SYNC.card1, EXPR.joy],
    [SYNC.mic + 2, { ...EXPR.think, eyes: 0.8, smile: 0.4, mouthX: 0.3 }],
    [SYNC.sing, { ...EXPR.joy, open: 1, mouthW: 1.1 }],
    [SYNC.card2, EXPR.joy],
    [SYNC.write + 2, { ...EXPR.determined, smile: 0.3, mouthX: 0.6, wave: 0 }],
    [SYNC.card3, EXPR.grin],
    [SYNC.fill, EXPR.joy],
    [SYNC.riffle + 6, { ...EXPR.content, smile: 0.8 }],
    [SYNC.page + 6, { ...EXPR.grin, open: 0.25 }],
    [OVATION_BOW[1], { ...EXPR.content, smile: 0.9 }],
    [OVATION_BOW[2], { ...EXPR.joy, open: 0.6 }],
  ],
  [34, 84, 144, 174],
);

/* --------------------------------------------------------------------- type */

export const LINE = supersOf('making')[0];
export const SUPER = { text: LINE, at: SYNC.fill + 2, x: 170, y: 148, size: 100, out: 172 } as const;
if (SUPER.out - superReady(LINE, SUPER.at) < superHold(LINE)) throw new Error(`Making: "${LINE}" is legible for ${SUPER.out - superReady(LINE, SUPER.at)} frames, needs ${superHold(LINE)}`);

/* ------------------------------------------------------------------ camera */

/** The wide page: every card, its audience, the creator; the top band is kept clear for the line. */
export const PAGE_CAM = { x: 680, y: -404, zoom: 0.8 } as const;
/** Where the camera ends: scene 4 starts here (its machine slides onto this page). Closer than the reveal, so its people read. */
export const END_CAM = { x: 600, y: -372, zoom: 0.98 } as const;

/** Brainstorm's last framing (its keys at its last frame, without the float: camera() adds that). */
const FROM = camera(BRAINSTORM_LEN, BRAINSTORM_SHOTS, 0);

export const SHOTS: CamKey[] = [
  // Brainstorm's last framing, then in close on the creator and the idea in its hands
  { f: 0, x: FROM.x, y: FROM.y, zoom: FROM.zoom },
  { f: SYNC.look + 6, x: HOME[0] + 150, y: -226, zoom: 1.84, ease: 'inOut' },
  { f: SYNC.film + 8, x: HOME[0] + 168, y: -232, zoom: 1.9, ease: 'linear' },
  // the first card lands on the page beside it
  { f: SYNC.pin1 + 2, x: HOME[0] + 236, y: -220, zoom: 1.66, ease: 'inOut' },
  // the mic, close again
  { f: SYNC.sing, x: HOME[0] + 170, y: -230, zoom: 1.86, ease: 'inOut' },
  { f: SYNC.pin2 + 2, x: HOME[0] + 300, y: -226, zoom: 1.6, ease: 'inOut' },
  // writing; the card goes up high
  { f: SYNC.write + 6, x: HOME[0] + 170, y: -236, zoom: 1.86, ease: 'inOut' },
  { f: SYNC.pin3 + 1, x: HOME[0] + 200, y: -300, zoom: 1.5, ease: 'inOut' },
  // the reveal: the page fills
  { f: SYNC.fillEnd, x: PAGE_CAM.x, y: PAGE_CAM.y, zoom: PAGE_CAM.zoom, ease: 'inOut' },
  { f: SYNC.page, x: PAGE_CAM.x + 4, y: PAGE_CAM.y - 2, zoom: PAGE_CAM.zoom * 1.01, ease: 'linear' },
  { f: LEN, x: END_CAM.x, y: END_CAM.y, zoom: END_CAM.zoom, ease: 'inOut' },
];

export { ROW_A, ROW_B };
