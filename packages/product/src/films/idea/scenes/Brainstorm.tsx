import React from 'react';
import { useCurrentFrame } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { CAM_SEED, LEN as NOTHING_LEN, SUPER as NOTHING_SUPER } from './Nothing';
import {
  type Pt,
  Creator,
  Doodle,
  DustPuff,
  FloorShadow,
  INK,
  IdeaDot,
  Paper,
  PaperBall,
  Ping,
  SCRIBBLE,
  Sparkle,
  SpeedLines,
  Super,
  ThoughtCloud,
  camera,
  creatorJoints,
  lerp,
  lerpPt,
  ramp,
  settle,
  springAt,
  twos,
} from '../kit';
import {
  BALLS,
  CLOUD1,
  CLOUD1_MARKS,
  CLOUD3,
  FILM0,
  LEN as PLAN_LEN,
  PILE,
  SHOTS,
  SLOTS,
  SPARK,
  SUPER,
  SYNC as PLAN_SYNC,
  THROWS,
  body,
  bodyAt,
  face,
  handsAt,
  rootAt,
} from './brainstorm/plan';

/**
 * 2 · BRAINSTORM (195 frames). The struggle every maker knows, then the spark. All timing, places and
 * tracks live in brainstorm/plan.ts (SYNC holds the key frames); this file draws them.
 *
 *   0    picks up from Nothing (same camera, pose and float); Nothing's super leaves over frames 0–8
 *   3    a little rise on its toes… 8 plops down cross-legged (squash), 15 hand on chin: the Thinker
 *   11   thought bubbles; 15 the cloud pops; 16–29 it fills: a question mark, a tangle, an arrow, the
 *        light-bulb cliché… 30 crossed out. A "hmph" (frustrated hold to 37)
 *   40   reaches up; 43 squeezes the thought into a ball (the cloud flies into its hands, crumpling);
 *        47 winds up; 48 throws it over its shoulder (multiples); it lands behind it at 57
 *   49   a second cloud pops and fills at once; 55 crumpled, 58 thrown (lands 65)
 *   59   the frenzy: arms a blur, 28 drafts in a fountain over its shoulder; the pile becomes a mountain
 *   72   spent: slumped, puffing, a sweat drop; 76 the take: it turns and stares at the mountain (held)
 *   81   up, and pacing: out to the right, 91 a turn, back again, hand on chin
 *   103  dives into a headstand (106), holds it, squinting, legs wobbling; 111 topples; 116 flat on its
 *        back by the mountain, staring up (blink 120)
 *   117  bubbles rise from its head; 121 a new cloud, a faint tangle in it
 *   126  PING: a tiny blue spark in the cloud; "Something out of nothing." starts printing
 *   128  "!" (the cap hops off its head); 130 the cloud pops and leaves the spark hanging in the air
 *   133  it coils, 135 crouches, 137 springs up (stretch, multiples)
 *   144  CATCH: both hands close on the spark up ahead of it; a ping, a soft chime; the full stop lands
 *   151  lands squashed, 155 up, 159 holds the spark high: the mountain left, the creator, the line right
 *   159  the hold: a breath, a gaze up at the spark, then at us; two hops of joy (172, 181); sparkles;
 *        the camera pushes in. The line is legible 144 → 195 (51 frames ≥ readFrames 50).
 */
export const LEN = PLAN_LEN;
export const SYNC = PLAN_SYNC;

/* ---------------------------------------------------------------- drafts */

/** One thrown draft at drawing time t: in the hands, in the air, or on the pile. */
const draftAt = (i: number, t: number) => {
  const th = THROWS[i];
  const slot = SLOTS[th.slot];
  const releaseT = twos(th.release);
  if (t < releaseT) {
    // the two proper drafts are crumpled in its hands first
    const held = i === 0 ? t >= 45 : i === 1 ? t >= 56 : false;
    if (!held) return null;
    const h = handsAt(t);
    return { x: h[0], y: h[1] - 4, r: slot.r * 0.9, rot: t * 9, squash: 0, flying: false, landed: false };
  }
  const from = handsAt(releaseT);
  if (t < th.land) {
    const u = (t - releaseT) / (th.land - releaseT);
    const dx = slot.x - from[0];
    const arc = 120 + Math.abs(dx) * 0.32;
    return {
      x: lerp(from[0], slot.x, u),
      y: lerp(from[1], slot.y, u) - arc * 4 * u * (1 - u),
      r: slot.r,
      rot: slot.rot - 540 * (1 - u),
      squash: 0,
      flying: true,
      landed: false,
    };
  }
  const since = t - th.land;
  const squash = since < 2 ? 0.28 : since < 4 ? -0.06 : 0;
  return { x: slot.x, y: slot.y - (since >= 2 && since < 4 ? 5 : 0), r: slot.r, rot: slot.rot + settle(t, th.land, 5, i), squash, flying: false, landed: true };
};

/* ---------------------------------------------------------------- scene */

export const Brainstorm: React.FC = () => {
  const frame = useCurrentFrame();
  const t = twos(frame);
  const cam = camera(frame, SHOTS, 1, CAM_SEED, FILM0 + frame);
  const root = rootAt(t);
  const pose = bodyAt(t);
  const j = creatorJoints(pose, { x: root[0], y: root[1] });
  const headTop: Pt = [j.head[0], j.head[1] - j.headR[1]];

  // drafts
  const drafts = THROWS.map((_, i) => draftAt(i, t));
  const landedCount = drafts.filter((d) => d?.landed).length;

  // cloud 1: bubbles 11–15, pops 15, fills, crumpled 41–45 into its hands
  const c1pop = springAt(t, PLAN_SYNC.cloud, 1.5, 0.42);
  const c1crumple = ramp(t, PLAN_SYNC.crumple, 45, 'in');
  const crumpleTo = handsAt(45);
  // cloud 2: pops fast at 49, filled at once, crumpled 53–56
  const c2pop = springAt(t, 49, 2, 0.45);
  const c2crumple = ramp(t, 53, 56, 'in');
  const crumpleTo2 = handsAt(56);
  // cloud 3: over it as it lies there; bursts at the catch
  const c3pop = springAt(t, PLAN_SYNC.cloud3, 1.4, 0.45);
  const burst = t >= PLAN_SYNC.burst ? Math.min(1, (t - PLAN_SYNC.burst) / 4) : 0;

  const m = CLOUD1_MARKS;
  const prog = (a: readonly number[]) => ramp(t, a[0], a[1], 'linear');
  const sw = INK.w * INK.scribble;

  // the spark: born in cloud 3, left hanging when the cloud pops, caught at 144, then carried in the
  // front hand (the hands are together at the catch, and the front one raises it)
  const caught = frame >= PLAN_SYNC.catch;
  const hang = frame >= PLAN_SYNC.burst ? Math.sin((frame - PLAN_SYNC.burst) * 0.32) * 3 * (1 - ramp(frame, PLAN_SYNC.leap, PLAN_SYNC.catch)) : 0;
  const sparkPos: Pt = caught ? lerpPt(handsAt(t), j.handF, ramp(t, PLAN_SYNC.catch, PLAN_SYNC.catch + 4, 'inOut')) : [SPARK[0], SPARK[1] + hang];

  const sfx = (
    <>
      <Sfx src={asmr.tap(1)} at={PLAN_SYNC.sit} volume={0.3} />
      <Sfx src={asmr.pop(0)} at={PLAN_SYNC.cloud} volume={0.26} />
      {[16, 19, 22, 25, 27].map((f, i) => (
        <Sfx key={`s${f}`} src={asmr.tick(i)} at={f} volume={0.13} />
      ))}
      <Sfx src={asmr.tap(3)} at={PLAN_SYNC.cross} volume={0.24} />
      <Sfx src={asmr.tick(2)} at={43} volume={0.2} />
      <Sfx src={asmr.tick(0)} at={45} volume={0.18} />
      <Sfx src={asmr.swish} at={PLAN_SYNC.toss1} volume={0.2} />
      <Sfx src={asmr.tap(2)} at={PLAN_SYNC.land1} volume={0.22} />
      <Sfx src={asmr.pop(1)} at={49} volume={0.18} />
      <Sfx src={asmr.swish} at={PLAN_SYNC.toss2} volume={0.18} />
      <Sfx src={asmr.tap(0)} at={PLAN_SYNC.land2} volume={0.2} />
      <Sfx src={asmr.swishLong} at={PLAN_SYNC.flurry} volume={0.16} />
      {THROWS.slice(2).map((th, i) =>
        i % 3 === 0 ? <Sfx key={`l${i}`} src={asmr.tap(i)} at={Math.round(th.land)} volume={0.1 + 0.02 * (i % 2)} /> : null,
      )}
      <Sfx src={asmr.tap(1)} at={PLAN_SYNC.stand + 3} volume={0.18} />
      {[86, 91, 95, 99].map((f, i) => (
        <Sfx key={`w${f}`} src={asmr.tick(i)} at={f} volume={0.09} />
      ))}
      <Sfx src={asmr.tap(3)} at={PLAN_SYNC.headstand} volume={0.2} />
      <Sfx src={asmr.thump} at={PLAN_SYNC.lie} volume={0.15} />
      <Sfx src={asmr.pop(0)} at={PLAN_SYNC.cloud3} volume={0.16} />
      <Sfx src={asmr.pop(5)} at={PLAN_SYNC.spark} volume={0.42} />
      <Sfx src={asmr.tick(3)} at={PLAN_SYNC.bang} volume={0.2} />
      <Sfx src={asmr.swish} at={PLAN_SYNC.leap} volume={0.26} />
      <Sfx src={asmr.pop(3)} at={PLAN_SYNC.catch} volume={0.34} />
      <Sfx src={asmr.chimeLow} at={PLAN_SYNC.catch + 1} volume={0.3} />
      <Sfx src={asmr.thump} at={PLAN_SYNC.land} volume={0.2} />
      <Sfx src={asmr.tap(2)} at={PLAN_SYNC.land} volume={0.2} />
    </>
  );

  const screen = (
    <>
      <Super
        text={NOTHING_SUPER.text}
        at={NOTHING_SUPER.at - NOTHING_LEN}
        x={NOTHING_SUPER.x}
        y={NOTHING_SUPER.y}
        size={NOTHING_SUPER.size}
        stopAt={NOTHING_SUPER.stopAt - NOTHING_LEN}
        out={0}
      />
      <Super text={SUPER.text} at={SUPER.at} x={SUPER.x} y={SUPER.y} size={SUPER.size} stopAt={SUPER.stopAt} />
    </>
  );

  return (
    <Paper cam={cam} screen={screen} sfx={sfx}>
      {/* the pile: a shadow that spreads as it grows, and every draft that has landed */}
      <FloorShadow x={PILE.x} y={3} rx={60 + 150 * Math.min(1, landedCount / BALLS)} o={Math.min(1, landedCount / 4)} />
      {drafts.map((d, i) =>
        d && d.landed ? <PaperBall key={`p${i}`} x={d.x} y={d.y} r={d.r} rot={d.rot} squash={d.squash} seed={SLOTS[THROWS[i].slot].seed} /> : null,
      )}

      {/* thought cloud 1: the tangle of a thought that won't come */}
      {t >= 11 && t < 45 ? (
        <ThoughtCloud x={CLOUD1.x} y={CLOUD1.y} w={CLOUD1.w} h={CLOUD1.h} pop={c1pop} from={headTop} bubbles={ramp(t, 11, 15, 'linear')} crumple={c1crumple} to={crumpleTo} seed="c1">
          <Doodle paths={SCRIBBLE.question(m.question.c[0], m.question.c[1], m.question.size)} draw={prog(m.question.at)} w={sw} seed="q1" />
          <Doodle paths={[SCRIBBLE.tangle('t1', m.tangle.c[0], m.tangle.c[1], m.tangle.rx, m.tangle.ry, 110)]} draw={prog(m.tangle.at)} w={sw} seed="t1" />
          <Doodle paths={SCRIBBLE.arrow(m.arrow.from, m.arrow.to, 0.35, 14)} draw={prog(m.arrow.at)} w={sw} seed="a1" />
          <Doodle paths={SCRIBBLE.bulb(m.bulb.c[0], m.bulb.c[1], m.bulb.size)} draw={prog(m.bulb.at)} w={sw} seed="b1" />
          <Doodle paths={SCRIBBLE.cross(m.cross.c[0], m.cross.c[1], m.cross.size, 'x1')} draw={prog(m.cross.at)} w={INK.w * 0.8} seed="x1" />
        </ThoughtCloud>
      ) : null}

      {/* thought cloud 2: another go, crossed out before it's finished */}
      {t >= 49 && t < 56 ? (
        <ThoughtCloud x={CLOUD1.x - 10} y={CLOUD1.y + 8} w={CLOUD1.w * 0.9} h={CLOUD1.h * 0.9} pop={c2pop} from={headTop} bubbles={1} crumple={c2crumple} to={crumpleTo2} seed="c2" bumps={8}>
          <Doodle paths={[SCRIBBLE.spiral(-62, 0, 38, 2.6, 's2')]} draw={ramp(t, 50, 53, 'linear')} w={sw} seed="s2" />
          <Doodle paths={[SCRIBBLE.zigzag([4, -40], [96, -30], 5, 10)]} draw={ramp(t, 51, 54, 'linear')} w={sw} seed="z2" />
          <Doodle paths={SCRIBBLE.question(52, 34, 54)} draw={ramp(t, 52, 55, 'linear')} w={sw} seed="q2" />
        </ThoughtCloud>
      ) : null}

      {/* the frenzy's speed lines behind its arms */}
      {t >= PLAN_SYNC.flurry && t < PLAN_SYNC.flurryEnd ? <SpeedLines x={handsAt(t)[0]} y={handsAt(t)[1]} dir={-35} len={60} count={3} spread={30} seed={`fz${t}`} /> : null}

      <Creator x={root[0]} y={root[1]} pose={pose} expr={face(t)} t={t} track={body} shadow={0} seed="creator" />

      {/* drafts in flight (and in its hands) */}
      {drafts.map((d, i) =>
        d && !d.landed ? <PaperBall key={`f${i}`} x={d.x} y={d.y} r={d.r} rot={d.rot} seed={SLOTS[THROWS[i].slot].seed} /> : null,
      )}
      {drafts.map((d, i) => {
        const th = THROWS[i];
        return d && d.landed && t - th.land < 6 && i < 2 ? <DustPuff key={`d${i}`} x={d.x} y={d.y + d.r * 0.6} p={(t - th.land) / 8} seed={`dp${i}`} size={10} count={3} /> : null;
      })}

      {/* thought cloud 3: over it as it lies on the page */}
      {t >= 117 && burst < 1 ? (
        <g opacity={1 - burst}>
          <ThoughtCloud
            x={CLOUD3.x}
            y={CLOUD3.y}
            w={CLOUD3.w}
            h={CLOUD3.h}
            pop={c3pop * (1 + burst * 0.18)}
            from={[j.head[0] + 6, j.head[1] - j.headR[1] * 0.7]}
            bubbles={ramp(t, 117, PLAN_SYNC.cloud3, 'linear')}
            seed="c3"
          >
            <g opacity={0.75}>
              <Doodle paths={[SCRIBBLE.tangle('t3', 40, 6, 62, 46, 90)]} draw={ramp(t, 122, 127, 'linear')} w={sw} seed="t3" />
              <Doodle paths={SCRIBBLE.question(-92, 20, 46)} draw={ramp(t, 123, 126, 'linear')} w={sw} seed="q3" />
            </g>
          </ThoughtCloud>
        </g>
      ) : null}
      {burst > 0 && burst < 1 ? <Ping x={CLOUD3.x} y={CLOUD3.y} r0={110} r1={190} p={burst} count={9} seed={31} w={6} /> : null}
      <DustPuff x={CLOUD3.x - 80} y={CLOUD3.y + 30} p={(t - PLAN_SYNC.burst) / 10} seed="pf1" size={18} count={5} dir={-40} />
      <DustPuff x={CLOUD3.x + 90} y={CLOUD3.y - 10} p={(t - PLAN_SYNC.burst) / 10} seed="pf2" size={16} count={4} dir={60} />

      {/* the spark: the only colour, pinging in the cloud, caught, held high */}
      {frame >= PLAN_SYNC.spark ? (
        <IdeaDot x={sparkPos[0]} y={sparkPos[1]} r={caught ? 17 : 12 + 2 * ramp(frame, PLAN_SYNC.burst, PLAN_SYNC.leap)} t={frame} born={PLAN_SYNC.spark} bob={caught ? 0 : 2} glow={caught ? 1.35 : 1.1} seed={7} />
      ) : null}
      {caught && frame < PLAN_SYNC.catch + 10 ? <Ping x={sparkPos[0]} y={sparkPos[1]} r0={22} r1={64} p={(frame - PLAN_SYNC.catch) / 10} count={8} seed={12} w={5} /> : null}
      {[164, 177, 189].map((f, i) => (
        <Sparkle key={f} x={sparkPos[0] + [34, -38, 26][i]} y={sparkPos[1] + [-30, -12, 30][i]} r={[16, 12, 14][i]} p={(frame - f) / 9} seed={`sp${i}`} />
      ))}
    </Paper>
  );
};
