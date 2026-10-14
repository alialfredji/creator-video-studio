import React from 'react';
import { AbsoluteFill } from 'remotion';
import { clock } from '../grid';
import { holdFrames, linesOf } from '../script';
import { Line, TStage, Window } from '../look';
import { readFrames } from '../../../lib/read';
import { Sfx } from '../../../lib/Sfx';
import { whoosh } from '../../../lib/asmr';
import { deg, type CamKey } from './understood/cam3d';
import { Universe, waveFromBehind, waveFromScreen, type Wave } from './understood/Universe';
import { Dna, type Pulse } from './understood/Dna';
import { Warp, type WarpPlan } from './understood/Warp';

/**
 * 4 · Understood. "Understood." / "What moved people." (film beats 36–48, 188 frames).
 *
 * The product's own visuals carry it, the ones Mustafa called gold, flown through on the night ground with
 * the house blue as the light: his topic universe (S06TopicMap), his Hit DNA (S10HitDna) and his Content
 * World (S07ContentWorld). A new picture every two beats, cut on the beat; something lands on every kick;
 * the camera never stops.
 *
 *   0    B36  his topic universe from high up, lit by a cascade already running        "Understood."
 *   16   B37  a second cascade rolls away from the lens
 *   32   B38  cut: a rotating dive into the centre of the universe; a ring from behind the word
 *   47   B39  a ring from the corner
 *   63   B40  cut: the Hit DNA helix, huge and spinning, his hit posts riding it      "What moved people."
 *   79   B41  light runs down both strands (it does on every kick of the helix)
 *   94   B42  cut: macro on the strands, spinning past the lens
 *   126  B44  cut: hyper-speed through his Content World posts (a whoosh stops on the cut), a surge every kick
 *   ~150      the posts give way to streaks of light, then the field collapses and turns
 *   ~175      one beam, from a vanishing point at the left to the right edge
 *   188  B48  cut to ForYou: the beam reaches ChatGPT and Claude
 */
const C = clock('understood');
export const LEN = C.len;
const [UNDERSTOOD, MOVED] = linesOf('understood');
const linear = (t: number) => t;

/** look.tsx's Line is fully arrived 4 frames after the frame it lands on (it starts 2 early, arrives in 6). */
const ARRIVED = 4;
// Reading time, asserted: each line stays fully legible for holdFrames (script.ts) after it has arrived.
for (const l of [UNDERSTOOD, MOVED]) {
  const legible = C.B(l.until) - (C.B(l.land) + ARRIVED);
  if (legible < holdFrames(l, readFrames)) throw new Error(`Understood: "${l.text}" is legible ${legible} frames, needs ${holdFrames(l, readFrames)}`);
}

/* A · "Understood." over his topic universe: two angles, cut on beat 2, a cascade on every kick. */

const A1: CamKey[] = [
  { f: 0, x: -520, y: -1700, z: 1150, yaw: deg(14), pitch: deg(46), roll: deg(-4), lens: 1150 },
  { f: C.b(2), x: 180, y: -560, z: 760, yaw: deg(-8), pitch: deg(42), roll: deg(2) },
];
const A2: CamKey[] = [
  { f: C.b(2), x: 180, y: -260, z: 1150, yaw: deg(35), pitch: deg(76), roll: deg(0), lens: 1100 },
  { f: C.b(4), x: -60, y: 90, z: 560, yaw: deg(72), pitch: deg(84), roll: deg(0) },
];
/** One cascade per kick; both shots share them, so what the first lit stays lit after the cut. */
const WAVES: Wave[] = [
  // The first starts a few frames before the cut, so the cut lands on light already moving.
  waveFromScreen(A1, C.b(0), 960, 930, 170, 1, -6),
  waveFromBehind(A1, C.b(1), 400, 210, 0.9),
  waveFromScreen(A2, C.b(2), 960, 560, 95, 1),
  waveFromScreen(A2, C.b(3), 260, 1000, 110, 1),
];

/* B · "What moved people." on his Hit DNA: the helix wide with his hits riding it, then macro on the strands. */

const B1: CamKey[] = [
  { f: C.b(4), x: -420, y: -1250, z: -60, yaw: 0, pitch: deg(2), roll: deg(-4), lens: 1100 },
  { f: C.b(6), x: 320, y: -1170, z: 150, yaw: deg(-3), pitch: deg(0), roll: deg(-2) },
];
const B2: CamKey[] = [
  { f: C.b(6), x: 820, y: -720, z: 120, yaw: deg(-6), pitch: deg(-5), roll: deg(26), lens: 1100 },
  { f: C.b(8), x: 1330, y: -660, z: 270, yaw: deg(-2), pitch: deg(-7), roll: deg(21) },
];
/** Light runs down the strands on every kick. */
const PULSES: Pulse[] = [4, 5, 6, 7].map((n) => ({ at: C.b(n), dur: 16 }));

/* C · no words: hyper-speed through his Content World, faster on every kick, collapsing into a beam to the right. */

const C_FROM = C.b(8);
const C_LEN = C.len - C_FROM; // 62
const KICKS_C = [8, 9, 10, 11].map((n) => C.b(n) - C_FROM);
const smooth = (a: number, b: number, t: number) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** Speed: already flying at the cut, about fifteenfold faster by the end, with a surge on each kick. */
const warpSpeed = (t: number) => {
  const base = 105 * Math.exp((t / C_LEN) * Math.log(15));
  const surge = KICKS_C.reduce((m, k) => m + (t >= k ? Math.exp(-(t - k) / 4) : 0), 0);
  return base * (1 + 0.55 * surge);
};
/** Distance travelled, integrated in tenths of a frame. */
const WARP_AT: number[] = [0];
for (let i = 1; i <= C_LEN * 10 + 20; i++) WARP_AT.push(WARP_AT[i - 1] + warpSpeed((i - 0.5) / 10) / 10);
const PLAN: WarpPlan = {
  at: (t) => {
    const i = Math.max(0, Math.min(WARP_AT.length - 2, t * 10));
    const f = Math.floor(i);
    return WARP_AT[f] + (WARP_AT[f + 1] - WARP_AT[f]) * (i - f);
  },
  speed: warpSpeed,
  // The clouds narrow to a river round the path (not to nothing), so the beam flies through streaming light.
  spread: (t) => 1 - 0.78 * smooth(24, 52, t),
  turn: (t) => smooth(26, 56, t),
  beam: (t) => smooth(28, 54, t),
  light: (t) => smooth(12, 36, t),
  lens: 900,
};

/* Type over picture */

/** A dark halo hugging the letters, so a bright strand or hex behind a line never takes its contrast. */
const HALO = '0 0 24px rgba(3,4,8,0.85), 0 0 70px rgba(3,4,8,0.7)';

/**
 * Under a line: whatever passes behind the type is frosted and darkened (a soft-edged ellipse), so a post's
 * own words or a white-hot hex never compete with the line. `w`/`h` are the ellipse's half-size in px.
 */
const Scrim: React.FC<{ y?: number; w?: number; h?: number; o?: number }> = ({ y = 540, w = 900, h = 230, o = 0.6 }) => {
  const mask = `radial-gradient(ellipse ${w}px ${h}px at 50% ${y}px, #000 0%, #000 55%, rgba(0,0,0,0.6) 75%, transparent 100%)`;
  return (
    <AbsoluteFill
      style={{
        backdropFilter: `blur(22px) brightness(${1 - o * 0.6})`,
        background: `radial-gradient(ellipse ${w}px ${h}px at 50% ${y}px, rgba(5,6,10,${o}) 0%, rgba(5,6,10,${o * 0.55}) 55%, rgba(5,6,10,0) 100%)`,
        maskImage: mask,
        WebkitMaskImage: mask,
      }}
    />
  );
};

/* Sound */

/**
 * One accent: whoosh.fast (Mixkit 1490, real), a quick rise into a dead stop 0.76 s in, placed so the stop is
 * the cut into hyper-speed (frame 126, a kick). Measured against the song at the film's 0.7: only its last
 * three frames clear the song (by about 10 dB above 4 kHz), after "What moved people." has had its reading
 * time. A swell into the beam's cut (188) was tried and dropped: the song's own build there masks it by
 * 5–15 dB in every band, and does that job itself. Every other hit in the scene is the song's kick.
 */
const WHOOSH_STOP = 0.76;
const SOUND = <Sfx src={whoosh.fast.src} at={C_FROM - Math.round(WHOOSH_STOP * 30)} volume={0.28} />;

export const Understood: React.FC = () => (
  <TStage ground="night" sfx={SOUND}>
    <Window from={0} to={C.b(2)} name="A1 the universe from high up">
      <Universe keys={A1} waves={WAVES} easing={linear} />
    </Window>
    <Window from={C.b(2)} to={C.b(4)} name="A2 a dive into its centre">
      <Universe keys={A2} waves={WAVES} offset={C.b(2)} easing={linear} />
    </Window>
    <Window from={C.b(4)} to={C.b(6)} name="B1 the helix with his hits">
      <Dna keys={B1} offset={C.b(4)} easing={linear} pulses={PULSES} />
    </Window>
    <Window from={C.b(6)} to={C.b(8)} name="B2 macro on the strands">
      <Dna keys={B2} offset={C.b(6)} easing={linear} pulses={PULSES} spin={-0.13} focus={1100} dof={0.02} near={1250} />
    </Window>
    <Window from={C_FROM} to={C.len} name="C hyper-speed into the beam">
      <Warp plan={PLAN} />
    </Window>
    <Window from={C.B(UNDERSTOOD.land)} to={C.B(UNDERSTOOD.until)} name={UNDERSTOOD.text}>
      <Scrim />
      <Line text={UNDERSTOOD.text} size={220} ground="night" style={{ textShadow: HALO }} />
    </Window>
    <Window from={C.B(MOVED.land)} to={C.B(MOVED.until)} name={MOVED.text}>
      <Scrim w={1000} h={220} o={0.72} />
      <Line text={MOVED.text} size={156} ground="night" style={{ textShadow: HALO }} />
    </Window>
  </TStage>
);
