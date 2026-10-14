import React from 'react';
import {
  type Expr,
  type Pose,
  type Reaction,
  AUD_BUILD,
  AUD_W,
  DrawParts,
  Heart,
  INK,
  LaughLines,
  Pin,
  PostCard,
  Tear,
  addPose,
  blendExpr,
  blendPose,
  creatorJoints,
  creatorParts,
  reactionAt,
  springAt,
} from '../../kit';
import { type AudienceSpec, type CardSpec } from '../making/page';
import { CopyCard } from './cards';

/**
 * THE WALL: Making's last page, redrawn exactly (the same PostCards, Pins and audience, same seeds, Making's
 * clock carried on), with two things Making's <PageOfPosts> can't do: every little person follows a script
 * (a `Script` per seed: cheering → frozen → craning at the copy → a yawn → its back), and each post can be
 * covered by its copy from a frame on.
 *
 * Draw order is Making's: per card, its people (behind it, peeking over its top edge), the card, its pin,
 * then (once it lands) the copy over all three, so the people peek over the copy as they did over the post.
 */
export type Script = {
  freeze: number;
  /** face toward the machine while frozen */
  freezeFace: number;
  crane: number;
  craneFace: number;
  /** when its own post goes grey (it looks down at it) */
  covered: number;
  yawn: number;
  away: number;
};

type Phase = { react: Reaction; since: number; face: number; mod: Partial<Pose>; dx: number };

/** One person's state at drawing time t (scene frames). `pageT0` maps scene time onto Making's clock. */
const phaseAt = (a: AudienceSpec, s: Script, t: number, pageT0: number): Phase => {
  const cheer: Reaction = a.then ? a.then.react : a.react;
  const cheerSince = (a.then ? a.then.since : a.since + 2) - pageT0;
  if (t < s.freeze) return { react: cheer, since: cheerSince, face: a.face, mod: {}, dx: 0 };
  if (t < s.crane) return { react: 'idle', since: s.freeze, face: s.freezeFace, mod: { tilt: -4 * Math.sign(s.freezeFace) }, dx: 0 };
  const craneMod: Partial<Pose> = { lean: 9 * Math.sign(s.craneFace || 1), look: [0.5, 0.15] };
  const drift = 14 * Math.sign(s.craneFace || 0) * Math.min(1, (t - s.crane) / 8);
  if (t < s.covered) return { react: 'idle', since: s.crane, face: s.craneFace, mod: craneMod, dx: drift };
  // its own post has gone grey: it looks down at the copy, then yawns
  const down: Partial<Pose> = { lean: 4 * Math.sign(s.craneFace || 1), tilt: 10 * Math.sign(s.craneFace || 1), look: [0, 0.9] };
  if (t < s.yawn) return { react: 'idle', since: s.covered, face: s.craneFace * 0.5, mod: down, dx: drift };
  if (t < s.away) return { react: 'yawn', since: s.yawn, face: s.craneFace * 0.5, mod: {}, dx: drift };
  return { react: 'away', since: s.away, face: s.craneFace * 0.5 || 0.3, mod: {}, dx: drift };
};

/** A person on the page: Making's <Audience>, scripted, and blended across a phase change (4 frames). */
const Person: React.FC<{ a: AudienceSpec; s: Script; t: number; pageT: number; pageT0: number }> = ({ a, s, t, pageT, pageT0 }) => {
  if (pageT < a.since) return null;
  const now = phaseAt(a, s, t, pageT0);
  const rNow = reactionAt(now.react, Math.max(0, t - now.since), a.seed, now.face);
  let pose: Pose = addPose(rNow.pose, now.mod);
  let expr: Expr = rNow.expr;
  let lift = rNow.lift;
  let dx = now.dx;
  // blend from the previous phase over the first 4 frames of this one (the freeze is a dead stop: no blend)
  const blendFrom = now.react === 'away' ? 8 : now.react === 'yawn' || t >= s.crane ? 4 : 0;
  if (blendFrom > 0 && t - now.since < blendFrom) {
    const prev = phaseAt(a, s, now.since - 2, pageT0);
    const rPrev = reactionAt(prev.react, Math.max(0, now.since - 2 - prev.since), a.seed, prev.face);
    const u = (t - now.since) / blendFrom;
    pose = blendPose(addPose(rPrev.pose, prev.mod), pose, u);
    expr = blendExpr(rPrev.expr, expr, u);
    lift = lift * u + rPrev.lift * (1 - u);
    dx = prev.dx + (dx - prev.dx) * u;
  }
  const rise = Math.min(1.08, springAt(pageT, a.since, 2, 0.5));
  const at = { x: a.x + dx, y: a.y + (1 - rise) * 120 - lift, scale: 1, weight: AUD_W, build: AUD_BUILD, cap: false, hair: a.hair, showFace: !rNow.back };
  const parts = creatorParts(pose, expr, at);
  const j = creatorJoints(pose, { ...at });
  const dt = Math.max(0, t - now.since);
  const f = now.face;
  return (
    <g>
      <DrawParts parts={parts} seed={a.seed} />
      {rNow.extras.includes('laugh') ? <LaughLines x={j.head[0]} y={j.head[1]} size={34} side={f >= 0 ? 1 : -1} t={pageT} seed={`${a.seed}:ha`} /> : null}
      {rNow.extras.includes('tear') ? <Tear x={j.head[0] + f * 9} y={j.head[1] + 4 + ((dt % 24) / 24) * 40} size={10} seed={`${a.seed}:tear`} /> : null}
      {rNow.extras.includes('heartHands') ? <Heart x={(j.handF[0] + j.handB[0]) / 2} y={(j.handF[1] + j.handB[1]) / 2 - 2} size={15} seed={`${a.seed}:hh`} w={INK.w * 0.55} /> : null}
      {rNow.extras.includes('heart') ? <Heart x={j.head[0] + f * 14} y={j.head[1] - 34 - ((dt % 30) / 30) * 50} size={22 * (0.6 + 0.4 * Math.min(1, ((dt % 30) / 30) * 4))} seed={`${a.seed}:hrt`} w={INK.w * 0.6} /> : null}
    </g>
  );
};

/**
 * The page at drawing time `t` (scene frames, on twos) and `frame` (ones). `pageT0` is Making's frame at
 * this scene's frame 0 (its LEN), so loops and springs carry on from Making's clock.
 */
export const Wall: React.FC<{
  cards: CardSpec[];
  scripts: Record<string, Script>;
  coveredAt: Record<string, number>;
  t: number;
  frame: number;
  pageT0: number;
}> = ({ cards, scripts, coveredAt, t, frame, pageT0 }) => (
  <g>
    {cards.map((c) => {
      const land = coveredAt[c.seed];
      const covered = land !== undefined && frame >= land;
      // the copy slaps on: a hair big for a frame, then exact
      const slap = covered && frame - land < 2 ? 1.035 : 1;
      return (
        <g key={c.seed}>
          {c.audience.map((a) => (
            <Person key={a.seed} a={a} s={scripts[a.seed]} t={t} pageT={pageT0 + t} pageT0={pageT0} />
          ))}
          <PostCard x={c.x} y={c.y} w={c.w} h={c.h} rot={c.rot} kind={c.kind} seed={c.seed} />
          <Pin x={c.x + Math.sin((c.rot * Math.PI) / 180) * (c.h / 2 - 14)} y={c.y - c.h / 2 + 14} pop={springAt(pageT0 + frame, c.at, 2.4, 0.4)} seed={`${c.seed}pin`} />
          {covered ? <CopyCard x={c.x} y={c.y} w={c.w} h={c.h} rot={c.rot} pop={slap} seed={`cp${c.seed}`} /> : null}
        </g>
      );
    })}
  </g>
);
