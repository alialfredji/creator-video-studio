import React from 'react';
import { AbsoluteFill, interpolate, staticFile, useVideoConfig } from 'remotion';
import { Audio } from '@remotion/media';
import { StingVariantContext } from '../../../lib/sting';
import { TalkFilm, takeFrames } from '../TalkFilm';
import { PhraseCaptions } from './Captions';
import { CAPTION_LINES } from './lines';
import { BEATS } from './edit';
import { take } from './take';

export const CLAUDE_MACHINE_FRAMES = takeFrames(take);

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/**
 * The music he sent on 2026-10-12: "Majestic AMBIENT Background Music Free Download.mp3" (130 s; the title
 * is not a licence: confirm where it comes from before posting). public/music is git-ignored: to render,
 * recreate public/music/majestic-ambient-bed.mp3 from the source with
 *   ffmpeg -i <source.mp3> -af "highpass=f=35,equalizer=f=300:t=o:w=1:g=-2,equalizer=f=2800:t=o:w=1.3:g=-3.5" -ar 48000 -c:a libmp3lame -b:a 192k public/music/majestic-ambient-bed.mp3
 * (rumble out, a little mud and the 2.8 kHz presence band dipped so his words stay clear over it; the
 * bass and the drop untouched; −15.9 LUFS after the EQ).
 *
 * The song is never cut; the film starts 3.4 s into it, so its structure lands on the film's moments
 * (mapped 2026-10-12 with numpy on the bass band and spectral flux): the bass enters on "and ask it to
 * break it down" (song 13.2 s), the bass stops for a breath just before "the link" (44.0–44.4 s), and the
 * full section drops on the logo lock (46.6 s → film 43.2 s). Under his voice the bed sits 18–25 dB down
 * (0.12; the song grows from −41 to −35 LUFS against his −16), so it builds without ever reaching his words.
 *
 * The close, measured on cut 6's render: the song breathes (sub-bass silent) on frames 1291–1296, its
 * downbeat lands on frame 1296.7 against the lock on 1296, and the full band swells in 0.4 s later
 * (1–4 kHz +12 dB, the part a phone speaker plays). The swell starts on the end of "bio." and reaches 0.5,
 * about −21 LUFS, the level the media-kit close lifts to (at 0.36 it sat at −23.7, 8 dB under his voice),
 * then fades over the last 0.8 s so the swell plays out at full before it goes.
 */
const MUSIC = { src: 'music/majestic-ambient-bed.mp3', from: 3.4, bed: 0.12, close: 0.5 } as const;

const Score: React.FC = () => {
  const { fps, durationInFrames } = useVideoConfig();
  const said = Math.round((take.captions[take.captions.length - 1].endMs / 1000) * fps);
  const volume = (f: number) => {
    const fadeIn = interpolate(f, [0, 8], [0, 1], clamp);
    const lift = interpolate(f, [said, said + 20], [0, 1], clamp);
    const out = interpolate(f, [durationInFrames - 24, durationInFrames - 1], [1, 0], clamp);
    return (MUSIC.bed + (MUSIC.close - MUSIC.bed) * lift) * fadeIn * out;
  };
  return <Audio src={staticFile(MUSIC.src)} trimBefore={Math.round(MUSIC.from * fps)} volume={volume} />;
};

/**
 * "Claude social media machine": his own A-roll (2026-10-12), one scene per beat, plain subtitle captions
 * (lines.ts) in place of TalkFilm's one-word captions, and his music bed. With music the logo lock uses the
 * short sound (StingVariantContext 'D'); the scene previews, without music, keep the choir.
 */
export const ClaudeMachine: React.FC = () => (
  <StingVariantContext.Provider value="D">
    <AbsoluteFill>
      <TalkFilm take={take} beats={BEATS} captions={false} />
      <PhraseCaptions take={take} beats={BEATS} lines={CAPTION_LINES} />
      <Score />
    </AbsoluteFill>
  </StingVariantContext.Provider>
);
