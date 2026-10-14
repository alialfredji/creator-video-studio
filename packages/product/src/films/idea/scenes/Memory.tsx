import React from 'react';
import { useCurrentFrame } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import {
  type Pose,
  type Pt,
  Audience,
  Creator,
  INK,
  IdeaDot,
  PageTurn,
  Paper,
  Phone,
  Ping,
  Sparkle,
  Super,
  camera,
  creatorJoints,
  lerp,
  lerpPt,
  ramp,
  twos,
  withPose,
} from '../kit';
import { Friend, friendFrame, irisOf } from './memory/Friend';
import { CopyPile, Gutter } from './memory/Pages';
import { CardOnPage, PageOfPosts } from './making/page';
import { Memory as MemoryDot, Swirl } from './memory/Swirl';
import {
  C2,
  CAM_SEED,
  END_CAM,
  FANS,
  FAN_FLIGHT,
  FILM0,
  LEN as PLAN_LEN,
  PAGE,
  PHONE,
  POSTS,
  POST_FLIGHT,
  RIFFLE,
  SHOTS,
  SUPERS,
  SYNC as PLAN_SYNC,
  TRAY_PHONE,
  TRAY_SPARK,
  TURNS,
  bodyAt,
  faceAt,
  handAt,
  handsAt,
  inkAt,
  machineAt,
  memoryR,
  rootAt,
  turnP,
  wobbleAt,
} from './memory/plan';

/**
 * 6 · THE MEMORY (255 frames). The turn. All timing, places and tracks live in memory/plan.ts (SYNC holds
 * the key frames); this file draws them. The earlier pages are scene 3's (making/page), so flipping back
 * shows the same pinned posts and peeking audiences we watched being made.
 *
 *   0    the creator, just out of the pile of empty copies, holds its dot; the stalled machine sputters
 *        (a twitch, a grey puff off its antenna)
 *   6    "!": it looks back at the spine; 10 turns, crouches, reaches for the page edge
 *   14   grabs it and flings: three earlier pages turn back over the spine (land 24 · 28 · 34) and cover
 *        the copies; the last is a page of its posts, little audiences peeking over them
 *   18   "Mysocial remembers every idea." prints in the page's clear corner (legible 36 → 93)
 *   42   the posts lift off, nearest first, and drain into the idea it holds up like a torch, each
 *        becoming its idea (a blue dot) on the way; every audience member cheers it off and pops into a
 *        heart that follows; 54 every grid dot on the page lights up and joins (every idea, every page)
 *   74   the machine, drawn by the light, rocks back and trundles over (stops 92)
 *   80   the last idea merges: one glowing memory (a ping, a warm chime). It cradles it, looks at the
 *        machine, 89 steps up, holds it out; 98 the memory floats into the machine's lens: its eye (104)
 *   104  the ruler lines wobble; 110 the rush: the creator's ink spreads out from the blue eye over the
 *        ruled drawing (corners soften, the hatch lets go; a crystal shimmer), the shove rolls it back
 *   101  "So your AI works for you." prints top right (legible 125 → 175)
 *   120  the creator's hand. 122 it blinks, 125 looks at the creator, 128 smiles; the creator hops for joy
 *   136  its first suggestion: a spark held out on its stamp like a tray ("try this?"). The creator leans
 *        in and squints at it, at the machine, at it; the machine can't keep still… 150 a grin and two
 *        nods; the machine wiggles with relief; 158 the creator takes it and holds it up
 *   164  the machine draws a phone on its stamp, in ink now, and raises it; 168 the creator hops back
 *   179  "Not instead of you." prints top left (legible 197 → the cut: the longest hold; Next finishes it)
 *   182  filming: the creator performs to the phone (ta-da, the spark hovering by its head; talks, points,
 *        arms wide), the phone's screen shows it; the machine bops along. 230 they share a look: the
 *        creator grins and waves up at it, the machine squints happily; 248 hands on hips, proud
 *
 * The last frame hands off to Next (HANDOFF): positions, poses, the phone, the camera, the last line.
 */
export const LEN = PLAN_LEN;
export const SYNC = PLAN_SYNC;

/* ---------------------------------------------------------------- helpers */

/**
 * The creator's idea, then the memory: in hand B at its chest; cupped in both hands (38); held up high
 * in hand F while everything swirls into it (41); back in both hands at its chest once it is whole.
 */
const dotAt = (t: number): Pt => {
  const h = handsAt(t);
  if (t < 41) return lerpPt(h.B, h.mid, ramp(t, 38, 41, 'inOut'));
  if (t < SYNC.memory) return lerpPt(h.mid, h.F, ramp(t, 41, 44, 'inOut'));
  return lerpPt(h.F, h.mid, ramp(t, SYNC.memory, SYNC.memory + 4, 'inOut'));
};

/** The spark the machine suggests: born on its tray, taken into the creator's hand, then it floats. */
const sparkHand = (t: number): Pt => {
  const h = handsAt(t);
  return h.F;
};

/** The mini creator on the phone's screen: the same performance, facing the lens. */
const onScreen = (p: Pose): Pose => withPose(p, { face: 0.08, look: [0, 0] });

/* ----------------------------------------------------------------- scene */

export const Memory: React.FC = () => {
  const frame = useCurrentFrame();
  const t = twos(frame);
  const cam = camera(frame, SHOTS, 1, CAM_SEED, FILM0 + frame);
  const root = rootAt(t);
  const pose = bodyAt(t);
  const j = creatorJoints(pose, { x: root[0], y: root[1] });
  const m = machineAt(t);
  const fr = friendFrame(m);
  const hand = handAt(frame);
  const wob = wobbleAt(frame);
  const shiver: Pt = wob > 0.02 ? [Math.sin(t * 2.3) * 2.2 * wob, Math.cos(t * 3.1) * 1.4 * wob] : [0, 0];

  /* ---- the pages */
  const landedAll = frame >= TURNS[2][2] + 6;
  const ps = TURNS.map((_, k) => turnP(k, frame));
  const sheetOn = (k: number) => frame >= TURNS[k][0] && !landedAll;

  // page C: scene 3's posts with their peeking audiences, until each post lifts off (the swirl takes it);
  // then its audience cheers it off, squashes and pops into a heart (the swirl takes that too)
  const pageC = (flat: boolean) => (
    <g>
      {POSTS.map((c, i) => (flat && t >= POST_FLIGHT[i][0] ? null : <CardOnPage key={c.seed} c={c} t={t} frame={frame} />))}
      {flat
        ? FANS.map((f, i) => {
            const lift = POST_FLIGHT[f.card][0];
            const pop = FAN_FLIGHT[i][0];
            if (t < lift || t >= pop) return null;
            const sq = t >= pop - 2;
            return (
              <g key={`fan${i}`} transform={sq ? `translate(${f.x} ${f.y}) scale(1.2 0.78) translate(${-f.x} ${-f.y})` : undefined}>
                <Audience x={f.x} y={f.y} react="cheer" t={t} since={lift} face={f.face} hair={f.hair} seed={f.seed} />
              </g>
            );
          })
        : null}
      {flat
        ? FANS.map((f, i) => {
            const p = (t - FAN_FLIGHT[i][0]) / 8;
            return p > 0 && p < 1 ? <Ping key={`fp${i}`} x={f.x} y={f.y - 70} r0={18} r1={44} p={p} count={6} seed={90 + i} w={4.5} /> : null;
          })
        : null}
    </g>
  );

  /* ---- the memory: in its hands, then floating to the lens, then the machine's eye */
  const centre = (tt: number) => dotAt(tt);
  const inHands = frame < SYNC.give;
  const flyU = ramp(frame, SYNC.give, SYNC.eye, 'inOut');
  const irisLocal = irisOf(m.x, m.look);
  const irisWorld = fr.toWorld(irisLocal);
  const giveFrom = handsAt(twos(SYNC.give)).mid;
  const flying = frame >= SYNC.give && frame < SYNC.eye;
  const flyPos: Pt = [lerp(giveFrom[0], irisWorld[0], flyU), lerp(giveFrom[1], irisWorld[1], flyU) - 46 * Math.sin(flyU * Math.PI)];

  /* ---- the spark (the machine's suggestion) */
  const sparkBorn = SYNC.spark;
  const onTray = t >= sparkBorn && t < SYNC.take;
  const taken = t >= SYNC.take;
  // tossed up at the ta-da, it hovers by its head while it performs (light: on ones)
  const floatK = ramp(frame, 180, 188, 'inOut');
  const sparkHeld = taken ? sparkHand(t) : ([0, 0] as Pt);
  const sparkFloat: Pt = [j.head[0] + 70 + 5 * Math.sin(frame * 0.11), j.head[1] - 70 + 5 * Math.sin(frame * 0.16)];
  const sparkWorld: Pt = lerpPt(sparkHeld, sparkFloat, floatK);

  /* ---- the phone and what it sees */
  const phoneDraw = ramp(t, SYNC.phone, SYNC.phone + 6, 'linear');
  const phone = (stamp: Pt) => {
    if (t < SYNC.phone) return null;
    const c: Pt = [stamp[0] + TRAY_PHONE[0], stamp[1] + TRAY_PHONE[1]];
    const sw = PHONE.w - 20;
    const sh = PHONE.h - 44;
    const sx0 = c[0] - sw / 2;
    const sy0 = c[1] - PHONE.h / 2 + 22;
    const clipId = `memphone`;
    const mini = onScreen(pose);
    return (
      <g>
        <Phone x={c[0]} y={c[1]} w={PHONE.w} h={PHONE.h} draw={phoneDraw} seed="mphone">
          {phoneDraw >= 1 ? (
            <g>
              <defs>
                <clipPath id={clipId}>
                  <rect x={sx0} y={sy0} width={sw} height={sh} rx={6} />
                </clipPath>
              </defs>
              <g clipPath={`url(#${clipId})`}>
                <Creator x={c[0] + 2} y={sy0 + sh - 10} scale={0.32} weight={INK.w * 0.42} pose={mini} expr={faceAt(t)} t={t} shadow={false} seed="mini" />
              </g>
              {Math.floor(frame / 14) % 2 === 0 ? <circle cx={sx0 + 10} cy={sy0 + 10} r={3.6} fill={INK.color} /> : null}
            </g>
          ) : null}
        </Phone>
      </g>
    );
  };

  const holds = (stamp: Pt) => (
    <g>
      {onTray ? <IdeaDot x={stamp[0] + TRAY_SPARK[0]} y={stamp[1] + TRAY_SPARK[1]} r={12} t={frame} born={sparkBorn} bob={1.5} glow={1.2} seed={61} /> : null}
      {phone(stamp)}
    </g>
  );

  const eye = (iris: Pt) => {
    if (frame < SYNC.eye) return null;
    // the memory settles into the lens as its iris
    const k = ramp(frame, SYNC.eye, SYNC.eye + 5, 'out');
    return <IdeaDot x={iris[0]} y={iris[1]} r={lerp(memoryR(SYNC.give) * 0.7, 19, k)} t={frame} glow={lerp(1.4, 0.55, k)} bob={0} wobble={0.8} seed={9} />;
  };

  /* ---- sound */
  const sfx = (
    <>
      <Sfx src={asmr.tap(0)} at={2} volume={0.14} />
      <Sfx src={asmr.tick(1)} at={SYNC.idea} volume={0.2} />
      <Sfx src={asmr.tap(1)} at={SYNC.reach + 2} volume={0.18} />
      <Sfx src={asmr.swish} at={SYNC.flip} volume={0.28} />
      <Sfx src={asmr.swishSoft} at={Math.round(TURNS[1][0] + 1)} volume={0.2} />
      <Sfx src={asmr.swishSoft} at={Math.round(TURNS[2][0] + 1)} volume={0.18} />
      {TURNS.map(([, , land], k) => (
        <Sfx key={`land${k}`} src={asmr.tap(k + 1)} at={Math.round(land)} volume={0.1 + 0.03 * k} />
      ))}
      <Sfx src={asmr.swishLong} at={SYNC.lift} volume={0.16} />
      {POST_FLIGHT.map(([, P], i) => (
        <Sfx key={`pp${i}`} src={asmr.pop(i)} at={Math.round(P - 1)} volume={0.14 + 0.02 * i} />
      ))}
      {[0, 3, 6].map((d, i) => (
        <Sfx key={`wv${i}`} src={asmr.tick(i)} at={SYNC.wave + d} volume={0.07} />
      ))}
      <Sfx src={asmr.chimeLow} at={SYNC.memory} volume={0.3} />
      {[78, 81, 84, 87].map((f, i) => (
        <Sfx key={`tr${f}`} src={asmr.tick(i)} at={f} volume={0.06} />
      ))}
      <Sfx src={asmr.thump} at={92} volume={0.12} />
      <Sfx src={asmr.swishSoft} at={SYNC.give} volume={0.18} />
      <Sfx src={asmr.pop(5)} at={SYNC.eye} volume={0.34} />
      <Sfx src={asmr.sparkle} at={SYNC.ink} volume={0.3} />
      <Sfx src={asmr.tick(2)} at={122} volume={0.12} />
      <Sfx src={asmr.tap(2)} at={130} volume={0.12} />
      <Sfx src={asmr.pop(4)} at={SYNC.spark} volume={0.28} />
      <Sfx src={asmr.tick(3)} at={SYNC.grin} volume={0.16} />
      <Sfx src={asmr.tap(1)} at={152} volume={0.1} />
      <Sfx src={asmr.tap(3)} at={156} volume={0.1} />
      <Sfx src={asmr.pop(3)} at={SYNC.take} volume={0.2} />
      {[0, 2, 4].map((d, i) => (
        <Sfx key={`ph${d}`} src={asmr.tick(i)} at={SYNC.phone + d} volume={0.09} />
      ))}
      <Sfx src={asmr.tap(0)} at={173} volume={0.12} />
      <Sfx src={asmr.tap(2)} at={179} volume={0.14} />
      <Sfx src={asmr.pop(2)} at={182} volume={0.16} />
      <Sfx src={asmr.tap(1)} at={206} volume={0.1} />
      <Sfx src={asmr.tick(0)} at={SYNC.friends} volume={0.12} />
    </>
  );

  const screen = (
    <>
      {SUPERS.map((s) => (
        <Super key={s.text} text={s.text} at={s.at} out={s.out} x={s.x} y={s.y} size={s.size} />
      ))}
    </>
  );

  return (
    <Paper cam={cam} screen={screen} sfx={sfx}>
      {/* the current page: the copies (until the pages land over them) */}
      {frame < TURNS[2][2] ? <CopyPile /> : null}

      {/* the earlier pages, turning back over the spine; then the page of posts, flat */}
      {RIFFLE.map((cards, k) =>
        sheetOn(k) ? (
          <PageTurn key={`turn${k}`} page={PAGE} p={ps[k]} spine="left">
            <PageOfPosts cards={cards} t={t} frame={frame} />
          </PageTurn>
        ) : null,
      )}
      {sheetOn(2) ? (
        <PageTurn page={PAGE} p={ps[2]} spine="left">
          {pageC(false)}
        </PageTurn>
      ) : null}
      {landedAll ? pageC(true) : null}
      <Gutter />

      {/* the swirl's far side passes behind the creator */}
      {frame >= SYNC.lift && frame < SYNC.memory + 2 ? <Swirl f={frame} centre={centre} layer="back" /> : null}

      <Friend
        x={m.x}
        hand={hand}
        roll={m.roll}
        reach={m.reach}
        look={m.look}
        smile={m.smile}
        t={frame}
        lean={m.lean}
        squash={m.squash}
        lift={m.lift}
        shiver={shiver}
        wobble={wob}
        ink={inkAt(frame)}
        puff={m.puff}
        blink={m.blink}
        eye={eye}
        holds={holds}
      />

      <Creator x={root[0]} y={root[1]} pose={pose} expr={faceAt(t)} t={t} track={bodyAt} shadow={0} seed="creator" />

      {/* the idea in its hands, growing into the memory */}
      {inHands ? <MemoryDot x={dotAt(t)[0]} y={dotAt(t)[1]} f={frame} done={SYNC.memory} /> : null}
      {frame >= SYNC.lift && frame < SYNC.memory + 2 ? <Swirl f={frame} centre={centre} layer="front" /> : null}

      {/* the memory floats into the lens */}
      {flying ? <IdeaDot x={flyPos[0]} y={flyPos[1]} r={lerp(memoryR(SYNC.give), memoryR(SYNC.give) * 0.7, flyU)} t={frame} glow={1.6} bob={0} wobble={1.3} seed={9} /> : null}
      {frame >= SYNC.eye && frame < SYNC.eye + 12 ? <Ping x={irisWorld[0]} y={irisWorld[1]} r0={56} r1={120} p={(frame - SYNC.eye) / 12} count={9} seed={55} w={6} /> : null}

      {/* the spark, in the creator's hand and then floating over it as it performs */}
      {taken ? <IdeaDot x={sparkWorld[0]} y={sparkWorld[1]} r={12} t={frame} bob={floatK * 2} glow={1.2} seed={61} /> : null}
      {[186, 199, 214].map((f, i) => (
        <Sparkle key={f} x={sparkWorld[0] + [30, -30, 24][i]} y={sparkWorld[1] + [-24, -8, 26][i]} r={[13, 10, 12][i]} p={(frame - f) / 9} seed={`ss${i}`} />
      ))}
      {[SYNC.inked + 1, SYNC.inked + 5].map((f, i) => (
        <Sparkle key={`ms${f}`} x={irisWorld[0] + [-74, 70][i]} y={irisWorld[1] + [-70, -40][i]} r={[18, 14][i]} p={(frame - f) / 10} seed={`mi${i}`} />
      ))}
    </Paper>
  );
};

/** The machine's eye at rest: the memory over its lens's iris (Memory's `eye`, settled). */
export const EYE = { r: 19, glow: 0.55, wobble: 0.8, seed: 9 } as const;

const LAST = twos(LEN - 1);
const lastMachine = machineAt(LAST);
const lastFrame = friendFrame(lastMachine);
const lastStamp = lastFrame.toLocal(lastMachine.reach);

/**
 * What Next picks up on its first frame: the two of them on the page, friends. World px, the floor y 0,
 * the notebook's spine at memory/plan SPINE_X (the right-hand page runs from it, memory/plan PAGE).
 * - `creator`: its mark (facing right, toward the machine), its pose and face at the last drawing.
 * - `machine`: facing left (the kit's Machine mirrored, memory/Friend), in ink (hand 1), smiling, its eye
 *   the memory (EYE); `state` is memory/plan machineAt() at the last drawing (draw it with
 *   <Friend {...state} hand={1} …/>); `phone` the phone it holds up on its stamp (centre world px, size).
 * - `spark`: the creator's new idea hovering by its head (world px, radius).
 * - `cam`: the camera's last key (add camera()'s float with CAM_SEED and the film clock).
 * - `super`: "Not instead of you." is still up at the cut; Next finishes its exit (render the same
 *   <Super> with `at` shifted by -LEN and `out={0}`).
 */
export const HANDOFF = {
  creator: { at: C2, pose: bodyAt(LAST), expr: faceAt(LAST), facing: 'right' as const },
  machine: {
    x: lastMachine.x,
    facing: 'left' as const,
    hand: 1,
    smile: 1,
    eye: EYE,
    state: lastMachine,
    phone: { at: lastFrame.toWorld([lastStamp[0] + TRAY_PHONE[0], lastStamp[1] + TRAY_PHONE[1]]), w: PHONE.w, h: PHONE.h },
  },
  spark: { at: (() => { const r = rootAt(LAST); const j = creatorJoints(bodyAt(LAST), { x: r[0], y: r[1] }); return [j.head[0] + 70, j.head[1] - 70] as Pt; })(), r: 12 },
  cam: END_CAM,
  camSeed: CAM_SEED,
  super: SUPERS[2],
  filmFrame: FILM0 + LEN,
} as const;
