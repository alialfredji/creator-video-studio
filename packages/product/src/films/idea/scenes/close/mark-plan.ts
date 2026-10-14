import { readFrames } from '../../../../lib/read';
import { SCENES, sceneLen, supersOf } from '../../timeline';
import {
  type CamKey,
  type Pose,
  type Pt,
  EXPR,
  GRID,
  POSES,
  addPose,
  breathe,
  exprTrack,
  lerp,
  poseTrack,
  ramp,
  withPose,
} from '../../kit';
import { HANDOFF as NEXT, LEN as NEXT_LEN } from '../Next';
import { type FriendState } from './next-plan';
import { ARRIVE, NAME, URL } from './Lockup';
import { SEAT } from './world';

/**
 * Mark's plan: every moment, place and move, as data. Mark.tsx only draws it.
 *
 * The camera settles on the new idea and keeps going: it pulls back and up until the page is the end
 * card, the two friends small in its lower-left corner where they sit. The idea lifts off its grid dot
 * and rises into the mark's place, growing (it stays the same size on screen while the page recedes);
 * two more grid dots by it turn blue and join it, exactly the Mysocial mark (lib/Logo's geometry, laid
 * out in Lockup.tsx). The name, the tagline and mysocial.io are printed on the page beside and under it.
 */
export const LEN = sceneLen('mark');
export const FILM0 = SCENES.mark[0];

export const TAGLINE = supersOf('mark')[0];

/** Scene-relative frames of the key moments (for fitting the film to the music with lib/Warp). */
export const SYNC = {
  /** the idea gathers itself (anticipation) */
  gather: 0,
  /** it lifts off its grid dot and rises; the camera pulls back */
  rise: 4,
  /** a grid dot by it turns blue (the mark's top)… */
  join1: 12,
  /** …and another (bottom right) */
  join2: 14,
  /** the idea docks: the mark is whole */
  mark: 19,
  /** the camera has settled on the card */
  settled: 22,
  /** "Mysocial" prints beside the mark */
  name: 18,
  /** "Bring your AI. We bring the memory." under it */
  tagline: 19,
  /** mysocial.io */
  pill: 30,
  /** the friends turn to us and wave */
  wave: 26,
} as const;

/** The pill's spring (Mark.tsx) runs this many frames. */
export const PILL_SPRING = 12;
/** When each is fully in: a line arrives in ARRIVE frames; the pill when its spring has run. */
const IN = { name: SYNC.name + ARRIVE, tagline: SYNC.tagline + ARRIVE, pill: SYNC.pill + PILL_SPRING };
// Reading time, before the film's last frame: the name 45 frames, the tagline 65, the pill 45 (lib/read.ts).
const legible: Array<[string, number]> = [
  [NAME, LEN - IN.name],
  [TAGLINE, LEN - IN.tagline],
  [URL, LEN - IN.pill],
];
for (const [text, frames] of legible) if (frames < readFrames(text)) throw new Error(`Mark: "${text}" is legible for ${frames} frames, needs ${readFrames(text)}`);

/* ------------------------------------------------------------------ camera */

/** The card's zoom: the friends small in the corner, the grid a fine texture. */
export const CARD_ZOOM = 0.72;
/** The card's camera: the friends' far edge (the creator's back) near the left edge, the floor low. */
export const CARD_CAM = {
  x: SEAT[0] - 46 + (960 - 92) / CARD_ZOOM,
  y: 0 + (540 - 984) / CARD_ZOOM,
  zoom: CARD_ZOOM,
  rot: 0,
} as const;

/** The pull-back: an S (accelerate out of Next's slow push, decelerate into the card), then the card's own slow push. */
const MID = 0.62;
export const SHOTS: CamKey[] = [
  { f: 0, x: NEXT.cam.x, y: NEXT.cam.y, zoom: NEXT.cam.zoom },
  {
    f: 12,
    x: lerp(NEXT.cam.x, CARD_CAM.x, MID),
    y: lerp(NEXT.cam.y, CARD_CAM.y, MID),
    zoom: Math.exp(lerp(Math.log(NEXT.cam.zoom), Math.log(CARD_ZOOM), 0.72)),
    ease: 'in',
  },
  { f: SYNC.settled, x: CARD_CAM.x, y: CARD_CAM.y, zoom: CARD_ZOOM, ease: 'out' },
  { f: LEN, x: CARD_CAM.x + 3, y: CARD_CAM.y - 2, zoom: CARD_ZOOM * 1.018, ease: 'linear' },
];

/* --------------------------------------------------------------- the dots */

/** The idea becomes the mark's bottom-left dot (LOGO_DOTS index 0); the other two join it from the grid. */
export const FLYER = 0;
export const JOINERS: Array<{ i: number; at: number }> = [
  { i: 1, at: SYNC.join1 },
  { i: 2, at: SYNC.join2 },
];

/** The nearest grid dot to a world point (where a joining dot is born). */
export const gridNear = (p: Pt): [number, number] => [Math.round(p[0] / GRID), Math.round(p[1] / GRID)];

/**
 * The idea's flight, on SCREEN: from its grid dot (`from`, on the page as it recedes) to its place in
 * the mark (`to`, on the page as it arrives), both given projected with this frame's camera, so it leaves
 * its spot on the paper and docks on the paper with no jump; between them it floats along a gentle arc.
 * It gathers first (a squat). `u` 0 → 1 over rise → mark.
 */
export const flightAt = (f: number, from: Pt, to: Pt): { at: Pt; u: number; squat: number } => {
  const squat = f < SYNC.rise ? Math.sin((f / SYNC.rise) * Math.PI) * 0.3 : 0;
  const u = ramp(f, SYNC.rise, SYNC.mark, 'linear');
  const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  // it bows to the left of its path: up through the gap between them first, then over (clear of the
  // machine's shoulder)
  const arc = -40 * Math.sin(u * Math.PI);
  const at: Pt = [from[0] + dx * e + (-dy / len) * arc, from[1] + dy * e + (dx / len) * arc];
  return { at, u, squat };
};

/* ------------------------------------------------------------ the friends */

const SIT: Pose = withPose(POSES.sit, { face: 0.55 });
/** watching the idea rise off the page */
const WATCH: Pose = withPose(SIT, { lean: -6, bow: 0.02, tilt: -22, look: [0.55, -1], face: 0.5 });
const WATCH2: Pose = withPose(SIT, { lean: -4, tilt: -16, look: [0.85, -0.85], face: 0.52 });
/** to us: nearly front-on */
const TO_US: Pose = withPose(SIT, { lean: -2, tilt: -3, look: [0, 0.1], face: 0.14 });
/** a wave: the upper arm up and out, the forearm swinging beside its head (under ~135°, so the head
 *  never hides the hand); t in drawing frames */
const waveAt = (t: number): Pose => {
  const s = Math.sin(((t - SYNC.wave) / 7) * Math.PI);
  return withPose(TO_US, { armF: [116, 20 + 24 * s], tilt: -3 + 2 * s, grip: 0 });
};

export const body = poseTrack([
  [0, NEXT.creator.base],
  [6, WATCH, 'out'],
  [14, WATCH2, 'inOut'],
  [22, WATCH2, 'soft'],
  [SYNC.wave - 1, TO_US, 'inOut'],
  [SYNC.wave + 3, waveAt, 'out'],
  [62, waveAt, 'linear'],
  [70, withPose(TO_US, { armF: [20, 14] }), 'inOut'],
  [LEN, withPose(TO_US, { armF: [20, 14] })],
]);

/** Next's breath carries on (its clock continued), so the first drawing is Next's next one. */
export const bodyAt = (t: number): Pose => addPose(body(t), breathe(t + NEXT_LEN), NEXT.creator.breath);

export const face = exprTrack(
  [
    [0, NEXT.creator.expr],
    [6, { ...EXPR.neutral, eyes: 1, size: 1.25, brow: 0.7, browY: 0.6, smile: 0.4, open: 0.2 }],
    [SYNC.mark, { ...EXPR.surprised, bang: 0, open: 0.5, size: 1.3, smile: 0.5 }],
    [SYNC.mark + 4, EXPR.joy],
    [SYNC.wave, { ...EXPR.joy, open: 0.6 }],
    [56, { ...EXPR.grin, open: 0.35 }],
    [LEN, { ...EXPR.content, smile: 0.85 }],
  ],
  [40, 74],
);

/** The machine: looks up after the idea, then at us, and waves its stamp. */
export const machineAt = (t: number): FriendState => {
  const m0 = NEXT.machine;
  const x = m0.x;
  const sway = 1.6 * Math.sin((t + 92 + NEXT_LEN) / 13);
  const waving = t >= SYNC.wave + 2 && t < 66;
  const w = Math.sin(((t - SYNC.wave - 2) / 6) * Math.PI);
  const up: Pt = [x - 150 + (waving ? 34 * w : 0), -330];
  const reach: Pt =
    t < SYNC.wave
      ? m0.reach
      : t < SYNC.wave + 4
        ? [lerp(m0.reach[0], up[0], ramp(t, SYNC.wave, SYNC.wave + 4, 'out')), lerp(m0.reach[1], up[1], ramp(t, SYNC.wave, SYNC.wave + 4, 'out'))]
        : t < 66
          ? up
          : [lerp(up[0], m0.reach[0], ramp(t, 66, 76, 'inOut')), lerp(up[1], m0.reach[1], ramp(t, 66, 76, 'inOut'))];
  const look: [number, number] =
    t < 4 ? m0.look : t < SYNC.wave ? [lerp(-0.6, 0.5, ramp(t, 4, 18, 'inOut')), -1] : [lerp(0.5, 0, ramp(t, SYNC.wave, SYNC.wave + 4)), lerp(-1, 0.1, ramp(t, SYNC.wave, SYNC.wave + 4))];
  const lean = t < 6 ? lerp(m0.lean, -3, ramp(t, 0, 6, 'out')) : t < SYNC.wave ? -3 : sway;
  const hop = t >= SYNC.mark && t < SYNC.mark + 6 ? Math.sin(((t - SYNC.mark) / 6) * Math.PI) : 0;
  const blink = t >= 36 && t < 42 ? 2 : (t >= 58 && t < 60) || (t >= 80 && t < 82) ? 1 : 0;
  return { x, roll: m0.roll, reach, lean, squash: hop > 0 ? -0.05 * hop : 0, lift: 10 * hop, look, smile: 1, blink, glow: 0.55 + 0.6 * Math.exp(-Math.max(0, t - SYNC.mark) * 0.1) * (t >= SYNC.mark ? 1 : 0) };
};
