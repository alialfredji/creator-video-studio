import React from 'react';
import { spring, useCurrentFrame } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { type Pt, Creator, GRID, GRID_DOT, IdeaDot, PAPER, PageTurn, Paper, Ping, Super, camera, lerp, lerpPt, ramp, toScreen, toWorld, twos } from '../kit';
import { HANDOFF as NEXT } from './Next';
import { EYE, Friend } from './close/handin';
import { Gutter } from './close/Gutter';
import { CardType, cardLayout } from './close/Lockup';
import {
  CARD_CAM,
  CARD_ZOOM,
  FILM0,
  FLYER,
  JOINERS,
  LEN as PLAN_LEN,
  PILL_SPRING,
  SHOTS,
  SYNC as PLAN_SYNC,
  TAGLINE,
  body,
  bodyAt,
  face,
  flightAt,
  gridNear,
  machineAt,
} from './close/mark-plan';
import { PAGE, SEAT } from './close/world';

/**
 * 8 · THE MARK (90 frames). The end card, on the page. All timing and places are in close/mark-plan.ts
 * (SYNC holds the key frames) and the card's type in close/Lockup.tsx; this file draws them.
 *
 *   0    picks up Next's last frame: the two friends, the new idea between them, the line still up (it
 *        leaves over frames 0–8)
 *   0    the idea gathers itself (a squat); the camera starts to pull back and up out of Next's push
 *   4    it lifts off its grid dot (a grey dot grows back where it was) and rises through the gap between
 *        them and over the machine, keeping its size on screen while the page recedes (a soft swish)
 *   12   a grid dot up by it turns blue (a small ping, a pop) and slides into the mark's top; 14 another,
 *        its bottom right
 *   19   the idea docks bottom left: the mark is whole, lib/Logo's geometry exactly (a warm chime)
 *   18   "Mysocial" prints beside it (in by 24, held 66); 19 "Bring your AI. We bring the memory." under
 *        it (in by 25, held 65)
 *   22   the camera has settled: the page is the end card, the friends small in its lower-left corner,
 *        looking up at the mark
 *   26   they turn to us and wave (the machine with its stamp); 30 mysocial.io pops in (its spring done
 *        by 42, held 48); 36 the machine's eye shuts in a smile
 *   62   the waves wind down; the card's slow push to the end
 *   90   end, clean
 */
export const LEN = PLAN_LEN;
export const SYNC = PLAN_SYNC;

/** The handheld float carries on from Next (same seed, the film's clock). */
const CAM_SEED = NEXT.camSeed;
/** Memory's clock, continued, for the machine's eye. */
const MEM0 = NEXT.memClock;
/** The page, as tall as the card needs (Memory's stops at y -1300, which the card would just show). */
const TALL = { ...PAGE, y0: PAGE.y0 - 1600 };

export const Mark: React.FC = () => {
  const frame = useCurrentFrame();
  const t = twos(frame);
  const cam = camera(frame, SHOTS, 1, CAM_SEED, FILM0 + frame);
  const L = cardLayout(TAGLINE);
  const world = (p: Pt) => toWorld(CARD_CAM, p);
  const dots = L.dots.map(world);
  // the mark's dots keep their size on screen while the page recedes under them; once the camera has
  // settled they are printed on the page, so the card's slow push scales them with the type
  const zRef = Math.exp(lerp(Math.log(cam.zoom), Math.log(CARD_ZOOM), ramp(frame, SYNC.mark - 2, SYNC.settled, 'inOut')));
  const rWorld = (rScreen: number) => rScreen / zRef;

  /* ---- the idea: gathers, lifts off, rises into the mark (on screen between its spot and its place) */
  const docked = frame >= SYNC.mark;
  const fl = flightAt(frame, toScreen(cam, NEXT.idea.at), toScreen(cam, dots[FLYER]));
  const flyAt: Pt = docked ? dots[FLYER] : toWorld(cam, fl.at);
  const rFly = lerp(NEXT.idea.r * NEXT.cam.zoom, L.dotR, ramp(frame, SYNC.rise, SYNC.mark, 'inOut'));
  // the grid dot it leaves behind grows back
  const left = frame >= SYNC.rise ? GRID_DOT * Math.min(1, (frame - SYNC.rise) / 6) : 0;

  /* ---- two more grid dots by it turn blue and slide into the mark */
  const joiners = JOINERS.map(({ i, at }) => {
    const cell = gridNear(dots[i]);
    const from: Pt = [cell[0] * GRID, cell[1] * GRID];
    return { i, at, cell, pos: lerpPt(from, dots[i], ramp(frame, at + 1, at + 8, 'inOut')) };
  });

  const m = machineAt(t);
  const pill = spring({ frame: frame - SYNC.pill, fps: 30, config: { damping: 14, mass: 0.45, stiffness: 200 }, durationInFrames: PILL_SPRING });

  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={SYNC.rise} volume={0.16} />
      <Sfx src={asmr.pop(2)} at={SYNC.join1 + 1} volume={0.13} />
      <Sfx src={asmr.pop(4)} at={SYNC.join2 + 1} volume={0.13} />
      {/* the mark is whole: one warm, quiet chime (the music's button goes here) */}
      <Sfx src={asmr.chimeLow} at={SYNC.mark} volume={0.16} />
    </>
  );

  const screen = (
    <>
      <Super text={NEXT.super.text} at={NEXT.super.at} x={NEXT.super.x} y={NEXT.super.y} size={NEXT.super.size} stopAt={NEXT.super.stopAt} out={0} />
      <CardType L={L} cam={cam} world={world} k={1 / CARD_ZOOM} frame={frame} nameAt={SYNC.name} tagAt={SYNC.tagline} pillAt={SYNC.pill} pill={pill} tagline={TAGLINE} />
    </>
  );

  return (
    <Paper cam={cam} hide={[NEXT.idea.cell, ...joiners.map((j) => j.cell)]} sfx={sfx} screen={screen}>
      {/* the turned page on the left, the gutter (both taller than Memory's page: the card shows more of it) */}
      <PageTurn page={TALL} p={1} spine="left" />
      <Gutter y0={TALL.y0} y1={TALL.y1} />
      {/* the grid dot the idea came from */}
      {left > 0 ? <circle cx={NEXT.idea.at[0]} cy={NEXT.idea.at[1]} r={left} fill={PAPER.grid} /> : null}

      <Friend
        x={m.x}
        hand={1}
        roll={m.roll}
        reach={m.reach}
        look={m.look}
        smile={m.smile}
        t={MEM0 + frame}
        lean={m.lean}
        squash={m.squash}
        lift={m.lift}
        blink={m.blink}
        eye={(iris) => <IdeaDot x={iris[0]} y={iris[1]} r={EYE.r} t={MEM0 + frame} glow={m.glow} bob={0} wobble={EYE.wobble} seed={EYE.seed} />}
      />
      <Creator x={SEAT[0]} y={SEAT[1]} pose={bodyAt(t)} expr={face(t)} t={t} track={body} smear={false} shadow={0} seed="creator" />

      {/* the mark: two joiners from the grid, and the idea docking */}
      {joiners.map((j) => (
        <IdeaDot key={j.i} x={j.pos[0]} y={j.pos[1]} r={rWorld(L.dotR)} t={frame} born={j.at} fromGrid ping={false} glow={0.7} wobble={0.8 * (1 - ramp(frame, j.at + 6, j.at + 14))} bob={0} seed={80 + j.i} />
      ))}
      {/* a small, quick ping as each one turns blue (kept tight: the name prints beside them) */}
      {joiners.map((j) => {
        const p = (frame - j.at - 1) / 7;
        const r = rWorld(L.dotR);
        return p > 0 && p < 1 ? <Ping key={`p${j.i}`} x={j.pos[0]} y={j.pos[1]} r0={r * 1.25} r1={r * 1.95} p={p} count={6} seed={84 + j.i} w={rWorld(5)} /> : null;
      })}
      <IdeaDot
        x={flyAt[0]}
        y={flyAt[1] + fl.squat * rWorld(rFly) * 0.4}
        r={rWorld(rFly)}
        t={frame}
        glow={lerp(1, 0.7, ramp(frame, SYNC.mark - 4, SYNC.mark + 4))}
        wobble={0.6 * (1 - ramp(frame, SYNC.mark - 4, SYNC.mark + 2))}
        bob={0}
        ping={false}
        scale={1 + fl.squat * 0.2 + 0.08 * Math.sin(fl.u * Math.PI)}
        seed={NEXT.idea.seed}
      />
    </Paper>
  );
};
