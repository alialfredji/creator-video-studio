import React from 'react';
import { type Pt, INK, Machine, PAPER, RULER, SCRIBBLE, Stroke, arc } from '../../kit';
import { friendFrame } from '../memory/Friend';

/**
 * THE MACHINE, FACING LEFT, as memory/Friend draws it (the kit's Machine mirrored about its own middle,
 * tipped on its front tread by `lean`, squashed by `squash`), plus what this scene needs and Friend doesn't
 * take: its stamp's squash (`thump`). With thump 0 it draws exactly what Friend draws for the same state
 * (same transform, same seed), so the last frame here is Memory's first.
 *
 * `reach` and `look` are world / screen terms (as Friend's): the stamp's face goes to `reach`, −1 looks left.
 */
export const MirrorMachine: React.FC<{
  x: number;
  reach: Pt;
  look: [number, number];
  t: number;
  hand?: number;
  roll?: number;
  smile?: number;
  lean?: number;
  squash?: number;
  lift?: number;
  shiver?: Pt;
  thump?: number;
  seed?: string;
}> = ({ x, reach, look, t, hand = 0, roll = 0, smile = 0, lean = 0, squash = 0, lift = 0, shiver, thump = 0, seed = 'friend' }) => {
  const fr = friendFrame({ x, lean, squash, lift, shiver });
  const local = fr.toLocal(reach);
  const mReach: Pt = [2 * x - local[0], local[1]];
  const mLook: [number, number] = [-look[0], look[1]];
  return (
    <g transform={fr.transform}>
      <g>
        <g transform={`translate(${2 * x} 0) scale(-1 1)`}>
          <Machine x={x} y={0} hand={hand} roll={roll} reach={mReach} look={mLook} smile={smile} thump={thump} t={t} seed={seed} />
        </g>
      </g>
    </g>
  );
};

/** Its sputter: ruled grey rings drifting up off its antenna and fading (p 0 → 1). */
export const RuledPuff: React.FC<{ x: number; y: number; p: number }> = ({ x, y, p }) => {
  if (p <= 0 || p >= 1) return null;
  const e = 1 - (1 - p) * (1 - p);
  return (
    <g opacity={1 - p * p}>
      {[0, 1, 2].map((i) => {
        const r = (6 + i * 4) * (0.6 + 0.6 * e);
        const c: Pt = [x - (i - 1) * 10 * e - 5 * i, y - 14 - (24 + i * 18) * e];
        return <Stroke key={i} pts={arc(c, r, r, -90, 360, 0, 16)} closed hand={0} w={INK.w * 0.7} seed={`ipuff${i}`} />;
      })}
    </g>
  );
};

/** A ruled question mark (the machine's), with a paper halo so it reads over anything; `pop` scales it in. */
export const RuledQuestion: React.FC<{ x: number; y: number; size: number; pop: number; opacity?: number }> = ({ x, y, size, pop, opacity = 1 }) => {
  if (pop <= 0.01 || opacity <= 0.01) return null;
  const paths = SCRIBBLE.question(x, y, size * pop);
  return (
    <g opacity={opacity}>
      {paths.map((p, i) => (
        <Stroke key={`h${i}`} pts={p} hand={0} w={INK.w * 2.4} color={PAPER.ground} rulerColor={PAPER.ground} seed={`qh${i}`} />
      ))}
      {paths.map((p, i) => (
        <Stroke key={`q${i}`} pts={p} hand={0} w={INK.w * 1.2} rulerColor={RULER.color} seed={`q${i}`} closed={i === 1} />
      ))}
    </g>
  );
};
