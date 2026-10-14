import React from 'react';
import { AbsoluteFill } from 'remotion';
import { SceneTrack } from '../../lib/SceneTrack';
import { REEL_FILM } from './film';
import { REEL_SHORT_FILM } from './short';
import { SafeGuides } from './SafeGuides';

/** The Mysocial reel: the launch film, vertical (see film.ts). */
export const MySocialReel: React.FC = () => <SceneTrack scenes={REEL_FILM} />;

/** The reel with the platform overlay zones drawn over it, for checking stills. Never published. */
export const MySocialReelSafeCheck: React.FC = () => (
  <AbsoluteFill>
    <MySocialReel />
    <SafeGuides />
  </AbsoluteFill>
);

/** The short reel: the reel cut to its spine (see short.ts). */
export const MySocialReelShort: React.FC = () => <SceneTrack scenes={REEL_SHORT_FILM} />;

export const MySocialReelShortSafeCheck: React.FC = () => (
  <AbsoluteFill>
    <MySocialReelShort />
    <SafeGuides />
  </AbsoluteFill>
);
