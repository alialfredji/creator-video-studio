import { random, staticFile } from 'remotion';

/**
 * The film's ASMR sound kit (public/sfx): close, quiet, tactile. Most of it is
 * synthesized by `npm run make-sfx`; the pops, the scan sweep and the success
 * bells are real recordings from Mixkit (see HANDOFF.md, "Sound"). Short sounds come in
 * variants; pass an index so a run of taps walks through them instead of
 * repeating one sample.
 */
const v = (name: string, count: number) => (i = 0) => staticFile(`sfx/${name}-${((Math.round(i) % count) + count) % count}.wav`);

export const asmr = {
  /** fingertip tap on a card */
  tap: v('tap', 4),
  /** the smallest crisp tick: checks, fills, hovers */
  tick: v('tick', 4),
  /** soft mechanical key press + release */
  key: v('key', 6),
  /** a real recorded pop (Mixkit 2358); index = pitch step, 0 low … 5 high */
  pop: v('pop', 6),
  swish: staticFile('sfx/swish.wav'),
  swishSoft: staticFile('sfx/swish-soft.wav'),
  swishLong: staticFile('sfx/swish-long.wav'),
  /** the scan passing over a post: a soft sand swish (Mixkit 1494) */
  beam: staticFile('sfx/scan.wav'),
  /** success: a small real bell (Mixkit 3109) */
  chime: staticFile('sfx/bell.wav'),
  /** the quieter, warmer success: a soft chord chime (Mixkit 1107) */
  chimeLow: staticFile('sfx/bell-warm.wav'),
  /** the power-up flash: a crystal shimmer (Mixkit 3108) */
  sparkle: staticFile('sfx/crystal.wav'),
  thump: staticFile('sfx/thump.wav'),
  rise: staticFile('sfx/rise.wav'),
};

/**
 * Real transition whooshes (Mixkit, downloaded with Mustafa's OK 2026-09-25,
 * each levelled to -20 LUFS, untrimmed so `peak` is exact). Place one with its
 * peak on the moment: `at = moment - Math.round(peak * fps)`. Used sparingly,
 * on the cuts and camera moves of the music cuts ("risers and whooshes…
 * sometimes, as long as it doesn't hurt the design").
 */
export const whoosh = {
  /** 1492 "Cinematic whoosh fast transition": a swell that builds into a cut */
  cinematic: { src: staticFile('sfx/whoosh-cinematic.wav'), peak: 1.08 },
  /** 1490 "Fast whoosh transition": a quick rise to a hard stop, for a hit on a cut */
  fast: { src: staticFile('sfx/whoosh-fast.wav'), peak: 0.72 },
  /** 1489 "Air woosh": a pass-by, for camera moves */
  air: { src: staticFile('sfx/whoosh-air.wav'), peak: 0.72 },
  /** 2350 "Magic sparkle whoosh": a shimmering burst */
  sparkle: { src: staticFile('sfx/whoosh-sparkle.wav'), peak: 0.45 },
  /** 3005 "Explainer video pops whoosh light pop": a 0.18 s pop (not used yet) */
  pop: { src: staticFile('sfx/pop-light.wav'), peak: 0.03 },
};

/**
 * Key-press frames for text typing in between two frames: one press every
 * `every` frames (a human ~12–15 keys a second), nudged by a deterministic
 * jitter so the rhythm breathes.
 */
export const typingFrames = (from: number, to: number, every = 2, seed = 'type') => {
  const out: number[] = [];
  for (let f = from, k = 0; f < to; f += every, k++) out.push(Math.round(f + (random(`${seed}-${k}`) - 0.5) * 0.8));
  return out;
};
