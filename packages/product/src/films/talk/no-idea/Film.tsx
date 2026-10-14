import React from 'react';
import { TalkFilm, takeFrames } from '../TalkFilm';
import { BEATS } from './edit';
import { take } from './take';

export const NO_IDEA_FRAMES = takeFrames(take);

/** "No idea what to post": his own A-roll (2026-10-12), one scene per beat. No music until he picks one. */
export const NoIdea: React.FC = () => <TalkFilm take={take} beats={BEATS} />;
