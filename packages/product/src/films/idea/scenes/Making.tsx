import React from 'react';
import { useCurrentFrame } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { CAM_SEED } from './Nothing';
import { LEN as BRAINSTORM_LEN, SLOTS, SUPER as BRAINSTORM_SUPER } from './brainstorm/plan';
import {
  type Pose,
  type Pt,
  Creator,
  Doodle,
  DustPuff,
  EXPR,
  FloorShadow,
  INK,
  IdeaDot,
  IdeaShape,
  LaughLines,
  Mic,
  PAPER,
  POSES,
  PageTurn,
  Paper,
  PaperBall,
  Pencil,
  Phone,
  Ping,
  SpeedLines,
  Stroke,
  Super,
  camera,
  creatorJoints,
  lerp,
  lerpPt,
  mirror,
  place,
  ramp,
  roundRect,
  twos,
  withPose,
} from '../kit';
import { CardOnPage, PageOfPosts } from './making/page';
import {
  C1,
  C3,
  END_CAM,
  FILM0,
  FINAL,
  HOME,
  LEN as PLAN_LEN,
  MIC_AT,
  MIC_SIZE,
  OVATION,
  PAGE1,
  PAGE_CAM,
  PROUD,
  PULL_BOT,
  PULL_TOP,
  RIFFLE,
  SHOTS,
  SING_MIC,
  SUPER,
  SYNC as PLAN_SYNC,
  WRITE_AT,
  WRITE_LINES,
  body,
  face,
  handFAt,
  micDrawAt,
  micPen,
  writeDrawAt,
  writePen,
  zipAt,
} from './making/plan';

/**
 * 3 · MAKING (180 frames). The idea becomes things, the things become posts, the posts move people.
 * Timing, places and tracks: making/plan.ts (SYNC). The page of posts and its audience: making/page.tsx.
 *
 *   0    picks up from Brainstorm (same camera, the spark held high); its super leaves over frames 0–8
 *   4    brings the spark down into cupped hands and looks at it (the camera comes in close)
 *   12   pulls it: one hand up, one down, the dot stretches like taffy into a tall blue slab…
 *   20   …which opens into a frame; 22–27 ink draws a phone over it, the blue shrinks to its record light
 *   28   films itself: phone up, a wave, a grin; on the screen a tiny creator waves back
 *   41   the phone pops into a post card that flies onto the page beside it; 46 pinned; two tiny people pop
 *        up behind it (heart hands, a cheer)
 *   44   the idea hops back to its fingertip; 49–58 it draws a mic in the air, the ink trailing the dot
 *   60   sings into it (eyes shut, laugh lines); 70 the mic pops into a card, 74 pinned (a laugh, a clap)
 *   77   writes, the idea glowing at the pencil's tip; 89 the writing flies up high, 93 pinned (a tear,
 *        a hand on a heart)
 *   96   the idea zips across the page and posts land everywhere it passes, each with its people: the
 *        camera pulls back to the whole page; "Everything that moved people." prints across the top
 *   118  the pages riffle (four turns in under a second): a career of full pages
 *   139  the last page, full of posts and people reacting, the creator among them, proud, the idea held at
 *        its chest; 146 a standing ovation ripples out across the page from it; 150 it takes a small bow;
 *        the camera pushes in. Scene 4's machine slides onto THIS page: HANDOFF.
 */
export const LEN = PLAN_LEN;
export const SYNC = PLAN_SYNC;

/* --------------------------------------------------------- page one's world */

/** The idea at drawing time t (world px) and its size, on page one. */
const ideaAt = (t: number): { at: Pt; r: number } | null => {
  const j = creatorJoints(body(t), { x: HOME[0], y: HOME[1] });
  const mid = lerpPt(j.handF, j.handB, 0.5);
  if (t < PLAN_SYNC.stretch) return { at: lerpPt(j.handF, mid, ramp(t, 0, PLAN_SYNC.look + 4)), r: 17 };
  if (t < PLAN_SYNC.phone + 2) return null; // it is the stretched shape now
  if (t < PLAN_SYNC.card1) return { at: phoneAt(t).rec, r: 6 };
  if (t < PLAN_SYNC.mic) {
    // hops from the vanished phone back to its fingertip
    const u = ramp(t, PLAN_SYNC.card1, PLAN_SYNC.mic - 1, 'inOut');
    const a = phoneAt(PLAN_SYNC.card1 - 1).rec;
    const p = lerpPt(a, j.handF, u);
    return { at: [p[0], p[1] - Math.sin(u * Math.PI) * 40], r: lerp(6, 10, u) };
  }
  if (t < PLAN_SYNC.sing) return { at: micPen(t), r: 10 };
  if (t < PLAN_SYNC.card2) return { at: micHeadAt(t), r: 8 };
  if (t < PLAN_SYNC.write) {
    const u = ramp(t, PLAN_SYNC.card2, PLAN_SYNC.write - 1, 'inOut');
    const p = lerpPt(micHeadAt(PLAN_SYNC.card2 - 1), j.handF, u);
    return { at: [p[0], p[1] - Math.sin(u * Math.PI) * 36], r: 8 };
  }
  if (t < PLAN_SYNC.card3) return { at: writePen(t), r: 6.5 };
  if (t < PLAN_SYNC.fill) {
    const u = ramp(t, PLAN_SYNC.card3, PLAN_SYNC.fill, 'inOut');
    return { at: lerpPt(writePen(PLAN_SYNC.card3 - 1), j.handF, u), r: lerp(6.5, 12, u) };
  }
  return { at: zipAt(t), r: 12 };
};

/** The stretched idea between its hands: centre, width, height. */
const slabAt = (t: number) => {
  const j = creatorJoints(body(t), { x: HOME[0], y: HOME[1] });
  const top = lerpPt(j.handF, PULL_TOP, 0.25);
  const bot = lerpPt(j.handB, PULL_BOT, 0.25);
  return { c: lerpPt(top, bot, 0.5) };
};

/** The phone: made exactly where the stretched idea was, then raised into its hand to film. */
const phoneAt = (t: number) => {
  const h = handFAt(t);
  const held: Pt = [h[0] + 6, h[1] - 60];
  const made = slabAt(Math.min(t, PLAN_SYNC.phone + 2)).c;
  const u = ramp(t, PLAN_SYNC.phone + 2, PLAN_SYNC.film + 1, 'inOut');
  const c = lerpPt(made, held, u);
  const rot = -8 * u;
  return { c, rot, rec: place([[30, -64]], c, rot)[0] };
};

/** The mic: drawn in the air at MIC_AT, then snatched to its mouth to sing. */
const micHeadAt = (t: number): Pt => (t < PLAN_SYNC.sing - 1 ? MIC_AT : lerpPt(MIC_AT, SING_MIC.head, ramp(t, PLAN_SYNC.sing - 1, PLAN_SYNC.sing + 1, 'snap')));
const micRotAt = (t: number) => lerp(0, SING_MIC.rot, ramp(t, PLAN_SYNC.sing - 1, PLAN_SYNC.sing + 1, 'snap'));

/** The stretching idea: the dot pulled long between its hands into a phone-shaped slab, then a frame. */
const Stretch: React.FC<{ t: number }> = ({ t }) => {
  if (t < PLAN_SYNC.stretch || t >= PLAN_SYNC.phone + 6) return null;
  const u = ramp(t, PLAN_SYNC.stretch, PLAN_SYNC.stretch + 8, 'over');
  const c = slabAt(Math.min(t, PLAN_SYNC.phone + 2)).c;
  const h = Math.max(34, lerp(34, 176, u));
  const w = Math.max(34, lerp(34, 96, ramp(t, PLAN_SYNC.stretch + 3, PLAN_SYNC.stretch + 9, 'over')));
  const r = Math.min(w, h) / 2 - lerp(0, Math.min(w, h) / 2 - 19, ramp(t, PLAN_SYNC.stretch + 4, PLAN_SYNC.stretch + 10));
  const wob = 1 + 0.06 * Math.sin(t * 1.3) * (1 - ramp(t, PLAN_SYNC.phone - 2, PLAN_SYNC.phone + 2));
  const outer = roundRect(c[0] - (w * wob) / 2, c[1] - h / 2, w * wob, h, r);
  // it opens into a frame, then fades as the ink phone takes over
  const th = lerp(w / 2, 7, ramp(t, PLAN_SYNC.phone - 4, PLAN_SYNC.phone, 'in'));
  const hole = th < w / 2 - 1 ? roundRect(c[0] - (w * wob) / 2 + th, c[1] - h / 2 + th, w * wob - th * 2, h - th * 2, Math.max(4, r - th)) : undefined;
  const fade = 1 - ramp(t, PLAN_SYNC.phone - 1, PLAN_SYNC.phone + 2);
  return <IdeaShape pts={outer} hole={hole} opacity={fade} glow={1.1} wobble={0.6} seed="stretch" />;
};

/** The tiny creator on the phone's screen, waving back. */
const OnScreen: React.FC<{ t: number; c: Pt }> = ({ t, c }) => {
  const wave = Math.sin((t - PLAN_SYNC.film) * 0.9) * 22;
  const p: Pose = mirror(withPose(POSES.stand, { armF: [128 + wave, 34], face: 0.5, tilt: -6 }));
  return <Creator x={c[0] + 2} y={c[1] + 50} scale={0.27} weight={INK.w * 0.34} pose={p} expr={EXPR.grin} t={t} shadow={false} seed="mini" />;
};

/** Page one: the pile behind, the cards, the creator and whatever it is making. */
const PageOne: React.FC<{ t: number; frame: number; idea?: boolean }> = ({ t, frame, idea = true }) => {
  const j = creatorJoints(body(t), { x: HOME[0], y: HOME[1] });
  const ph = phoneAt(t);
  const showPhone = t >= PLAN_SYNC.phone - 2 && t < PLAN_SYNC.card1;
  const phoneDraw = ramp(t, PLAN_SYNC.phone - 2, PLAN_SYNC.phone + 3, 'linear');
  const showMic = t >= PLAN_SYNC.mic && t < PLAN_SYNC.card2;
  const mh = micHeadAt(t);
  const writing = t >= PLAN_SYNC.write && t < PLAN_SYNC.card3;
  const id = ideaAt(t);
  const flyFrom: Record<string, Pt> = {
    mk1: phoneAt(PLAN_SYNC.card1 - 1).c,
    mk2: micHeadAt(PLAN_SYNC.card2 - 1),
    mk3: WRITE_AT,
  };
  return (
    <g>
      <FloorShadow x={-120} y={3} rx={210} o={1} />
      {SLOTS.map((b) => (
        <PaperBall key={b.seed} x={b.x} y={b.y} r={b.r} rot={b.rot} seed={b.seed} />
      ))}
      {PAGE1.map((c) => (
        <CardOnPage key={c.seed} c={c} t={t} frame={frame} from={flyFrom[c.seed]} flight={c.seed === 'mk1' ? 5 : 4} />
      ))}
      {/* a ping where each post lands in the frenzy */}
      {PAGE1.slice(3).map((c, i) =>
        frame >= c.at && frame < c.at + 8 ? <Ping key={c.seed} x={c.x} y={c.y - c.h / 2 + 14} r0={18} r1={50} p={(frame - c.at) / 8} count={6} seed={40 + i} w={4} /> : null,
      )}
      <Creator x={HOME[0]} y={HOME[1]} pose={body(t)} expr={face(t)} t={t} track={body} shadow={0} seed="creator" />
      <Stretch t={t} />
      {showPhone ? (
        <Phone x={ph.c[0]} y={ph.c[1]} rot={ph.rot} draw={phoneDraw} seed="phone">
          {t >= PLAN_SYNC.film - 2 ? <OnScreen t={t} c={ph.c} /> : null}
        </Phone>
      ) : null}
      <DustPuff x={phoneAt(PLAN_SYNC.card1 - 1).c[0]} y={phoneAt(PLAN_SYNC.card1 - 1).c[1]} p={(t - PLAN_SYNC.card1) / 8} seed="pf1" size={14} count={5} />
      {showMic ? <Mic x={mh[0]} y={mh[1]} size={MIC_SIZE} rot={micRotAt(t)} draw={micDrawAt(t)} seed="mic" /> : null}
      {t >= PLAN_SYNC.sing && t < PLAN_SYNC.card2 ? <LaughLines x={j.head[0] + 6} y={j.head[1] + 10} size={58} side={1} t={t} seed="song" /> : null}
      <DustPuff x={micHeadAt(PLAN_SYNC.card2 - 1)[0]} y={micHeadAt(PLAN_SYNC.card2 - 1)[1]} p={(t - PLAN_SYNC.card2) / 8} seed="pf2" size={14} count={5} />
      {writing ? (
        <g>
          <Stroke pts={roundRect(WRITE_AT[0] - 58, WRITE_AT[1] - 70, 116, 140, 12, -4)} closed fill={PAPER.ground} seed="wcard" />
          <Doodle paths={WRITE_LINES} draw={writeDrawAt(t)} w={INK.w * 0.55} seed="wlines" lift={0.25} />
          <Pencil x={writePen(t)[0]} y={writePen(t)[1]} len={120} rot={-60} seed="pencil" />
        </g>
      ) : null}
      {idea && id ? <IdeaDot x={id.at[0]} y={id.at[1]} r={id.r} t={frame} glow={1.15} bob={0} wobble={0.8} seed={7} /> : null}
      {idea && t >= PLAN_SYNC.fill && t < PLAN_SYNC.fillEnd ? <SpeedLines x={zipAt(t)[0]} y={zipAt(t)[1]} dir={zipDir(t)} len={90} count={3} spread={22} seed={`zip${t}`} /> : null}
    </g>
  );
};

const zipDir = (t: number) => {
  const a = zipAt(t - 1);
  const b = zipAt(t + 1);
  return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
};

/** The creator on a riffle page (a career: filming, singing, writing). */
const RIFFLE_POSES: Pose[] = [
  withPose(POSES.holdUp, { face: 0.4 }),
  withPose(POSES.celebrate, { face: 0.35 }),
  withPose(POSES.think, { face: 0.55 }),
];

/** The last page: full, its people reacting, the creator among them with the idea at its chest. */
const FinalPage: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const pose = t >= PLAN_SYNC.riffle + 6 ? body(t) : PROUD;
  const j = creatorJoints(pose, { x: HOME[0], y: HOME[1] });
  return (
    <g>
      <PageOfPosts cards={FINAL} t={t} frame={frame} />
      <Creator x={HOME[0]} y={HOME[1]} pose={pose} expr={face(t)} t={t} track={body} shadow={0} seed="creator" />
      <IdeaDot x={j.handF[0]} y={j.handF[1] - 4} r={12} t={frame} glow={1.15} bob={0} seed={7} />
    </g>
  );
};

/* ------------------------------------------------------------------ scene */

/** The riffle: page k turns over during [RIFFLE_AT[k], RIFFLE_AT[k] + 7). */
const RIFFLE_AT = [PLAN_SYNC.riffle, PLAN_SYNC.riffle + 4.5, PLAN_SYNC.riffle + 9, PLAN_SYNC.riffle + 13.5];
const TURN = 7;

export const Making: React.FC = () => {
  const frame = useCurrentFrame();
  const t = twos(frame);
  const cam = camera(frame, SHOTS, 1, CAM_SEED, FILM0 + frame);
  const page = { x0: PAGE_CAM.x - 1300, y0: PAGE_CAM.y - 760, x1: PAGE_CAM.x + 1300, y1: PAGE_CAM.y + 760 };
  const turning = (k: number) => Math.max(0, Math.min(1, (frame - RIFFLE_AT[k]) / TURN));
  const riffling = frame >= PLAN_SYNC.riffle;

  const sfx = (
    <>
      <Sfx src={asmr.tick(1)} at={PLAN_SYNC.look + 2} volume={0.14} />
      <Sfx src={asmr.swishSoft} at={PLAN_SYNC.stretch} volume={0.2} />
      <Sfx src={asmr.pop(2)} at={PLAN_SYNC.phone} volume={0.3} />
      <Sfx src={asmr.key(1)} at={PLAN_SYNC.film + 4} volume={0.2} />
      <Sfx src={asmr.key(4)} at={PLAN_SYNC.film + 9} volume={0.18} />
      <Sfx src={asmr.swish} at={PLAN_SYNC.card1} volume={0.2} />
      <Sfx src={asmr.tap(2)} at={PLAN_SYNC.pin1} volume={0.28} />
      <Sfx src={asmr.pop(0)} at={PLAN_SYNC.pin1 + 3} volume={0.16} />
      {[50, 53, 56].map((f, i) => (
        <Sfx key={`m${f}`} src={asmr.tick(i)} at={f} volume={0.13} />
      ))}
      <Sfx src={asmr.swish} at={PLAN_SYNC.card2} volume={0.2} />
      <Sfx src={asmr.tap(0)} at={PLAN_SYNC.pin2} volume={0.28} />
      <Sfx src={asmr.pop(1)} at={PLAN_SYNC.pin2 + 3} volume={0.16} />
      {[79, 82, 85, 88].map((f, i) => (
        <Sfx key={`w${f}`} src={asmr.key(i)} at={f} volume={0.12} />
      ))}
      <Sfx src={asmr.swish} at={PLAN_SYNC.card3} volume={0.2} />
      <Sfx src={asmr.tap(3)} at={PLAN_SYNC.pin3} volume={0.28} />
      <Sfx src={asmr.pop(2)} at={PLAN_SYNC.pin3 + 3} volume={0.16} />
      <Sfx src={asmr.swishLong} at={PLAN_SYNC.fill} volume={0.16} />
      {PAGE1.slice(3).map((c, i) => (i % 2 === 0 ? <Sfx key={c.seed} src={asmr.tap(i)} at={Math.round(c.at)} volume={0.12} /> : null))}
      {RIFFLE_AT.map((f, i) => (
        <Sfx key={`r${i}`} src={asmr.swishSoft} at={Math.round(f)} volume={0.18} />
      ))}
      <Sfx src={asmr.tap(1)} at={PLAN_SYNC.page} volume={0.16} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Sfx key={`o${i}`} src={asmr.tap(i)} at={OVATION.at + 2 + i * 3} volume={0.07 + 0.01 * i} />
      ))}
    </>
  );

  const screen = (
    <>
      <Super
        text={BRAINSTORM_SUPER.text}
        at={BRAINSTORM_SUPER.at - BRAINSTORM_LEN}
        x={BRAINSTORM_SUPER.x}
        y={BRAINSTORM_SUPER.y}
        size={BRAINSTORM_SUPER.size}
        stopAt={BRAINSTORM_SUPER.stopAt - BRAINSTORM_LEN}
        out={0}
      />
      <Super text={SUPER.text} at={SUPER.at} x={SUPER.x} y={SUPER.y} size={SUPER.size} out={SUPER.out} />
    </>
  );

  return (
    <Paper cam={cam} screen={screen} sfx={sfx}>
      {!riffling ? (
        <PageOne t={t} frame={frame} />
      ) : (
        <g>
          {/* under everything: the last page */}
          <FinalPage t={t} frame={frame} />
          {/* the career, turning over: page one first, then three more full pages */}
          {[2, 1, 0].map((k) =>
            turning(k + 1) < 1 ? (
              <PageTurn key={`r${k}`} page={page} p={turning(k + 1)} spine="left">
                <PageOfPosts cards={RIFFLE[k]} t={t} frame={frame} />
                <Creator x={HOME[0]} y={HOME[1]} pose={RIFFLE_POSES[k]} expr={EXPR.joy} t={t} shadow={0} seed={`rc${k}`} />
              </PageTurn>
            ) : null,
          )}
          {turning(0) < 1 ? (
            <PageTurn page={page} p={turning(0)} spine="left">
              <PageOne t={t} frame={frame} />
            </PageTurn>
          ) : null}
        </g>
      )}
    </Paper>
  );
};

/* ---------------------------------------------------------------- handoff */

/**
 * What scene 4 picks up: the last page exactly as Making leaves it.
 * - `cam`: the camera's keys at Making's last frame (add camera()'s float with CAM_SEED and the film clock).
 * - `page.cards`: every card on the page (world px centre, size, rotation, kind, seed) with its audience
 *   (each peeking over its card: feet `y` 45 px below the card's top, its reaction and when it started).
 *   Draw them with <PageOfPosts cards={HANDOFF.page.cards} t={pageTime(t)} frame={pageTime(frame)} />.
 * - `creator`: where it stands, its pose and expression, and the idea in its front hand.
 * - `floor`: y 0. The page has no pile (the riffle turned past it).
 * - `pageTime(sceneFrame)`: Making's clock continued, so the audience loops don't restart at the cut.
 */
export const HANDOFF = {
  cam: END_CAM,
  page: { cards: FINAL, rows: { a: C3[1], b: C1[1] } },
  creator: { at: HOME, pose: PROUD, expr: { ...EXPR.grin, open: 0.25 }, idea: creatorJoints(PROUD, { x: HOME[0], y: HOME[1] }).handF },
  floor: 0,
  filmFrame: FILM0 + PLAN_LEN,
  pageTime: (sceneFrame: number) => PLAN_LEN + sceneFrame,
} as const;

