import React from 'react';
import { useCurrentFrame } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { type Pt, Creator, INK, IdeaDot, PageTurn, Paper, Phone, Super, camera, creatorJoints, twos, withPose } from '../kit';
import { CAM_SEED, EYE, Friend, Gutter, MEMORY_LAST_SUPER, PHONE, TRAY_PHONE, friendFrame, irisOf } from './close/handin';
import { IDEA_AT, IDEA_CELL, IDEA_R, PAGE, SEAT, SPINE_X } from './close/world';
import {
  END_CAM,
  FILM0,
  HOLD_BREATH,
  LEN as PLAN_LEN,
  PHONE_IN,
  SHOTS,
  SPARK,
  SUPER,
  SYNC as PLAN_SYNC,
  body,
  bodyAt,
  face,
  machineAt,
  phoneFoldAt,
  smearAt,
  sparkAt,
  turnAt,
} from './close/next-plan';
import { LEN as MEMORY_LEN } from './memory/plan';

/**
 * 7 · NEXT (120 frames). The film's exhale. All timing, places and tracks are in close/next-plan.ts
 * (SYNC holds the key frames); this file draws them.
 *
 *   0    picks up Memory's last frame exactly (its HANDOFF, drawn with its own Friend and Gutter): the
 *        machine, in ink with its blue eye, filming the creator on the phone it drew, the spark they made
 *        a post of floating by the creator's head. Memory's last line leaves over frames 0–8
 *   3    the page's far edge lifts; the old page leans away from us (a long paper swish)
 *   4    the spark floats over into the machine's eye; 14 remembered (its eye glows, a soft pop)
 *   8    the machine lowers its phone, which folds down into its stamp (16, a tick): put away
 *   9    they look up; 12–21 the sheet sweeps across the frame and over their heads (the camera breathes
 *        back to see it), the creator turning to watch it go; 21 it stands on the spine, tips over;
 *        30 it lies on the left page (a soft pat). A fresh page
 *   26   the machine rocks back and trundles in; 37 it stops, tips forward, settles: the two of them at
 *        the page's edge by the spine, a small gap between them
 *   30   the creator rises on its toes; 32 plops down cross-legged (squash, multiples); 35 settled
 *   38   "Here's to what / you make next" prints top left (words in by 62); its full stop waits
 *   40   they look up at the fresh page together, the whole empty sheet of it; the camera has come in
 *   52   they look at each other; 56 a shared smile (the creator's eyes and the machine's eye shut in a
 *        smile) and a nod each
 *   60   the creator looks at the empty spot between them, a hand to its chin: "hmm…"
 *   68   the reach, slow and careful, all the way out
 *   78   its hand touches a grey grid dot: it turns blue (a pop, ping lines, a wobble), and the full stop
 *        lands with it. 80 the machine's eye lights up; it hops and raises its stamp like a glass
 *   88   the creator lifts its hand off, slowly, so we see what it left; 98 it leans back, content
 *   90   the hold: the two friends and the new idea between them; the camera eases toward it
 *  120   the cut: Mark takes the idea (HANDOFF)
 */
export const LEN = PLAN_LEN;
export const SYNC = PLAN_SYNC;

/** The mini creator on the phone's screen, as Memory draws it: the same pose, facing the lens. */
const onScreen = (p: ReturnType<typeof bodyAt>) => withPose(p, { face: 0.08, look: [0, 0] });

export const Next: React.FC = () => {
  const frame = useCurrentFrame();
  const t = twos(frame);
  const cam = camera(frame, SHOTS, 1, CAM_SEED, FILM0 + frame);
  const pose = bodyAt(t);
  const m = machineAt(t, frame);
  /** Memory's clock, continued: the lens's idea and the phone's rec light don't restart at the cut */
  const memT = MEMORY_LEN + frame;
  const fold = phoneFoldAt(t);
  // Memory's spark, floating by the creator's head, flies into the machine's eye (the memory)
  const head = creatorJoints(pose, { x: SEAT[0], y: SEAT[1] }).head;
  const iris = friendFrame(m).toWorld(irisOf(m.x, m.look));
  const spark = sparkAt(frame, memT, head, iris);

  const holds = (stamp: Pt) => {
    if (fold >= 1) return null;
    const c: Pt = [stamp[0] + TRAY_PHONE[0], stamp[1] + TRAY_PHONE[1]];
    const sw = PHONE.w - 20;
    const sh = PHONE.h - 44;
    const sx0 = c[0] - sw / 2;
    const sy0 = c[1] - PHONE.h / 2 + 22;
    // put away: it folds down into the stamp it stands on (pivot: its foot, on the stamp's top)
    const foot = c[1] + PHONE.h / 2;
    return (
      <g transform={`translate(${c[0]} ${foot}) scale(${1 - 0.25 * fold} ${Math.max(0.001, 1 - fold)}) translate(${-c[0]} ${-foot})`}>
      <Phone x={c[0]} y={c[1]} w={PHONE.w} h={PHONE.h} seed="mphone">
        <g>
          <defs>
            <clipPath id="nextphone">
              <rect x={sx0} y={sy0} width={sw} height={sh} rx={6} />
            </clipPath>
          </defs>
          <g clipPath="url(#nextphone)">
            <Creator x={c[0] + 2} y={sy0 + sh - 10} scale={0.32} weight={INK.w * 0.42} pose={onScreen(pose)} expr={face(t)} t={t} shadow={false} seed="mini" />
          </g>
          {Math.floor(memT / 14) % 2 === 0 ? <circle cx={sx0 + 10} cy={sy0 + 10} r={3.6} fill={INK.color} /> : null}
        </g>
      </Phone>
      </g>
    );
  };

  const eye = (iris: Pt) => <IdeaDot x={iris[0]} y={iris[1]} r={EYE.r} t={memT} glow={m.glow} bob={0} wobble={EYE.wobble} seed={EYE.seed} />;

  const sfx = (
    <>
      {/* the page: a long paper swish as it lifts and sweeps over, a soft pat as it lies down */}
      <Sfx src={asmr.swishLong} at={SYNC.lift} volume={0.2} />
      <Sfx src={asmr.tap(0)} at={SYNC.landed - 1} volume={0.11} />
      {/* the spark, remembered */}
      <Sfx src={asmr.pop(5)} at={SYNC.remembered} volume={0.14} />
      {/* the phone snapping into the stamp, the treads stopping, the creator sitting down */}
      <Sfx src={asmr.tick(1)} at={PHONE_IN} volume={0.09} />
      <Sfx src={asmr.tap(3)} at={SYNC.sit} volume={0.2} />
      <Sfx src={asmr.tick(2)} at={37} volume={0.08} />
      {/* the new idea */}
      <Sfx src={asmr.pop(3)} at={SYNC.place} volume={0.38} />
    </>
  );

  const screen = (
    <>
      <Super text={MEMORY_LAST_SUPER.text} at={MEMORY_LAST_SUPER.at} x={MEMORY_LAST_SUPER.x} y={MEMORY_LAST_SUPER.y} size={MEMORY_LAST_SUPER.size} out={0} />
      <Super text={SUPER.text} at={SUPER.at} x={SUPER.x} y={SUPER.y} size={SUPER.size} stopAt={SUPER.stopAt} />
    </>
  );

  return (
    <Paper cam={cam} hide={[IDEA_CELL]} sfx={sfx} screen={screen}>
      {/* the grid dot that becomes the idea (under the old page until it turns) */}
      <IdeaDot x={IDEA_AT[0]} y={IDEA_AT[1]} r={IDEA_R} t={frame} born={SYNC.place} fromGrid seed={70} />
      {/* the old page turning over the spine; then its back lies on the left page */}
      <PageTurn page={PAGE} p={turnAt(frame)} spine="left" />
      <Gutter />
      <Friend
        x={m.x}
        hand={1}
        roll={m.roll}
        reach={m.reach}
        look={m.look}
        smile={m.smile}
        t={memT}
        lean={m.lean}
        squash={m.squash}
        lift={m.lift}
        blink={m.blink}
        eye={eye}
        holds={holds}
      />
      <Creator x={SEAT[0]} y={SEAT[1]} pose={pose} expr={face(t)} t={t} track={body} smear={smearAt(t)} shadow={0} seed="creator" />
      {spark ? <IdeaDot x={spark.at[0]} y={spark.at[1]} r={spark.r} t={memT} bob={2} glow={SPARK.glow} seed={SPARK.seed} /> : null}
    </Paper>
  );
};

/**
 * What Mark picks up on its first frame: the new idea (world px centre, radius, the frame it was born on
 * Mark's clock, its seed), the camera's last key (add camera()'s float with CAM_SEED and the film clock),
 * the two friends as they sit (the machine faces left: its whole state for memory/Friend), and the line
 * still up at the cut (Mark finishes its exit: the same <Super>, `at` on Mark's clock, `out={0}`).
 */
export const HANDOFF = {
  idea: { at: IDEA_AT, r: IDEA_R, born: SYNC.place - LEN, cell: IDEA_CELL, seed: 70 },
  cam: END_CAM,
  camSeed: CAM_SEED,
  /** `pose` as drawn at Mark's frame 0; `base` without its breath (Mark breathes on: breathe(t + LEN) × breath) */
  creator: { at: SEAT, pose: bodyAt(twos(LEN)), base: body(twos(LEN)), breath: HOLD_BREATH, expr: face(twos(LEN)) },
  machine: machineAt(twos(LEN), LEN),
  page: { turned: PAGE, spine: SPINE_X },
  super: { ...SUPER, at: SUPER.at - LEN, stopAt: SUPER.stopAt - LEN },
  filmFrame: FILM0 + LEN,
  /** Memory's clock at Mark's frame 0, for the machine's eye */
  memClock: MEMORY_LEN + LEN,
} as const;
