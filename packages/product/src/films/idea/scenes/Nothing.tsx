import React from 'react';
import { useCurrentFrame } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { SCENES, sceneLen, supersOf } from '../timeline';
import {
  type CamKey,
  type Pose,
  type Pt,
  Creator,
  DustPuff,
  EXPR,
  IdeaDot,
  POSES,
  Paper,
  Super,
  balance,
  camera,
  creatorJoints,
  qbez,
  exprTrack,
  lerp,
  poseTrack,
  ramp,
  superHold,
  superReady,
  superStop,
  toWorld,
  twos,
  withPose,
} from '../kit';

/**
 * 1 · NOTHING (75 frames). An extreme close-up of an empty dot-grid page. One printed dot turns blue and
 * wobbles: an idea. A line grows out of it and draws the creator, dozing. As the camera pulls back the
 * creator wakes and watches the dot hop off the page and fly up into the line "Here's to the creators.",
 * where it lands as the full stop (the idea that drew the creator is the brand's dot). The creator gets
 * up, dusts itself off, puts its hands on its hips and looks out at the empty page.
 *
 *   0   ECU on the grid (×5.4), all grey, slow push
 *   6   the dot turns blue: a pop, ping lines, a jelly wobble
 *   12  the camera starts easing back
 *   14  a line grows out of the dot: the creator's back foot first, then legs, body, arms, head, cap, face
 *   13  "Here's to the creators" prints in clear space (all words in by 31; the full stop comes later)
 *   40  the drawing is finished; the creator, asleep, sits on the page
 *   42  it wakes (eyes open), looks up at the dot
 *   44  the dot crouches, hops off the page, flies (its eyes follow it)…
 *   54  …and lands as the full stop
 *   52  the creator springs up (anticipation, stretch, settle)
 *   60  dusts itself off: a brush, a pat, a puff of dust
 *   67  hands on hips, looking out at the empty page; a blink
 *   75  the cut: the super is still up. Brainstorm finishes it (it leaves over Brainstorm's first 6
 *       frames), so it is legible 31 → 81, 50 frames ≥ readFrames (47).
 *
 * The last frame hands off to Brainstorm (HANDOFF): same camera, same creator, same pose.
 */
export const LEN = sceneLen('nothing');
const FILM0 = SCENES.nothing[0];

/** Scene-relative frames of the key moments, for fitting the film to music (lib/Warp). */
export const SYNC = { blue: 6, pull: 12, words: 13, line: 14, drawn: 40, wake: 42, hop: 44, up: 52, stop: 54, stood: 58, dust: 60, look: 67 } as const;

/* ---------------------------------------------------------------- the world */

/** The grid dot that becomes the idea: world (0, 0), grid cell (0, 0). */
const DOT: Pt = [0, 0];

const DOZE: Pose = withPose(POSES.doze, { face: 0.6 });
/** The creator sits on the page a little right of the dot (the floor is y 0). */
export const CREATOR_AT: Pt = [150, 0];
const toe = creatorJoints(DOZE, { x: CREATOR_AT[0], y: CREATOR_AT[1] }).toeB;
/** The line out of the dot: along the floor, then up into the creator's back foot. */
const LEAD: Pt[] = qbez(DOT, [toe[0] * 0.55, 10], toe, 24);

const LINE = balance(supersOf('nothing')[0]);
/** The super (screen px). Brainstorm reuses it to finish its exit. */
export const SUPER = { text: LINE, at: SYNC.words, x: 170, y: 268, size: 118, stopAt: SYNC.stop } as const;
// Reading time (lib/read.ts): legible from when its last word settles until it leaves in Brainstorm.
if (LEN + 6 - superReady(LINE, SUPER.at) < superHold(LINE)) throw new Error(`Nothing: "${LINE}" is legible for too short a time`);

/** The handheld float's seed, shared with Brainstorm so the float carries across the cut. */
export const CAM_SEED = 11;

/** Where the camera ends (and Brainstorm starts): the creator right of centre, the super's clear space left. */
export const END_CAM = { x: CREATOR_AT[0] - 197, y: CREATOR_AT[1] - 225, zoom: 1.42 };

const SHOTS: CamKey[] = [
  { f: 0, x: DOT[0] + 6, y: DOT[1] - 8, zoom: 5.6 },
  { f: SYNC.pull, x: DOT[0] + 16, y: DOT[1] - 10, zoom: 5.0, ease: 'linear' },
  { f: 28, x: DOT[0] + 120, y: DOT[1] - 70, zoom: 2.6, ease: 'in' },
  { f: 50, x: END_CAM.x + 8, y: END_CAM.y + 5, zoom: END_CAM.zoom * 1.03, ease: 'out' },
  { f: LEN, x: END_CAM.x, y: END_CAM.y, zoom: END_CAM.zoom, ease: 'linear' },
];

/* ------------------------------------------------------------ the creator */

const STAND: Pose = withPose(POSES.stand, { face: 0.55 });
/** anticipation: it rocks forward and squashes before it pops up */
const RISE: Pose = withPose(DOZE, { lean: 28, bow: 0.32, tilt: 6, squash: 0.14, face: 0.45, look: [0.2, 0.3], armF: [40, 20], armB: [26, 24] });
const UP: Pose = withPose(POSES.stand, { squash: -0.12, lean: -4, tilt: -10, armF: [44, 30], armB: [-38, -26], face: 0.5 });
const DUST_A: Pose = withPose(POSES.dust, { armF: [8, 30], armB: [-14, 26] });
const DUST_B: Pose = withPose(POSES.dust, { armF: [-12, 36], armB: [12, 28], lean: 18 });
export const END_POSE: Pose = withPose(POSES.akimbo, { face: 0.42, look: [0.45, -0.1], tilt: -3 });

const body = poseTrack([
  [0, DOZE],
  [SYNC.wake, DOZE],
  // it wakes and lifts its head to watch the dot go
  [SYNC.hop, withPose(DOZE, { tilt: -2, lean: 2, bow: 0.25, look: [-0.8, 0.5], face: 0.2 }), 'out'],
  [50, withPose(DOZE, { tilt: -18, lean: -4, bow: 0.1, look: [-0.8, -1], face: 0.12 }), 'inOut'],
  // anticipation, then up
  [SYNC.up, RISE, 'in'],
  [56, UP, 'snap'],
  [SYNC.stood, STAND, 'over'],
  // dust off: a brush down, a pat, a pat
  [SYNC.dust, DUST_A, 'snap'],
  [62, DUST_B, 'snap'],
  [64, DUST_A, 'snap'],
  [66, withPose(STAND, { lean: 6 }), 'out'],
  [SYNC.look, END_POSE, 'over'],
  [LEN, END_POSE],
]);

const face = exprTrack(
  [
    [0, { ...EXPR.content, smile: 0.05 }],
    [SYNC.wake, { ...EXPR.content, smile: 0.05 }],
    [SYNC.wake + 2, { ...EXPR.neutral, size: 1.15 }],
    [SYNC.stop, { ...EXPR.grin, open: 0.15, smile: 0.6 }, 'snap'],
    [SYNC.dust, { ...EXPR.neutral, smile: 0.2 }],
    [SYNC.look, { ...EXPR.determined, smile: 0.35, browTilt: -0.4 }],
  ],
  [46, 71],
);

/** The pen: slow out of the dot (we watch it leave, magnified), fast through the body, slow on the face. */
const penAt = (t: number) =>
  ramp(t, SYNC.line, SYNC.drawn, (u) => (u < 0.18 ? 0.5 * Math.pow(u / 0.18, 1.6) * 0.18 : 0.09 + 0.91 * (1 - Math.pow(Math.max(0, 1 - (u - 0.18) / 0.82), 1.7))));

/* ---------------------------------------------------------------- the dot */

const FLY = { from: SYNC.hop, to: SYNC.stop } as const;

/** The flying dot: from the page, up in an arc, into the super's full stop (screen-locked, so it chases the moving camera). */
const flightAt = (frame: number, cam: ReturnType<typeof camera>) => {
  const u = Math.max(0, Math.min(1, (frame - FLY.from) / (FLY.to - FLY.from)));
  const stop = superStop(SUPER, frame);
  const target = toWorld(cam, [stop.x, stop.y]);
  const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const x = lerp(DOT[0], target[0], e);
  const lift = Math.sin(u * Math.PI) * 120 / Math.max(0.6, cam.zoom);
  const y = lerp(DOT[1], target[1], e) - lift;
  const r = lerp(14, stop.d / 2 / cam.zoom, e);
  return { x, y, r, u };
};

/* ---------------------------------------------------------------- scene */

export const Nothing: React.FC = () => {
  const frame = useCurrentFrame();
  const t = twos(frame);
  const cam = camera(frame, SHOTS, 1, CAM_SEED, FILM0 + frame);
  const pose = body(t);
  const pen = penAt(t);

  // the dot: born at 6 (from a grid dot); crouches 42–44; flies 44–54 (on ones: it is light, not a drawing)
  const squat = frame >= 41 && frame < FLY.from ? Math.sin(((frame - 41) / 3) * Math.PI) * 0.35 : 0;
  const fl = flightAt(frame, cam);
  const flying = frame >= FLY.from && frame < FLY.to;

  const sfx = (
    <>
      <Sfx src={asmr.pop(1)} at={SYNC.blue} volume={0.42} />
      <Sfx src={asmr.swishSoft} at={SYNC.line} volume={0.22} />
      {[19, 25, 30, 35, 39].map((f, i) => (
        <Sfx key={f} src={asmr.tick(i)} at={f} volume={0.16} />
      ))}
      <Sfx src={asmr.swish} at={SYNC.hop} volume={0.24} />
      <Sfx src={asmr.pop(4)} at={SYNC.stop} volume={0.4} />
      <Sfx src={asmr.tap(2)} at={56} volume={0.3} />
      <Sfx src={asmr.tick(1)} at={SYNC.dust} volume={0.2} />
      <Sfx src={asmr.tick(3)} at={62} volume={0.18} />
      <Sfx src={asmr.tap(0)} at={SYNC.look} volume={0.16} />
    </>
  );

  return (
    <Paper
      cam={cam}
      hide={[[0, 0]]}
      sfx={sfx}
      screen={<Super text={SUPER.text} at={SUPER.at} x={SUPER.x} y={SUPER.y} size={SUPER.size} stopAt={SUPER.stopAt} />}
    >
      {frame < FLY.from ? (
        <IdeaDot x={DOT[0]} y={DOT[1] + squat * 4} r={14} t={frame} born={SYNC.blue} fromGrid scale={1 + squat * 0.25} bob={1.2} />
      ) : null}
      {/* where the dot left, the page has a plain grey dot again (it reappears as the dot lifts off) */}
      {frame >= FLY.from ? <circle cx={DOT[0]} cy={DOT[1]} r={2.4 * Math.min(1, (frame - FLY.from) / 6)} fill="#d8d2c6" /> : null}
      <Creator x={CREATOR_AT[0]} y={CREATOR_AT[1]} pose={pose} expr={face(t)} t={t} track={body} draw={pen} lead={LEAD} leadTail={420} seed="creator" />
      <DustPuff x={CREATOR_AT[0] - 26} y={CREATOR_AT[1] - 70} p={(t - SYNC.dust) / 10} seed="dustL" size={17} count={5} dir={-30} />
      <DustPuff x={CREATOR_AT[0] + 30} y={CREATOR_AT[1] - 52} p={(t - 62) / 10} seed="dustR" size={15} count={4} dir={40} />
      {flying ? <IdeaDot x={fl.x} y={fl.y} r={fl.r} t={frame} glow={1} wobble={0.6} bob={0} ping={false} scale={1 + 0.16 * Math.sin(fl.u * Math.PI)} /> : null}
    </Paper>
  );
};

/** What Brainstorm picks up on its first frame. */
export const HANDOFF = { at: CREATOR_AT, pose: END_POSE, cam: END_CAM, filmFrame: FILM0 + LEN } as const;
