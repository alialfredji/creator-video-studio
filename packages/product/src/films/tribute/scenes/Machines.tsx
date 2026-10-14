import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { readFrames } from '../../../lib/read';
import { clock } from '../grid';
import { holdFrames, linesOf } from '../script';
import { STILLS } from '../stills';
import { CX, SAFE16, STOP_D, TStage } from '../look';
import { MotionBlur } from './machines/blur';
import { Dot, type DotTiming } from './machines/Idea';
import { Ink, type InkSpec } from './machines/Ink';
import { Shot, dollySpeed, type ShotSpec } from './machines/Shot';
import { Wall } from './machines/Wall';
import { SEED, type Timing } from './machines/geometry';
import { Words, balance, layOut, useTypeReady } from './machines/type';

/**
 * 3 · Machines (cut 2, film beats 16–28): the turn of the film, now all picture.
 *
 * b0–b4: the machines. One cinematic still per beat, hard cuts on the beat, each with a fast dolly
 * forward (a punch on the cut, then a steady drive): servers, robots, the conveyor, the wall of screens,
 * and the colour drains out of them shot by shot. "Machines can make anything now." holds in the top band
 * over all of it, its full stop a plain white period (the machine's own sentence has no idea in it).
 *
 * b4–b6: out of the screens and into the machine itself: the grey card grid, stamped on every beat and
 * half-beat (9, 81, 729, then the whole frame) while the camera pulls back fast. The wall fills the frame
 * from the first stamp and runs under the line's darkened band, as the stills did, so the line stays clean
 * to read. No colour at all.
 *
 * b6: the dead stop. Everything cuts out, lights off. "Except one thing." in the dark, its full stop the
 * first blue since the creators' dot. Its words go on the off-beat; the dot stays, alone, and gathers.
 *
 * b10: the ink erupts out of the dot: the ink still opens from exactly the dot's spot and size, and its
 * own drop becomes the full stop of "The idea.". Then the camera keeps pushing in until the cut.
 */
const C = clock('machines');
export const LEN = C.len;

const [MACHINES, EXCEPT, IDEA] = linesOf('machines');

/** Scene frames, all on the music (grid.ts): kicks on every beat, bars on b(0), b(4), b(8). */
const T = {
  /** "Machines can make anything now." on the bar (its words start two frames early, as Line's do). */
  line1: C.B(MACHINES.land) - 2,
  shots: [C.b(0), C.b(1), C.b(2), C.b(3), C.b(4)], // 0 16 32 47 | 63
  machine: {
    stamps: [C.b(4), C.b(4.5), C.b(5)], // 63 71 79: 9, 81, 729 cards
    flood: C.b(5.5), // 87: the whole frame
    stop: C.b(6), // 94: everything cuts out
    perBeat: 0.36, // the pull-back: 0.6× every half-beat
  } satisfies Timing,
  /** "Except one thing." on the stop, in the dark (it starts on the cut: nothing of it over the machine). */
  line2: C.B(EXCEPT.land),
  /** The bar and the chord change in the dark: the line punches in on it. */
  downbeat: C.b(8), // 126
  /** Its words are gone from the off-beat; its full stop stays. */
  release: C.b(9.5), // 149
  /** "The idea." and the eruption, on the kick. Its words start two frames early so the cut lands on them. */
  idea: C.B(IDEA.land), // 157
  end: C.len, // 188
} as const;

const ARRIVE = { line1: 6, line2: 4, line3: 3 } as const;

/** Every line must stay fully legible for its hold (script.ts holdFrames) once it has arrived. */
const legible = (line: typeof MACHINES, arrived: number, until: number) => {
  const need = holdFrames(line, readFrames);
  if (until - arrived < need) throw new Error(`Machines: "${line.text}" is legible for ${until - arrived} frames but needs ${need}`);
};
legible(MACHINES, T.line1 + ARRIVE.line1, T.machine.stop);
legible(EXCEPT, T.line2 + ARRIVE.line2, T.release);
legible(IDEA, T.idea - 2 + ARRIVE.line3, T.end);

/* The montage: the colour drains shot to shot. */
const SHOTS: ShotSpec[] = [
  { src: STILLS.servers.src, from: T.shots[0], to: T.shots[1], focus: { x: 0.496, y: 0.47 }, push: [1, 1.24], sat: 0.42, bright: 0.92 },
  { src: STILLS.robots.src, from: T.shots[1], to: T.shots[2], focus: { x: 0.5, y: 0.47 }, push: [1, 1.24], sat: 0.4, bright: 0.86 },
  { src: STILLS.conveyor.src, from: T.shots[2], to: T.shots[3], focus: { x: 0.5, y: 0.3 }, push: [1, 1.28], sat: 0.22, bright: 0.86 },
  { src: STILLS.screens.src, from: T.shots[3], to: T.shots[4], focus: { x: 0.5, y: 0.5 }, push: [1, 1.3], sat: 0.08, bright: 0.82 },
];

/* Type (1920×1080). */
const SIZE = { machines: 136, except: 150, idea: 260 } as const;
const LINE1_Y = 286;
/** The line stays at least this far above the centre card (the cards around it run under the line's darkened band). */
const CLEAR = 20;

/** The ink still: its bead (measured in the still, 2752×1536) and how big it opens. */
const INK = { size: { w: 2752, h: 1536 }, bead: { x: 1378, y: 759, d: 188 }, sOpen: 0.85, sEnd: 0.9 } as const;
/** The dot's centre height: the idea sits here through both of its lines. */
const P_Y = 560;
/** The dot gathers to this share of its size before it erupts (Idea.tsx). */
const GATHERED = 0.9;

const useLayouts = () => {
  const ready = useTypeReady();
  const l1 = layOut(balance(MACHINES.text, 2, ready), SIZE.machines, { kind: 'centre', x: CX, y: LINE1_Y }, ready, { stop: false });
  // "Except one thing." and "The idea." share one full stop: the dot, then the ink's bead in the same place.
  const beadD = INK.bead.d * INK.sOpen;
  const stopD2 = STOP_D;
  const stopD3 = beadD / SIZE.idea;
  const at = (x: number, d: number) => ({ kind: 'stop' as const, x, baseline: P_Y + d / 2 });
  const p2 = layOut([EXCEPT.text], SIZE.except, at(CX, stopD2 * SIZE.except), ready, { stopD: stopD2 });
  const p3 = layOut([IDEA.text], SIZE.idea, at(CX, beadD), ready, { stopD: stopD3 });
  const mid = (L: typeof p2) => (L.box.left + L.box.right) / 2;
  const x = CX + (CX - (mid(p2) + mid(p3)) / 2);
  const l2 = layOut([EXCEPT.text], SIZE.except, at(x, stopD2 * SIZE.except), ready, { stopD: stopD2 });
  const l3 = layOut([IDEA.text], SIZE.idea, at(x, beadD), ready, { stopD: stopD3 });
  if (ready) {
    for (const [name, L] of [['line 1', l1], ['line 2', l2], ['line 3', l3]] as const) {
      if (L.box.left < SAFE16.left || L.box.right > SAFE16.right || L.box.top < SAFE16.top || L.box.bottom > SAFE16.bottom) {
        throw new Error(`Machines: ${name} leaves the safe area (${JSON.stringify(L.box)})`);
      }
    }
    const seedTop = SEED.cy - SEED.h / 2;
    if (seedTop - l1.box.bottom < CLEAR) throw new Error(`Machines: the line comes within ${Math.round(seedTop - l1.box.bottom)} px of the first card`);
  }
  return { ready, l1, l2, l3, P: { x, y: P_Y }, d2: stopD2 * SIZE.except };
};

/** The montage shot on screen at frame f, blurred only while its dolly is fast (the punch on the cut). */
const Montage: React.FC = () => {
  const f = useCurrentFrame();
  const s = SHOTS.find((x) => f >= x.from && f < x.to);
  if (!s) return null;
  const u = (f - s.from) / (s.to - s.from);
  return (
    <MotionBlur samples={dollySpeed(u) > 1.6 ? 5 : 1}>
      <Shot s={s} />
    </MotionBlur>
  );
};

/** The band the first line sits in: the stills darkened under it, so white reads on any of them. */
const Band: React.FC = () => (
  <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(5,6,8,0.8) 0px, rgba(5,6,8,0.62) 300px, rgba(5,6,8,0.25) 470px, rgba(5,6,8,0) 600px)' }} />
);

const Picture: React.FC = () => {
  const f = useCurrentFrame();
  const { ready, l1, l2, l3, P, d2 } = useLayouts();
  const dotT: DotTiming = { pop: T.line2 + ARRIVE.line2 - 2, kicks: [C.b(7), C.b(8), C.b(9)], alone: T.release, erupt: T.idea };
  const ink: InkSpec = { src: STILLS.ink.src, size: INK.size, bead: INK.bead, P, at: T.idea, open: C.b(10.5), end: T.end, dFrom: d2 * GATHERED, sOpen: INK.sOpen, sEnd: INK.sEnd };
  const machine = f < T.machine.stop;
  return (
    <>
      {f < T.shots[4] ? <Montage /> : null}
      {f >= T.shots[4] && machine ? <Wall t={T.machine} /> : null}
      {machine ? <Band /> : null}
      {machine ? <Words L={l1} at={T.line1} arrive={ARRIVE.line1} push={0.03} hold={T.machine.stop - T.line1} ready={ready} /> : null}
      {f >= T.line2 && f < T.idea + 3 ? <Dot x={P.x} y={P.y} d={d2} t={dotT} /> : null}
      {f >= T.line2 && f < T.release ? (
        <Words L={l2} at={T.line2} arrive={ARRIVE.line2} push={0.03} hold={T.release - T.line2} origin={{ x: P.x, y: P.y }} hits={[T.downbeat]} ready={ready} />
      ) : null}
      <Ink k={ink} />
      {f >= T.idea - 2 ? (
        <Words L={l3} at={T.idea - 2} arrive={ARRIVE.line3} push={0.05} hold={T.end - T.idea} origin={{ x: P.x, y: P.y }} ready={ready} />
      ) : null}
    </>
  );
};

const sound = (
  <>
    {/* The machine's only voice: a tiny tick per stamp, which stops when it does. */}
    {[...T.machine.stamps, T.machine.flood].map((at, i) => (
      <Sfx key={`stamp-${at}`} src={asmr.tick(i)} at={at} volume={0.22 + 0.03 * i} />
    ))}
    {/* The stop: lights off, felt more than heard. */}
    <Sfx src={asmr.thump} at={T.machine.stop} volume={0.3} />
    {/* The idea bursts: a fast whoosh that rises while the dot gathers (silent under the line's reading) and stops dead
        on the eruption (its file's last loud frame is 21), with the dot's own soft pop on it. */}
    <Sfx src={whoosh.fast.src} at={T.idea - 21} volume={0.35} />
    <Sfx src={asmr.pop(2)} at={T.idea} volume={0.24} />
  </>
);

export const Machines: React.FC = () => (
  <TStage ground="night" sfx={sound}>
    <Picture />
  </TStage>
);
