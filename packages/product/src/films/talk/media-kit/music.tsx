import React from 'react';
import { interpolate, staticFile } from 'remotion';
import { Audio } from '@remotion/media';
import { findPhrase, msToFrame } from '../lib';
import { takeFrames } from '../TalkFilm';
import { take } from './take';

/**
 * The music bed, supplied by Mustafa with the voice-over on 2026-10-11: "Cool Background Music For
 * Videos - Funky Hip-Hop [Royalty Free - Commercial Use].mp3" (67 s). Its title is all we know of
 * its licence; confirm where it came from before the film posts (sound.md: a title is not a
 * licence). public/music is git-ignored; recreate the WAV from the MP3 with
 *
 *   ffmpeg -i "<the mp3>" -ar 48000 -c:a pcm_s16le public/music/funky-hiphop-89bpm.wav
 *
 * Mapped on 2026-10-11 (numpy, as in sound.md): 89.0 BPM, kick on 1, snare on 2 and 4, the same
 * energy bar after bar, and one stop: half a second of silence that ends on a downbeat 10.92 s in.
 * The song plays straight through from that comeback, never cut (sound.md: "never cut the song"):
 *
 *   - The question is cold, voice only. The band comes in on the song's own comeback, on "kit".
 *   - The voice sits on the song's grid by luck: "Copy" and "Send" fall on beats, "It tells you" on
 *     a downbeat. The edit lands its hits on the grid where a word is near one (beatFrame).
 *   - The music stops dead on the turn's cut to night ("not even the best part") and comes back on
 *     the downbeat with "It tells you who opened it", the punch-through.
 *   - After the last word it lifts, then fades out over the end card.
 */
export const MUSIC = 'music/funky-hiphop-89bpm.wav';

const FPS = take.fps;
const BEAT_S = 60 / 89;
const BAR_S = 4 * BEAT_S;
/** The song's comeback after its stop, in song seconds. */
const COMEBACK_S = 10.92;

const wordMs = (phrase: string) => {
  const i = findPhrase(take.captions, phrase);
  if (i < 0) throw new Error(`music: "${phrase}" is not in the voice-over`);
  return take.captions[i].startMs;
};

/** The reveal lands on a downbeat; the comeback is the downbeat a whole number of bars before it that falls nearest "kit". */
const REVEAL_S = wordMs('It tells you who opened') / 1000;
const BARS = Math.round((REVEAL_S - wordMs('kit') / 1000) / BAR_S);
/** Song frames skipped, so the song's comeback falls BARS bars before the reveal. */
const TRIM = Math.round((COMEBACK_S - (REVEAL_S - BARS * BAR_S)) * FPS);

/** A beat in film frames (20.2: 89 BPM never lands on whole frames, so moments placed on it are fractional). */
export const BEAT_FRAMES = BEAT_S * FPS;
/** The film frame (fractional) of beat n of the song, counted from its comeback: 0 is the comeback, every 4th a downbeat. */
export const beatFrame = (n: number) => (COMEBACK_S + n * BEAT_S) * FPS - TRIM;
/** The film frame of the song's beat nearest `frame`; `per` 2 counts eighth notes. */
export const nearestBeat = (frame: number, per = 1) => beatFrame(Math.round(((frame - beatFrame(0)) / BEAT_FRAMES) * per) / per);
/** The film frame of the first beat at or after `frame`. */
export const beatAfter = (frame: number) => beatFrame(Math.ceil((frame - beatFrame(0)) / BEAT_FRAMES - 1e-6));

/** Under the voice (about -17 LUFS) the bed sits near -28 LUFS; with the voice gone it lifts to about -21. */
const BED = 0.1;
const LIFT = 0.22;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const MusicBed: React.FC = () => {
  const comeback = Math.floor(beatFrame(0));
  const turn = msToFrame(wordMs('not even the best part'), FPS);
  const reveal = msToFrame(REVEAL_S * 1000, FPS);
  const voiceEnd = msToFrame(take.durationMs, FPS);
  const end = takeFrames(take);
  return (
    <Audio
      src={staticFile(MUSIC)}
      trimBefore={TRIM}
      volume={(f) => {
        if (f < turn) return BED * interpolate(f, [comeback - 2, comeback], [0, 1], clamp);
        if (f < reveal) return BED * interpolate(f, [turn - 1, turn], [1, 0], clamp);
        return interpolate(f, [voiceEnd, voiceEnd + 8, end - 14, end - 1], [BED, LIFT, LIFT, 0], clamp);
      }}
    />
  );
};
