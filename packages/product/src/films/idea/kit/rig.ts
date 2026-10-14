import { type Pt, lerp, rad } from './geom';
import { type EaseFn, type EaseName, EASE, easeOf } from './time';

/**
 * THE RIG: a stick figure as numbers, so poses blend smoothly and overshoot naturally.
 *
 * Conventions (degrees, the figure upright):
 * - Limb angles are measured from straight DOWN; positive swings the limb toward SCREEN RIGHT. An arm at
 *   +90 points right, at 180 straight up, at -90 left. The second number of a limb is its bend at the
 *   elbow or knee, added to the first (a forearm's own direction is upper + bend).
 * - `lean` tips the torso, `rot` turns the whole body about the hip, `tilt` turns the head on the neck:
 *   positive moves the top toward screen right (clockwise on screen). `rot` 180 is a headstand, 90 lies
 *   down head-right, 270 head-left.
 * - Poses in the library face RIGHT (`face` > 0). `mirror(pose)` faces it left; blending a pose into its
 *   mirror is a natural turn (limbs swing through, the face slides across the head).
 * - `plant` 1 drops the figure so its lowest point rests on the ground line (the rig's y): sitting, lying
 *   and headstands land on the page without hand-tuned hip heights. 0 lets `hy` place the hip freely
 *   (a jump: move the rig's y along the arc instead and keep plant 1 to mean "feet at y").
 * - `squash` > 0 squashes (shorter, wider), < 0 stretches; volume roughly kept, pivot on the ground.
 */
export type Limb = [number, number];

export type Pose = {
  /** hip position relative to the rig origin (only meaningful as plant → 0; x always counts) */
  hx: number;
  hy: number;
  /** whole-body rotation about the hip, deg (+ clockwise) */
  rot: number;
  /** torso tip, deg (+ top toward screen right) */
  lean: number;
  /** spine curve: + hunches (bulges back, for a right-facing figure), - arches */
  bow: number;
  /** head on the neck, deg (+ clockwise) */
  tilt: number;
  /** F = near/front limb, B = far/back limb */
  armF: Limb;
  armB: Limb;
  legF: Limb;
  legB: Limb;
  /** -1 profile left … 0 front … 1 profile right (where the face sits on the head) */
  face: number;
  /** gaze, -1..1 in the head's own frame (+x toward the face side, +y down) */
  look: [number, number];
  plant: number;
  squash: number;
  /** hands: 0 open loops, 1 closed (holding, fists) */
  grip: number;
};

/** Body proportions (rig px at scale 1). The creator stands ~300 px to the top of its cap. */
export type Build = {
  thigh: number;
  shin: number;
  foot: number;
  torso: number;
  neck: number;
  headR: number;
  upper: number;
  fore: number;
  handR: number;
  /** where the arms attach, as a fraction of the torso from the hip */
  shoulder: number;
};

export const CREATOR_BUILD: Build = { thigh: 58, shin: 56, foot: 15, torso: 94, neck: 8, headR: 41, upper: 50, fore: 46, handR: 7.5, shoulder: 0.84 };

/** The joints of a posed figure in rig px (origin on the ground under the figure, y down), before plant and squash. */
export type Joints = {
  hip: Pt;
  ctrl: Pt;
  neck: Pt;
  shoulder: Pt;
  head: Pt;
  /** total head rotation, deg clockwise */
  headAng: number;
  elbowF: Pt;
  wristF: Pt;
  handF: Pt;
  elbowB: Pt;
  wristB: Pt;
  handB: Pt;
  kneeF: Pt;
  ankleF: Pt;
  toeF: Pt;
  kneeB: Pt;
  ankleB: Pt;
  toeB: Pt;
};

const dirv = (deg: number): Pt => [Math.sin(rad(deg)), Math.cos(rad(deg))];
/** rotate clockwise on screen */
const R = (v: Pt, deg: number): Pt => {
  const a = rad(deg);
  return [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
};
const plus = (a: Pt, v: Pt, k: number): Pt => [a[0] + v[0] * k, a[1] + v[1] * k];

/** Toe direction per leg from the facing: both toward the face in profile, splayed and short in front view. */
const footFor = (face: number, front: boolean) => {
  const s = Math.max(-1, Math.min(1, (face + (front ? 0.18 : -0.18)) * 4));
  return { ang: 90 * Math.sign(s || (front ? 1 : -1)), k: 0.35 + 0.65 * Math.abs(s) };
};

/** Forward kinematics. */
export const jointsOf = (p: Pose, b: Build = CREATOR_BUILD): Joints => {
  const hip: Pt = [p.hx, p.hy];
  const torsoDir = R([0, -1], p.rot + p.lean);
  const neck = plus(hip, torsoDir, b.torso);
  const back = R([-1, 0], p.rot + p.lean);
  const mid: Pt = [(hip[0] + neck[0]) / 2, (hip[1] + neck[1]) / 2];
  const ctrl = plus(mid, back, p.bow * b.torso * 0.32);
  const t = b.shoulder;
  const shoulder: Pt = [
    (1 - t) * (1 - t) * hip[0] + 2 * t * (1 - t) * ctrl[0] + t * t * neck[0],
    (1 - t) * (1 - t) * hip[1] + 2 * t * (1 - t) * ctrl[1] + t * t * neck[1],
  ];
  const headAng = p.rot + p.lean + p.tilt;
  const head = plus(neck, R([0, -1], headAng), b.neck + b.headR);
  const arm = (l: Limb) => {
    const u = R(dirv(l[0]), p.rot);
    const f = R(dirv(l[0] + l[1]), p.rot);
    const elbow = plus(shoulder, u, b.upper);
    const wrist = plus(elbow, f, b.fore);
    const hand = plus(wrist, f, b.handR * 0.92);
    return { elbow, wrist, hand };
  };
  const leg = (l: Limb, front: boolean) => {
    const u = R(dirv(l[0]), p.rot);
    const s = R(dirv(l[0] + l[1]), p.rot);
    const knee = plus(hip, u, b.thigh);
    const ankle = plus(knee, s, b.shin);
    const ft = footFor(p.face, front);
    const toe = plus(ankle, R(dirv(l[0] + l[1] + ft.ang), p.rot), b.foot * ft.k);
    return { knee, ankle, toe };
  };
  const aF = arm(p.armF);
  const aB = arm(p.armB);
  const lF = leg(p.legF, true);
  const lB = leg(p.legB, false);
  return {
    hip,
    ctrl,
    neck,
    shoulder,
    head,
    headAng,
    elbowF: aF.elbow,
    wristF: aF.wrist,
    handF: aF.hand,
    elbowB: aB.elbow,
    wristB: aB.wrist,
    handB: aB.hand,
    kneeF: lF.knee,
    ankleF: lF.ankle,
    toeF: lF.toe,
    kneeB: lB.knee,
    ankleB: lB.ankle,
    toeB: lB.toe,
  };
};

/** The lowest point of a posed figure (rig px), with `pad` for the line's half-width. */
export const lowestY = (j: Joints, b: Build = CREATOR_BUILD, pad = 4.5): number =>
  Math.max(
    j.toeF[1],
    j.toeB[1],
    j.ankleF[1],
    j.ankleB[1],
    j.kneeF[1],
    j.kneeB[1],
    j.hip[1] + 2,
    j.ctrl[1],
    j.neck[1],
    j.elbowF[1],
    j.elbowB[1],
    j.handF[1] + b.handR,
    j.handB[1] + b.handR,
    j.head[1] + b.headR,
  ) + pad;

/**
 * Squash and plant applied to a rig point: returns a function mapping pre-plant rig px → final rig px.
 * The pivot is the ground under the hip (planted) or the hip (free).
 */
export const settleOf = (p: Pose, j: Joints, b: Build = CREATOR_BUILD, pad = 4.5) => {
  const dy = -lowestY(j, b, pad) * p.plant;
  const sq = Math.max(-0.6, Math.min(0.6, p.squash));
  const sy = 1 - sq;
  const sx = 1 + sq * 0.6;
  const pivot: Pt = [j.hip[0], lerp(j.hip[1] + dy, 0, p.plant)];
  const map = (q: Pt): Pt => [pivot[0] + (q[0] - pivot[0]) * sx, pivot[1] + (q[1] + dy - pivot[1]) * sy];
  return { map, sx, sy, dy };
};

/** Every joint after plant and squash, in WORLD px for a rig at (x, y) × scale: hands, head, feet… */
export const posedJoints = (p: Pose, at: { x: number; y: number; scale?: number }, b: Build = CREATOR_BUILD): Joints & { headR: [number, number] } => {
  const j = jointsOf(p, b);
  const s = at.scale ?? 1;
  const { map, sx, sy } = settleOf(p, j, b, 4.5 / s);
  const w = (q: Pt): Pt => {
    const m = map(q);
    return [at.x + m[0] * s, at.y + m[1] * s];
  };
  const out = {} as Joints & { headR: [number, number] };
  for (const k of Object.keys(j) as Array<keyof Joints>) {
    if (k === 'headAng') out.headAng = j.headAng;
    else (out as Record<string, unknown>)[k] = w(j[k] as Pt);
  }
  out.headR = [b.headR * sx * s, b.headR * sy * s];
  return out;
};

/* ------------------------------------------------------------- blending */

const lerpLimb = (a: Limb, b: Limb, u: number): Limb => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];

/** Blend two poses (u 0 → a, 1 → b; u may overshoot past 1 for follow-through). */
export const blendPose = (a: Pose, b: Pose, u: number): Pose => ({
  hx: lerp(a.hx, b.hx, u),
  hy: lerp(a.hy, b.hy, u),
  rot: lerp(a.rot, b.rot, u),
  lean: lerp(a.lean, b.lean, u),
  bow: lerp(a.bow, b.bow, u),
  tilt: lerp(a.tilt, b.tilt, u),
  armF: lerpLimb(a.armF, b.armF, u),
  armB: lerpLimb(a.armB, b.armB, u),
  legF: lerpLimb(a.legF, b.legF, u),
  legB: lerpLimb(a.legB, b.legB, u),
  face: lerp(a.face, b.face, u),
  look: [lerp(a.look[0], b.look[0], u), lerp(a.look[1], b.look[1], u)],
  plant: Math.max(0, Math.min(1, lerp(a.plant, b.plant, u))),
  squash: lerp(a.squash, b.squash, u),
  grip: Math.max(0, Math.min(1, lerp(a.grip, b.grip, u))),
});

/** Add a partial pose on top (offsets: angles add, squash adds…): breathing, a head bob, a shiver. */
export const addPose = (p: Pose, d: Partial<Pose>, k = 1): Pose => {
  const L = (a: Limb, b?: Limb): Limb => (b ? [a[0] + b[0] * k, a[1] + b[1] * k] : a);
  return {
    ...p,
    hx: p.hx + (d.hx ?? 0) * k,
    hy: p.hy + (d.hy ?? 0) * k,
    rot: p.rot + (d.rot ?? 0) * k,
    lean: p.lean + (d.lean ?? 0) * k,
    bow: p.bow + (d.bow ?? 0) * k,
    tilt: p.tilt + (d.tilt ?? 0) * k,
    armF: L(p.armF, d.armF),
    armB: L(p.armB, d.armB),
    legF: L(p.legF, d.legF),
    legB: L(p.legB, d.legB),
    face: p.face + (d.face ?? 0) * k,
    look: d.look ? [p.look[0] + d.look[0] * k, p.look[1] + d.look[1] * k] : p.look,
    squash: p.squash + (d.squash ?? 0) * k,
  };
};

/** The same pose facing the other way. */
export const mirror = (p: Pose): Pose => ({
  ...p,
  hx: -p.hx,
  rot: -p.rot,
  lean: -p.lean,
  bow: -p.bow,
  tilt: -p.tilt,
  armF: [-p.armF[0], -p.armF[1]],
  armB: [-p.armB[0], -p.armB[1]],
  legF: [-p.legF[0], -p.legF[1]],
  legB: [-p.legB[0], -p.legB[1]],
  face: -p.face,
  look: [p.look[0], p.look[1]],
});

/** Override fields of a pose. */
export const withPose = (p: Pose, d: Partial<Pose>): Pose => ({ ...p, ...d });

/** Add whole turns (or any angle) to a pose's body rotation: keep `rot` continuous after a flip. */
export const spin = (p: Pose, deg: number): Pose => ({ ...p, rot: p.rot + deg });

/* --------------------------------------------------------------------- IK */

/**
 * Two-bone IK: the limb angles that put the end of a chain from `root` at `target` (rig px, in the
 * body's unrotated frame). `bend` +1 or -1 picks the elbow/knee side.
 */
export const ik2 = (root: Pt, target: Pt, l1: number, l2: number, bend: 1 | -1): Limb => {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const d = Math.max(Math.abs(l1 - l2) + 0.5, Math.min(l1 + l2 - 0.01, Math.hypot(dx, dy)));
  const base = (Math.atan2(dx, dy) * 180) / Math.PI;
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const A = (Math.acos(Math.max(-1, Math.min(1, cosA))) * 180) / Math.PI;
  const a1 = base + bend * A;
  const ex = root[0] + Math.sin(rad(a1)) * l1;
  const ey = root[1] + Math.cos(rad(a1)) * l1;
  let a2w = (Math.atan2(target[0] - ex, target[1] - ey) * 180) / Math.PI;
  let rel = a2w - a1;
  while (rel > 180) rel -= 360;
  while (rel < -180) rel += 360;
  a2w = a1 + rel;
  return [a1, a2w - a1];
};

/**
 * Point an arm's hand at `target` (rig px before plant/squash, the body's own frame; rot is undone for
 * you). `bend` +1 bends the elbow down/back, -1 up/forward; try both.
 */
export const armTo = (p: Pose, side: 'F' | 'B', target: Pt, bend: 1 | -1 = 1, b: Build = CREATOR_BUILD): Pose => {
  const j = jointsOf(p, b);
  const local = R([target[0] - j.hip[0], target[1] - j.hip[1]], -p.rot);
  const sh = R([j.shoulder[0] - j.hip[0], j.shoulder[1] - j.hip[1]], -p.rot);
  const tgt: Pt = [local[0] - sh[0], local[1] - sh[1]];
  const limb = ik2([0, 0], tgt, b.upper, b.fore + b.handR * 0.92, bend);
  return side === 'F' ? { ...p, armF: limb } : { ...p, armB: limb };
};

/** Put a foot's ankle at `target` (rig px before plant/squash, the body's own frame). */
export const legTo = (p: Pose, side: 'F' | 'B', target: Pt, bend: 1 | -1 = -1, b: Build = CREATOR_BUILD): Pose => {
  const local = R([target[0] - p.hx, target[1] - p.hy], -p.rot);
  const limb = ik2([0, 0], local, b.thigh, b.shin, bend);
  return side === 'F' ? { ...p, legF: limb } : { ...p, legB: limb };
};

/** The chin (rig px, before plant) of a posed figure: where a thinking hand goes. */
export const chinOf = (p: Pose, b: Build = CREATOR_BUILD): Pt => {
  const j = jointsOf(p, b);
  const fx = p.face * 15;
  const local: Pt = [fx * 0.9, b.headR * 0.92];
  const r = R(local, j.headAng);
  return [j.head[0] + r[0], j.head[1] + r[1]];
};

/* --------------------------------------------------------------- the library */

const base: Pose = {
  hx: 0,
  hy: -112,
  rot: 0,
  lean: 0,
  bow: 0,
  tilt: 0,
  armF: [15, 8],
  armB: [-13, -6],
  legF: [12, -4],
  legB: [-11, 4],
  face: 0.5,
  look: [0.25, 0],
  plant: 1,
  squash: 0,
  grip: 0,
};

/** Both hands to one point (rig px), elbows out to either side. */
const handsTo = (p: Pose, target: Pt, spread = 10): Pose => armTo(armTo(p, 'F', [target[0] + spread / 2, target[1]], 1), 'B', [target[0] - spread / 2, target[1] + 2], -1);

const thinkBody: Pose = { ...base, lean: -3, tilt: -9, look: [0.5, -0.75], face: 0.55 };
const thinkF = armTo(thinkBody, 'F', chinOf(thinkBody), -1);
/** the other hand props up the thinking elbow */
const think = armTo(thinkF, 'B', (() => {
  const j = jointsOf(thinkF);
  return [j.elbowF[0] + 2, j.elbowF[1] + 8] as Pt;
})(), 1);

const sitBase: Pose = {
  ...base,
  hy: -22,
  lean: 7,
  bow: 0.18,
  legF: [80, -152],
  legB: [-80, 152],
  armF: [16, 34],
  armB: [-6, 40],
  face: 0.55,
};

const sitThinkRaw: Pose = { ...sitBase, lean: 16, bow: 0.34, tilt: 4, look: [0.55, -0.7], armB: [18, 60] };
const sitThink = armTo(sitThinkRaw, 'F', chinOf(sitThinkRaw), -1);

const reachBody: Pose = { ...base, lean: -6, tilt: -14, look: [0.5, -0.9] };
const catchBody: Pose = { ...base, lean: 3, bow: -0.12, tilt: -18, legF: [6, -26], legB: [-20, -18], look: [0.3, -1], grip: 1, squash: -0.08 };
const crumpleBody: Pose = { ...base, lean: -5, tilt: -8, look: [0.4, -0.5], grip: 1 };

/**
 * The creator's pose library (all facing right; `mirror()` for left). Blend between them with
 * `poseTrack`; tweak one with `withPose`/`addPose`; aim a hand with `armTo`.
 * Arms raised above the head's middle pass behind the head; keep raised arms under ~135° so they
 * read beside it, not through it.
 */
export const POSES = {
  /** relaxed standing */
  stand: base,
  /** hands on hips, chin up: ready */
  akimbo: { ...base, armF: [74, -108], armB: [-70, 106], legF: [14, -4], legB: [-13, 4], face: 0.35, lean: -2, tilt: -4 } as Pose,
  /** standing, hand on chin, the other hand under the elbow, eyes up */
  think,
  /** about to spring: knees deep, arms back (anticipation) */
  crouch: { ...base, hy: -72, lean: 26, bow: 0.3, tilt: 6, legF: [74, -96], legB: [60, -86], armF: [-44, 18], armB: [-60, 12], face: 0.55 } as Pose,
  /** sitting, head nodding down, as if asleep (how the creator is first drawn) */
  doze: { ...sitBase, lean: 10, bow: 0.42, tilt: 24, armF: [12, 30], armB: [-4, 36], look: [0.2, 0.8] } as Pose,
  /** cross-legged on the page */
  sit: sitBase,
  /** cross-legged, hunched, hand on chin: the Thinker */
  sitThink,
  /** both hands up toward something above and ahead */
  reach: { ...reachBody, armF: [126, 14], armB: [138, 2] } as Pose,
  /** hands together beside the head, squeezing (crumpling paper) */
  crumple: handsTo(crumpleBody, [64, -262], 8),
  /** the throw's wind-up: arms forward and down, body coiled forward */
  windup: { ...base, lean: 12, bow: 0.2, armF: [70, 50], armB: [58, 40], tilt: 6, grip: 1 } as Pose,
  /** the throw's release: arms flung up and back over the head, body leaning back */
  throw: { ...base, lean: -16, bow: -0.25, armF: [-126, -12], armB: [-138, -8], tilt: -14, look: [-0.3, -0.6] } as Pose,
  /** upside down on its head, hands planted, legs up */
  headstand: {
    ...base,
    rot: 180,
    lean: 0,
    legF: [12, -10],
    legB: [-14, 12],
    armF: [128, 40],
    armB: [-130, -40],
    tilt: 0,
    face: 0.45,
    look: [0.2, 0],
  } as Pose,
  /** flat on its back, head left, face up, a knee up, a hand on the belly */
  lie: { ...base, rot: 270, lean: 0, bow: -0.04, tilt: -4, legF: [44, -88], legB: [4, -2], armF: [30, -26], armB: [160, 34], face: 0.6, look: [0.9, 0] } as Pose,
  /** take-off: stretched long, arms reaching up and ahead */
  leap: { ...base, lean: 8, bow: -0.2, armF: [132, 4], armB: [122, 10], legF: [-16, -20], legB: [-32, -12], tilt: -14, squash: -0.22, look: [0.4, -0.9] } as Pose,
  /** both hands together overhead and ahead (around something) */
  catch: handsTo(catchBody, [80, -266], 6),
  /** landing: deep knees, squashed, hands still up */
  land: { ...base, hy: -84, lean: 12, legF: [56, -96], legB: [30, -76], armF: [118, 24], armB: [104, 30], squash: 0.25, grip: 1, tilt: -6 } as Pose,
  /** one hand holding something high, the other out low: triumph */
  holdUp: { ...base, lean: -5, bow: -0.15, armF: [136, 8], armB: [-34, -24], legF: [15, -2], legB: [-14, 4], face: 0.32, tilt: -10, look: [0.4, -0.8], grip: 1 } as Pose,
  /** both arms up in a V */
  celebrate: { ...base, lean: -3, bow: -0.15, armF: [130, 8], armB: [-130, -8], legF: [15, -3], legB: [-14, 3], face: 0.3, tilt: -6, look: [0.2, -0.4] } as Pose,
  /** dusting off: bent forward, hands brushing the thighs */
  dust: { ...base, lean: 22, bow: 0.3, tilt: 10, armF: [-4, 34], armB: [8, 30], look: [0.2, 0.8] } as Pose,
  /** slumped: shoulders down, head down (exhausted, bored) */
  slump: { ...base, lean: 8, bow: 0.4, tilt: 16, armF: [6, 4], armB: [-4, -4], look: [0.1, 0.6] } as Pose,
} satisfies Record<string, Pose>;

export type PoseName = keyof typeof POSES;

/**
 * A walk cycle at `phase` (1 = one full cycle, two steps). Stride ≈ 92 px a step at scale 1, so move
 * the rig 184 px per cycle to keep the feet from sliding. `arms` 0 keeps the arms out of it (layer
 * your own: a hand on the chin while pacing).
 */
export const walk = (phase: number, opts: { arms?: number; bounce?: number; from?: Pose } = {}): Pose => {
  const a = phase * Math.PI * 2;
  const p0 = opts.from ?? base;
  const swing = 24;
  const fwdF = Math.cos(a);
  const liftF = Math.max(0, Math.sin(a + Math.PI));
  const liftB = Math.max(0, Math.sin(a));
  const arms = opts.arms ?? 1;
  return {
    ...p0,
    lean: p0.lean + 4,
    legF: [swing * fwdF, -6 - 46 * liftF],
    legB: [-swing * fwdF, -6 - 46 * liftB],
    armF: arms ? [p0.armF[0] * (1 - arms) + (-20 * fwdF + 6) * arms, p0.armF[1] * (1 - arms) + (14 + 8 * Math.max(0, -fwdF)) * arms] : p0.armF,
    armB: arms ? [p0.armB[0] * (1 - arms) + (20 * fwdF + 2) * arms, p0.armB[1] * (1 - arms) + (14 + 8 * Math.max(0, fwdF)) * arms] : p0.armB,
    tilt: p0.tilt + 2 * Math.sin(a * 2) * (opts.bounce ?? 1),
    squash: p0.squash + 0.035 * Math.cos(a * 2) * (opts.bounce ?? 1),
  };
};

/** Idle breathing: add to any held pose so nothing is ever stiff (t in frames). */
export const breathe = (t: number, amount = 1): Partial<Pose> => {
  const b = Math.sin((t / 34) * Math.PI * 2);
  return { squash: 0.012 * b * amount, armF: [1.2 * b * amount, 1.6 * b * amount], armB: [-1.2 * b * amount, -1.6 * b * amount], tilt: 0.8 * Math.sin((t / 51) * Math.PI * 2) * amount };
};

/* ------------------------------------------------------------------ tracks */

export type PoseLike = Pose | PoseName | ((t: number) => Pose);
/** [frame, pose, ease into this key] */
export type PoseKey = [number, PoseLike, (EaseFn | EaseName)?];

export const resolvePose = (p: PoseLike, t: number): Pose => (typeof p === 'string' ? POSES[p] : typeof p === 'function' ? p(t) : p);

/**
 * A pose over time: poseTrack([[0, 'stand'], [10, 'crouch', 'out'], [16, 'leap', 'snap']]). Each key's
 * ease shapes the move into it (default inOut; 'over' overshoots and settles, 'hold' cuts on the key).
 * A key's pose can be a function of t (a walk cycle) and is evaluated at the current time, so a
 * procedural key blends in and out like any other.
 */
export const poseTrack = (keys: PoseKey[]) => {
  if (keys.length === 0) throw new Error('poseTrack needs keys');
  for (let i = 1; i < keys.length; i++) if (!(keys[i][0] > keys[i - 1][0])) throw new Error(`poseTrack keys must increase (key ${i} at ${keys[i][0]})`);
  return (t: number): Pose => {
    if (t <= keys[0][0]) return resolvePose(keys[0][1], t);
    for (let i = 1; i < keys.length; i++) {
      if (t < keys[i][0]) {
        const [f0, p0] = keys[i - 1];
        const [f1, p1, e] = keys[i];
        const u = easeOf(e, EASE.inOut)((t - f0) / (f1 - f0));
        return blendPose(resolvePose(p0, t), resolvePose(p1, t), u);
      }
    }
    return resolvePose(keys[keys.length - 1][1], t);
  };
};
