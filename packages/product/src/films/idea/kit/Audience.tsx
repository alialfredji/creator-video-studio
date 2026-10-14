import React from 'react';
import { INK } from './palette';
import { type Pt } from './geom';
import { hash, seedOf } from './noise';
import { type Build, type Pose, POSES, addPose, armTo, blendPose, breathe, jointsOf, mirror } from './rig';
import { type Expr, EXPR } from './face';
import { DrawParts, creatorJoints, creatorParts } from './Creator';
import { Heart, LaughLines, Tear } from './props';

/**
 * THE AUDIENCE: small stick figures (~120 px) in the same ink, who react to what the creator makes.
 * Each reaction is a little loop that plays from `since`:
 *
 *   <Audience x={640} y={0} react="laugh" t={twos(frame)} since={300} seed="a3" />
 *
 * Reactions: idle · cheer (V arms, hopping) · laugh (rocking back, laugh lines) · tear (a hand to the
 * eye, a tear falls) · heart (a hand on the heart, a heart floats up) · heartHands (arms make a heart
 * over the head) · clap · yawn (the big stretch, then slump) · away (turns its back).
 * Variety: `hair` 0–4 and `face` (which way it looks) are picked from `seed` unless given.
 */
export const AUD_BUILD: Build = { thigh: 23, shin: 22, foot: 6, torso: 37, neck: 3, headR: 18, upper: 21, fore: 19, handR: 3.6, shoulder: 0.84 };
/** the audience's pen: same ink, a lighter hand */
export const AUD_W = INK.w * 0.72;

export type Reaction = 'idle' | 'cheer' | 'laugh' | 'tear' | 'heart' | 'heartHands' | 'clap' | 'yawn' | 'away';

const scalePose = (p: Pose): Pose => ({ ...p, hy: p.hy * 0.4 });
const aStand: Pose = scalePose({ ...POSES.stand, armF: [18, 8], armB: [-16, -6], legF: [12, -4], legB: [-11, 4] });

/** The pose, face and extras of a reaction `dt` frames in. */
export const reactionAt = (react: Reaction, dt: number, seed: string, face: number) => {
  const s = seedOf(seed);
  const ph = hash(s, 7) * 20;
  const t = dt + ph;
  let pose: Pose = { ...aStand, face };
  let expr: Expr = EXPR.neutral;
  let lift = 0;
  const extras: Array<'laugh' | 'tear' | 'heart' | 'heartHands'> = [];
  const body = (p: Partial<Pose>) => ({ ...aStand, face, ...p });
  switch (react) {
    case 'cheer': {
      const hop = Math.abs(Math.sin((t / 13) * Math.PI));
      pose = body({ armF: [128, 14], armB: [-128, -14], lean: -3, squash: hop < 0.25 ? 0.18 * (1 - hop * 4) : -0.08 * hop });
      lift = hop * 22;
      expr = EXPR.joy;
      break;
    }
    case 'laugh': {
      const rock = Math.sin(t * 0.55);
      pose = body({ lean: -14 + rock * 5, bow: -0.15, tilt: -10 + rock * 4, armF: [40, 92], armB: [-20, 100] });
      expr = { ...EXPR.joy, open: 0.7 + 0.25 * Math.abs(rock) };
      extras.push('laugh');
      break;
    }
    case 'tear': {
      const p0 = body({ lean: 8, bow: 0.25, tilt: 14, look: [0.2, 0.6] });
      const j = jointsOf(p0, AUD_BUILD);
      pose = armTo(p0, 'F', [j.head[0] + face * 8, j.head[1] + 2], -1, AUD_BUILD);
      expr = { ...EXPR.neutral, eyes: 0.55, brow: 1, browTilt: 1, browY: 0.2, smile: -0.6, mouthW: 0.8 };
      extras.push('tear');
      break;
    }
    case 'heart': {
      const p0 = body({ lean: -2, tilt: -6 });
      const j = jointsOf(p0, AUD_BUILD);
      pose = armTo(armTo(p0, 'F', [j.shoulder[0] + 2, j.shoulder[1] + 12], 1, AUD_BUILD), 'B', [j.shoulder[0] - 2, j.shoulder[1] + 16], 1, AUD_BUILD);
      expr = EXPR.content;
      extras.push('heart');
      break;
    }
    case 'heartHands': {
      // both hands together in front of the chest, shaping a heart
      const p0 = body({ lean: -2, tilt: -4 });
      const j = jointsOf(p0, AUD_BUILD);
      const c: Pt = [j.shoulder[0] + face * 12, j.shoulder[1] + 4];
      pose = armTo(armTo(p0, 'F', [c[0] + 4, c[1]], 1, AUD_BUILD), 'B', [c[0] - 4, c[1] + 1], 1, AUD_BUILD);
      expr = EXPR.content;
      extras.push('heartHands');
      break;
    }
    case 'clap': {
      const c = (Math.sin(t * 0.9) + 1) / 2;
      const p0 = body({ lean: 2 });
      const j = jointsOf(p0, AUD_BUILD);
      const mid: Pt = [j.shoulder[0] + 14, j.shoulder[1] + 10];
      pose = armTo(armTo(p0, 'F', [mid[0] + 2 + c * 9, mid[1]], 1, AUD_BUILD), 'B', [mid[0] - 2 - c * 9, mid[1] + 1], 1, AUD_BUILD);
      expr = { ...EXPR.joy, open: 0.4 };
      break;
    }
    case 'yawn': {
      const k = Math.max(0, Math.min(1, dt / 10));
      const end = Math.max(0, Math.min(1, (dt - 34) / 10));
      const stretch = body({ armF: [150, -20], armB: [-150, 20], lean: -6, tilt: -12, squash: -0.08 });
      const slumpP = scalePose({ ...POSES.slump, face });
      pose = blendPose(blendPose(aStand, stretch, k), slumpP, end);
      expr = end > 0.5 ? EXPR.blank : { ...EXPR.neutral, eyes: 0, arc: -0.2, open: k, mouthW: 0.85, smile: 0 };
      break;
    }
    case 'away': {
      const k = Math.max(0, Math.min(1, dt / 8));
      pose = blendPose({ ...aStand, face }, mirror({ ...aStand, face: Math.abs(face) || 0.4 }), k);
      pose = { ...pose, face: face >= 0 ? face * (1 - k) - k : face * (1 - k) + k };
      break;
    }
    default:
      pose = addPose({ ...aStand, face }, breathe(t), 1.2);
  }
  return { pose, expr, lift, extras, back: react === 'away' && dt > 4 };
};

export const Audience: React.FC<{
  x: number;
  y: number;
  react?: Reaction;
  /** drawing time (twos) */
  t: number;
  /** when this reaction started */
  since?: number;
  scale?: number;
  face?: number;
  hair?: number;
  draw?: number;
  seed?: string;
  weight?: number;
}> = ({ x, y, react = 'idle', t, since = 0, scale = 1, face, hair, draw = 1, seed = 'aud', weight = AUD_W }) => {
  const s = seedOf(seed);
  const f = face ?? (hash(s, 1) > 0.5 ? 1 : -1) * (0.3 + 0.3 * hash(s, 2));
  const hr = hair ?? Math.floor(hash(s, 3) * 5);
  const dt = Math.max(0, t - since);
  const r = reactionAt(react, dt, seed, f);
  const at = { x, y: y - r.lift * scale, scale, weight, build: AUD_BUILD, cap: false, hair: hr, showFace: !r.back };
  const parts = creatorParts(r.pose, r.expr, at);
  const j = creatorJoints(r.pose, { ...at });
  return (
    <g>
      <DrawParts parts={parts} draw={draw} seed={seed} />
      {r.extras.includes('laugh') ? <LaughLines x={j.head[0]} y={j.head[1]} size={34 * scale} side={f >= 0 ? 1 : -1} t={t} seed={`${seed}:ha`} /> : null}
      {r.extras.includes('tear')
        ? (() => {
            const cyc = (dt % 24) / 24;
            return <Tear x={j.head[0] + f * 9 * scale} y={j.head[1] + 4 * scale + cyc * 40 * scale} size={10 * scale} seed={`${seed}:tear`} />;
          })()
        : null}
      {r.extras.includes('heartHands') ? <Heart x={(j.handF[0] + j.handB[0]) / 2} y={(j.handF[1] + j.handB[1]) / 2 - 2 * scale} size={15 * scale} seed={`${seed}:hh`} w={INK.w * 0.55} /> : null}
      {r.extras.includes('heart')
        ? (() => {
            const cyc = (dt % 30) / 30;
            return <Heart x={j.head[0] + f * 14 * scale} y={j.head[1] - 34 * scale - cyc * 50 * scale} size={22 * scale * (0.6 + 0.4 * Math.min(1, cyc * 4))} seed={`${seed}:hrt`} w={INK.w * 0.6} />;
          })()
        : null}
    </g>
  );
};
