import React, { useId } from 'react';
import { useCurrentFrame } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { CAM_SEED } from './Nothing';
import { type Pt, Creator, INK, IdeaDot, Paper, Stroke, Super, arc, camera, qbez, ramp, twos } from '../kit';
import { CopyCard as PileCard, Gutter } from './memory/Pages';
import { EmptyCircle, RuledPing, ScanBeam } from './machine/cards';
import { LEN as MACHINE_LEN, SUPER as MACHINE_SUPER, SUPER_OUT_IN_IDEA } from './machine/plan';
import { MirrorMachine, RuledPuff, RuledQuestion } from './idea/machine';
import {
  CIRCLES,
  CIRCLE_R,
  END_AT,
  END_CAM,
  END_FACE,
  END_POSE,
  FILM0,
  LEN as PLAN_LEN,
  MACHINE_END,
  MX,
  PILE,
  POKE_BASE,
  PILE_INSIDE,
  QUESTION,
  SHOTS,
  SUPER,
  SYNC as PLAN_SYNC,
  bodyAt,
  bodyOfMachine,
  faceAt,
  handBAt,
  lookAt,
  outAt,
  pokeArmAt,
  rootAt,
  scanAt,
  shakeAt,
  stampAt,
} from './idea/plan';

/**
 * 5 · THE IDEA (90 frames). Silence. The machine can copy everything but the idea. Timing, places and
 * tracks: idea/plan.ts (SYNC). It plays in Memory's world (the reverse angle on scene 4) and its last frame
 * is Memory's first.
 *
 *   0    the cut: the stamping stops dead. The reverse angle, close on the pile of empty copies; scene 4's
 *        line is still up and leaves (9–17)
 *   4    a copy at the top of the pile twitches…
 *   6    …and a hand pushes up out of it, holding the idea: the only colour on the page
 *   10   the camera draws back across the pile to the machine, stalled beyond it, facing it
 *   12   its lens snaps to the idea (tick); 13–18 the scan
 *   18   it cocks its stamp (two clicks); 21 STAMP: out comes an empty circle, perfect, ruled, nothing inside.
 *        "Except the idea." prints top left (legible 36 → 81)
 *   25   its lens: the circle, the idea; 31 it tries again: another empty circle beside the first
 *   37   it sputters: the lens flicks circle, idea, circle, idea; a twitch, a ruled puff, a "?"; the circles
 *        pop like bubbles (41, 44: nothing in them); 46 its arm wilts down onto the copies, stalled
 *   50   the pile heaves; 52 the creator's head pops out beside its hand; 54 it hauls itself over the top,
 *        60 slides down the pile's side on its seat, 66 stumbles to its feet by the spine…
 *   72   …and sags with relief, the idea at its chest. The camera settles. 81 the line leaves
 *   89   Memory's frame 0 (HANDOFF)
 */
export const LEN = PLAN_LEN;
export const SYNC = PLAN_SYNC;

/** Inside the pile (a hole cut out of the whole page): the buried creator shows only outside it. */
const OutsidePile: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const rawId = useId();
  const id = `out${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const hole = 'M' + PILE_INSIDE.map((p) => `${p[0]} ${p[1]}`).join('L') + 'Z';
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={`M-4000 -4000H4000V4000H-4000Z ${hole}`} clipRule="evenodd" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>{children}</g>
    </g>
  );
};

export const Idea: React.FC = () => {
  const frame = useCurrentFrame();
  const t = twos(frame);
  const shake = shakeAt(frame);
  const base = camera(frame, SHOTS, 1, CAM_SEED, FILM0 + frame);
  const cam = { ...base, x: base.x + shake.dx / base.zoom, y: base.y + shake.dy / base.zoom, rot: base.rot + shake.dr };

  const out = outAt(t);
  const last = t >= SYNC.relief + 4;
  const root: Pt = last ? END_AT : rootAt(t);
  const pose = last ? END_POSE : bodyAt(t);
  const expr = last ? END_FACE : faceAt(t);
  const poke = pokeArmAt(t);
  const bodyOn = t >= SYNC.head;
  const hand: Pt = bodyOn ? handBAt(t) : poke.hand;
  const stamp = stampAt(frame);
  const mb = bodyOfMachine(frame);
  const look = lookAt(frame);
  const settled = frame >= SYNC.wilt + 12;
  const scan = scanAt(frame);

  // the twitch on top of the pile before the hand comes up
  const stir = frame >= SYNC.stir && frame < SYNC.poke + 2 ? Math.sin((frame - SYNC.stir) * 2.4) * 2.5 : 0;

  // the idea: Memory's dot (r 16, its seed, its clock continued), on hand B; it blooms as it comes up
  const ideaOn = frame >= SYNC.poke + 1;
  const bloom = ramp(frame, SYNC.poke + 1, SYNC.poke + 5, 'out') * (1 + 0.5 * (1 - ramp(frame, SYNC.poke + 5, SYNC.poke + 14)));

  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={SYNC.poke} volume={0.1} />
      <Sfx src={asmr.tick(1)} at={SYNC.lens} volume={0.15} />
      <Sfx src={asmr.beam} at={SYNC.scan} volume={0.13} />
      <Sfx src={asmr.tick(2)} at={SYNC.cock} volume={0.12} />
      <Sfx src={asmr.tick(3)} at={SYNC.cock + 2} volume={0.12} />
      <Sfx src={asmr.thump} at={SYNC.stamp} volume={0.3} />
      <Sfx src={asmr.pop(2)} at={SYNC.stamp + 2} volume={0.3} />
      <Sfx src={asmr.tick(0)} at={SYNC.look} volume={0.11} />
      <Sfx src={asmr.thump} at={SYNC.again} volume={0.26} />
      <Sfx src={asmr.pop(1)} at={SYNC.again + 2} volume={0.28} />
      {[0, 3, 5, 7, 8].map((d, i) => (
        <Sfx key={`fl${d}`} src={asmr.tick(i)} at={SYNC.again + 3 + d} volume={0.07 + 0.01 * i} />
      ))}
      <Sfx src={asmr.swishSoft} at={SYNC.sputter + 1} volume={0.12} />
      <Sfx src={asmr.pop(0)} at={CIRCLES[0].pops} volume={0.18} />
      <Sfx src={asmr.pop(0)} at={CIRCLES[1].pops} volume={0.16} />
      <Sfx src={asmr.tap(1)} at={SYNC.wilt + 8} volume={0.12} />
      <Sfx src={asmr.swish} at={SYNC.head} volume={0.16} />
      <Sfx src={asmr.swishSoft} at={SYNC.slide} volume={0.16} />
      <Sfx src={asmr.tap(2)} at={SYNC.down} volume={0.2} />
    </>
  );

  const screen = (
    <>
      <Super
        text={MACHINE_SUPER.text}
        at={MACHINE_SUPER.at - MACHINE_LEN}
        x={MACHINE_SUPER.x}
        y={MACHINE_SUPER.y}
        size={MACHINE_SUPER.size}
        out={SUPER_OUT_IN_IDEA}
      />
      <Super text={SUPER.text} at={SUPER.at} x={SUPER.x} y={SUPER.y} size={SUPER.size} out={SUPER.out} />
    </>
  );

  const creator = bodyOn ? <Creator x={root[0]} y={root[1]} pose={pose} expr={expr} t={t} track={last ? undefined : bodyAt} shadow={0} seed="creator" /> : null;
  // the poke: a forearm and a fist rising out of the notch from behind the copy below it
  const pokeArm = poke.show ? (
    <g>
      <Stroke pts={qbez(POKE_BASE, [POKE_BASE[0] - 4, (POKE_BASE[1] + poke.hand[1]) / 2], poke.hand, 10)} w={INK.w} seed="creator:armB" />
      <Stroke pts={arc(poke.hand, 5.4, 5.4, 90, 360, 0, 16)} w={INK.w * 0.86} closed taper={[0.7, 0.5]} seed="creator:handB" />
    </g>
  ) : null;
  const idea = ideaOn ? <IdeaDot x={hand[0]} y={hand[1]} r={16} t={frame - LEN} glow={1.15 * bloom} bob={0} wobble={1.2} seed={9} /> : null;

  return (
    <Paper cam={cam} screen={screen} sfx={sfx}>
      {/* buried: it shows only where it has come up out of the pile */}
      {pokeArm}
      {!out ? <OutsidePile>{creator}</OutsidePile> : null}

      {/* the pile of empty copies (Memory's), the top one twitching before the hand comes up */}
      {PILE.map(([x, y, rot, s], i) => (
        <PileCard key={i} x={x} y={y + (i === 11 ? -Math.abs(stir) : 0)} rot={rot + (i === 11 || i === 9 ? stir : 0)} s={s} seed={`copy${i}`} />
      ))}
      {!out ? idea : null}
      <Gutter />

      {/* its copies of the idea: empty circles, which pop like bubbles (there is nothing in them) */}
      {CIRCLES.map((c, i) => {
        if (frame < c.born || frame >= c.pops + 8) return null;
        const pop = frame >= c.pops ? Math.max(0, 1 - (frame - c.pops) / 2) * 1.2 : 1;
        const float = Math.max(0, frame - c.born - 3) * 0.6;
        return (
          <g key={i}>
            {frame < c.pops + 1 ? <EmptyCircle x={c.at[0]} y={c.at[1] - float} r={CIRCLE_R} pop={pop} seed={`ec${i}`} /> : null}
            <RuledPing x={c.at[0]} y={c.at[1] - float} r0={CIRCLE_R + 6} r1={CIRCLE_R + 34} p={(frame - c.pops) / 7} count={8} tilt={22.5} />
          </g>
        );
      })}

      {/* the scan: the beam onto the idea */}
      {scan ? (
        <ScanBeam
          from={[MX - 44 + look[0] * 6, -186 + look[1] * 5]}
          x0={scan.x0}
          x1={scan.x1}
          y={scan.y}
          top={scan.top}
        />
      ) : null}

      {/* the machine, facing left (Memory's), stalled from the wilt on */}
      <MirrorMachine
        x={MX}
        reach={settled ? MACHINE_END.reach : stamp.at}
        look={settled ? MACHINE_END.look : look}
        t={frame}
        hand={0}
        roll={MACHINE_END.roll}
        lean={settled ? MACHINE_END.lean : mb.lean}
        squash={settled ? MACHINE_END.squash : mb.squash}
        lift={0}
        shiver={mb.shiver}
        thump={stamp.thump}
      />
      {frame >= SYNC.stamp && frame < SYNC.stamp + 8 ? <RuledPing x={stampAt(SYNC.stamp).at[0]} y={stampAt(SYNC.stamp).at[1] - 12} r0={56} r1={96} p={(frame - SYNC.stamp) / 8} count={8} tilt={22.5} /> : null}
      {frame >= SYNC.again && frame < SYNC.again + 8 ? <RuledPing x={stampAt(SYNC.again).at[0]} y={stampAt(SYNC.again).at[1] - 12} r0={56} r1={96} p={(frame - SYNC.again) / 8} count={8} tilt={22.5} /> : null}
      <RuledPuff x={MX - 70} y={-312} p={(frame - SYNC.sputter - 1) / 12} />
      <RuledQuestion
        x={QUESTION.at[0]}
        y={QUESTION.at[1]}
        size={QUESTION.size}
        pop={Math.min(1.08, ramp(frame, QUESTION.from, QUESTION.from + 4, 'over'))}
        opacity={1 - ramp(frame, QUESTION.to, QUESTION.to + 6)}
      />

      {/* out of the pile: over the copies, as Memory draws it */}
      {out ? creator : null}
      {out ? idea : null}
    </Paper>
  );
};

/**
 * What Memory picks up on its first frame (Memory was built first; this scene ends on its opening, so the
 * values are Memory's own): the camera, the creator (C0, its pose and face at drawing 0, its dot in hand B),
 * the machine (memory/plan machineAt(0), facing left) and the pile (PILE = memory/Pages COPIES).
 */
export const HANDOFF = {
  cam: END_CAM,
  camSeed: CAM_SEED,
  creator: { at: END_AT, pose: END_POSE, expr: END_FACE, facing: 'right' as const, idea: { hand: 'B' as const, r: 16 } },
  machine: { x: MX, facing: 'left' as const, scale: 1, hand: 0, state: MACHINE_END },
  pile: PILE,
  filmFrame: FILM0 + LEN,
} as const;

