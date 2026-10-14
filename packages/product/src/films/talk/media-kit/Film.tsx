import React from 'react';
import { AbsoluteFill } from 'remotion';
import { TalkFilm, takeFrames } from '../TalkFilm';
import { BEATS } from './edit';
import { MusicBed } from './music';
import { take } from './take';

export { take };

/** The faceless media-kit film on its voice-over (take.ts), with the music bed under it (music.tsx). */
export const MEDIA_KIT_FRAMES = takeFrames(take);
export const MediaKit: React.FC = () => (
  <AbsoluteFill>
    <TalkFilm take={take} beats={BEATS} />
    <MusicBed />
  </AbsoluteFill>
);
