import React from 'react';
import { AbsoluteFill, interpolate, staticFile } from 'remotion';
import { Audio } from '@remotion/media';
import { SceneTrack, type TrackScene } from '../../lib/SceneTrack';
import { S03Remember } from '../../scenes/S03Remember';
import { S05Scan } from '../../scenes/S05Scan';
import { CLEAR, READY_FROM, S05cMemoryReady } from '../../scenes/S05cAnalyzing';
import { S06TopicMap } from '../../scenes/S06TopicMap';
import { S06bWords } from '../../scenes/S06bWords';
import { S06cImages } from '../../scenes/S06cImages';
import { DIVE_AT, S06dWhy } from '../../scenes/S06dWhy';
import { BURST, S06eAsking } from '../../scenes/S06eAsking';
import { S06fAcross } from '../../scenes/S06fAcross';
import { FLASH, S08PowerUp } from '../../scenes/S08PowerUp';
import { S09Understand } from '../../scenes/S09Understand';
import { S11Create } from '../../scenes/S11Create';
import { S13Prompts } from '../../scenes/S13Prompts';
import { AVAILABLE_LEN, S17Available } from '../../scenes/S17Available';
import { FLY, S14Recap } from '../../scenes/S14Recap';
import { S02Reveal } from '../../scenes/S02Reveal';
import { S04Connect } from '../../scenes/S04Connect';
import { S10HitDna } from '../../scenes/S10HitDna';
import { S15EndCard } from '../../scenes/S15EndCard';
import { S16Grow } from '../../scenes/S16Grow';
import { R02Reveal } from './scenes/R02Reveal';
import { R04Connect } from './scenes/R04Connect';
import { R10HitDna } from './scenes/R10HitDna';
import { R14Recap } from './scenes/R14Recap';
import { R15EndCard } from './scenes/R15EndCard';
import { R16Grow } from './scenes/R16Grow';
import { SafeGuides } from './SafeGuides';
import { StingVariantContext } from '../../lib/sting';
import { Sfx } from '../../lib/Sfx';
import { whoosh } from '../../lib/asmr';
import { PAN as GROW_PAN } from '../../lib/grow';

/*
 * The short cut with a music bed, in both formats: the reel (9:16) and the
 * landscape film (16:9, Mustafa: "a short version that is landscape as well").
 * One timeline, CUT, drives both; each format fills its slots with its own
 * scenes, which share their timing, so the two stay in step with the song.
 * (Mustafa, 2026-09-25: sync the movements to the drops "as long as we don't
 * disturb the understanding".) Same scenes as short.ts. The song plays straight through, never cut (his note on the first
 * version: "you're cutting the music… you can do the matching of the song much
 * more perfectly"). The film is fitted to the song instead: it starts 24.17 s
 * in, so that
 *
 *   - every cut lands on a beat, and "Your memory is ready" settles on a bar's
 *     downbeat, over the first drop's full energy;
 *   - the quieter breakdown falls under the topic map and 17×, the reading;
 *   - the song's own one-second silence falls on the cut to the power-up: 17×
 *     holds in the silence, the build starts as the cards feed in, and the
 *     second drop lands on the flash;
 *   - the logo lands on the downbeat that opens a 4-bar phrase, 12 bars after
 *     the drop; the music fades out under the end card.
 *
 * Scene lengths only ever gain hold, or lose one or two frames of it; no line
 * loses reading time.
 *
 * The track is "Upbeat Background Music For Videos (No Copyright)", 150 BPM,
 * supplied by Mustafa as an MP3 in 2026-09; he confirmed on 2026-09-25 that it
 * is non-copyrighted and free to use. public/music stays git-ignored for size
 * (an 18 MB WAV); recreate it from the MP3 with the command in HANDOFF.md.
 */

export const MUSIC = staticFile('music/upbeat-150bpm.wav');

/** 150 BPM at 30 fps: a beat is exactly 12 frames, a bar 48, a 4-bar phrase 192. */
const BEAT = 12;
const PHRASE = 16 * BEAT;

/**
 * The song's landmarks, in frames from its start (measured 2026-09-25 from
 * onset strength and loudness jumps; the beat grid holds at exactly 150 BPM).
 */
const SONG = {
  breakdown: 1164, // 38.80 s: the first drop gives way
  gap: 1326, // 44.20 s: a one-second silence…
  build2: 1356, // 45.19 s: …then the build, a near-silent breath at 49.1 s and a filtered swell…
  drop2: 1500, // 50.00 s: …and the bass lands on the bar line (+10 dB below 150 Hz)
};

/**
 * Scene lengths fitted to the song. The film's lengths are in brackets. Cuts
 * fall on the song's beats, which sit 7 frames into every 12 here (the song
 * starts between two beats).
 */
/** The recap with the quick logo sound: the choir's slow swell drags at 150 BPM. */
const withQuickSting = (Recap: React.FC): React.FC => () => (
  <StingVariantContext.Provider value="D">
    <Recap />
  </StingVariantContext.Provider>
);

type Slot = 'reveal' | 'remember' | 'connect' | 'scan' | 'ready' | 'topic' | 'words' | 'images' | 'why' | 'asking' | 'across' | 'power' | 'understand' | 'hitdna' | 'create' | 'prompts' | 'grow' | 'recap' | 'end' | 'available';

/** The timeline, format-free. */
const CUT: Array<{ slot: Slot; name: string; frames: number }> = [
  { slot: 'reveal', name: '2 Reveal', frames: 43 }, // [45]: 7 frames, then 3 beats
  { slot: 'remember', name: '3 Remember.', frames: 2 * BEAT }, // [26]
  { slot: 'connect', name: '4 Sources → memory → AI', frames: 11 * BEAT }, // [117]
  { slot: 'scan', name: '5 Scan', frames: 6 * BEAT }, // [63]
  { slot: 'ready', name: '5c Your memory is ready', frames: 6 * BEAT }, // [70]: settles on a downbeat
  { slot: 'topic', name: '6 Topic map', frames: 15 * BEAT }, // [180]
  { slot: 'words', name: '6b 17× words', frames: 9 * BEAT }, // [102]
  { slot: 'images', name: '6c Images that travel', frames: 12 * BEAT }, // [137]
  { slot: 'why', name: '6d Why people respond', frames: 10 * BEAT }, // [112]
  { slot: 'asking', name: '6e What they ask for', frames: 16 * BEAT }, // [168]: a longer read on the card
  { slot: 'across', name: '6f Gaps between channels', frames: 161 }, // [139]: the breakdown and then the song's silence under the count; its last beat holds in the silence
  // why + asking + across keep whole bars against the first version (185 frames), so every downbeat holds.
  { slot: 'power', name: '8 Power up', frames: 211 }, // [206]: cut in the silence; the flash on the second drop
  { slot: 'understand', name: '9 Understand.', frames: 2 * BEAT }, // [26]
  { slot: 'hitdna', name: '10 Hit DNA', frames: 7 * BEAT }, // [73]
  { slot: 'create', name: '11 Create.', frames: 2 * BEAT }, // [26]
  { slot: 'prompts', name: '13 Prompts', frames: 13 * BEAT }, // [141]
  { slot: 'grow', name: '16 Make more of what wins', frames: 15 * BEAT }, // [165]: a longer look at +319%
  { slot: 'recap', name: '14 Recap', frames: 56 }, // the logo lands on a phrase downbeat, with the quick sting
  { slot: 'end', name: '15 End card', frames: 112 }, // [109]: the last beat cuts in on the song's beat
  { slot: 'available', name: '17 Available on the web and iOS', frames: AVAILABLE_LEN }, // the music fades out
];

const REEL_PARTS: Record<Slot, React.FC> = {
  reveal: R02Reveal, remember: S03Remember, connect: R04Connect, scan: S05Scan, ready: S05cMemoryReady, topic: S06TopicMap, words: S06bWords, images: S06cImages, why: S06dWhy, asking: S06eAsking, across: S06fAcross, power: S08PowerUp,
  understand: S09Understand, hitdna: R10HitDna, create: S11Create, prompts: S13Prompts, grow: R16Grow, recap: withQuickSting(R14Recap), end: R15EndCard, available: S17Available,
};
const WIDE_PARTS: Record<Slot, React.FC> = {
  reveal: S02Reveal, remember: S03Remember, connect: S04Connect, scan: S05Scan, ready: S05cMemoryReady, topic: S06TopicMap, words: S06bWords, images: S06cImages, why: S06dWhy, asking: S06eAsking, across: S06fAcross, power: S08PowerUp,
  understand: S09Understand, hitdna: S10HitDna, create: S11Create, prompts: S13Prompts, grow: S16Grow, recap: withQuickSting(S14Recap), end: S15EndCard, available: S17Available,
};
const film = (prefix: string, parts: Record<Slot, React.FC>): TrackScene[] => CUT.map((c) => ({ id: `${prefix}-${c.slot}`, name: c.name, component: parts[c.slot], frames: c.frames }));

export const REEL_SHORT_MUSIC_FILM = film('Music', REEL_PARTS);
export const WIDE_SHORT_MUSIC_FILM = film('WideMusic', WIDE_PARTS);

/** Both formats run the same length. */
export const SHORT_MUSIC_LEN = CUT.reduce((n, c) => n + c.frames, 0);
export const REEL_SHORT_MUSIC_LEN = SHORT_MUSIC_LEN;
const startOf = (slot: Slot) => {
  let at = 0;
  for (const c of CUT) {
    if (c.slot === slot) return at;
    at += c.frames;
  }
  throw new Error(`no slot ${slot}`);
};

// Where the film's moments fall.
const POWER_AT = startOf('power');
const FLASH_AT = POWER_AT + FLASH;
const READY_SETTLES = startOf('ready') + (CLEAR - READY_FROM) + 5;
const LOGO_AT = startOf('recap') + FLY + 18;

/** The whole song, one piece: where in it the film's first frame falls, so the second drop is the flash. */
export const SONG_AT = SONG.drop2 - FLASH_AT;
const songFrame = (filmFrame: number) => SONG_AT + filmFrame;
/** The song's beat phase in film frames (its beats fall on frames ≡ this, mod 12). */
const PHASE = (((SONG.drop2 - SONG_AT) % BEAT) + BEAT) % BEAT;
const onBeat = (f: number) => (((f - PHASE) % BEAT) + BEAT) % BEAT === 0;
const onDownbeat = (f: number) => ((((f - (SONG.drop2 - SONG_AT)) % (4 * BEAT)) + 4 * BEAT) % (4 * BEAT)) === 0;
/** The music fades out over the last beat of the film. */
const FADE_OUT = AVAILABLE_LEN + 12;

// Checks, so a retimed scene can't quietly knock the film off the song.
const check = (ok: boolean, what: string) => {
  if (!ok) console.warn(`shortMusic: ${what}`);
};
check(SONG_AT >= 0, 'the film starts before the song');
check(songFrame(POWER_AT) >= SONG.gap && songFrame(POWER_AT) < SONG.build2, 'the cut to the power-up is not in the song\'s silence');
check(onDownbeat(READY_SETTLES), '"Your memory is ready" does not settle on a downbeat');
check((LOGO_AT - FLASH_AT) % PHRASE === 0, 'the logo is not on a phrase downbeat after the drop');
CUT.reduce((at, c) => {
  // The end card continues the recap's mark without a cut, so it needn't be on a beat.
  if (at > 0 && at !== POWER_AT && c.slot !== 'end') check(onBeat(at), `the cut into ${c.name} is not on a beat`);
  return at + c.frames;
}, 0);

/** Music under the sound effects: loud enough to drive it, low enough that every tap and pop stays clear. */
const BED = 0.22;

export const MusicBed: React.FC = () => (
  <Audio
    src={MUSIC}
    trimBefore={SONG_AT}
    volume={(f) =>
      BED * interpolate(f, [0, 3], [0, 1], { extrapolateRight: 'clamp' }) * interpolate(f, [SHORT_MUSIC_LEN - FADE_OUT, SHORT_MUSIC_LEN], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    }
  />
);

/**
 * Risers into the two lifts the song doesn't already build to (Mustafa: "we
 * need to have risers sometimes… as long as it doesn't hurt the design"). The
 * real Mixkit riser from the logo stings (2589, peaking 1.6 s in): one under
 * the scan into "Your memory is ready", one under the recap into the logo. The
 * flash already has the song's own build.
 */
const RISER = staticFile('sfx/reveal-riser.wav');
const RISER_PEAK = 48;
const LIFTS = [
  { at: READY_SETTLES - RISER_PEAK, volume: 0.35 },
  { at: LOGO_AT - RISER_PEAK, volume: 0.35 },
];
const Lifts: React.FC = () => (
  <>
    {LIFTS.map((l) => (
      <Sfx key={l.at} src={RISER} at={l.at} volume={l.volume} />
    ))}
  </>
);

/**
 * Real whooshes (Mixkit, lib/asmr `whoosh`) on six moments, each placed so its
 * peak lands on the moment: into the topic map, the dive into the post, the
 * comment burst, out of the power-up into "Understand.", the pan down to the
 * follower curve, into the last beat. Never on a line being read.
 */
type Swoosh = { kind: keyof typeof whoosh; moment: number; volume: number };
const SWOOSHES: Swoosh[] = [
  { kind: 'cinematic', moment: startOf('topic'), volume: 0.35 },
  { kind: 'air', moment: startOf('why') + DIVE_AT + 10, volume: 0.4 },
  { kind: 'sparkle', moment: startOf('asking') + BURST[0] + 3, volume: 0.4 },
  { kind: 'fast', moment: startOf('understand'), volume: 0.35 },
  { kind: 'air', moment: startOf('grow') + Math.round((GROW_PAN[0] + GROW_PAN[1]) / 2), volume: 0.35 },
  { kind: 'cinematic', moment: startOf('available'), volume: 0.3 },
];
const Whooshes: React.FC = () => (
  <>
    {SWOOSHES.map((w) => (
      <Sfx key={`${w.kind}-${w.moment}`} src={whoosh[w.kind].src} at={w.moment - Math.round(whoosh[w.kind].peak * 30)} volume={w.volume} />
    ))}
  </>
);

export const MySocialReelShortMusic: React.FC = () => (
  <AbsoluteFill>
    <SceneTrack scenes={REEL_SHORT_MUSIC_FILM} />
    <MusicBed />
    <Lifts />
    <Whooshes />
  </AbsoluteFill>
);

/** The landscape short, with the same song and the same sync. */
export const MySocialLaunchShortMusic: React.FC = () => (
  <AbsoluteFill>
    <SceneTrack scenes={WIDE_SHORT_MUSIC_FILM} />
    <MusicBed />
    <Lifts />
    <Whooshes />
  </AbsoluteFill>
);

export const MySocialReelShortMusicSafeCheck: React.FC = () => (
  <AbsoluteFill>
    <MySocialReelShortMusic />
    <SafeGuides />
  </AbsoluteFill>
);
