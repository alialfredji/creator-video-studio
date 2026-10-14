import React from 'react';
import { AbsoluteFill } from 'remotion';
import { SceneTrack, type TrackScene } from '../../lib/SceneTrack';
import { SafeGuides } from '../reel/SafeGuides';
import {
  beat,
  Draw,
  DRAW_LEN,
  Drop,
  DROP_LEN,
  Flip,
  FLIP_LEN,
  Lines,
  LINES_TEXT,
  linesFrames,
  Mark,
  Orbit,
  ORBIT_LEN,
  Pulse,
  PULSE_LEN,
  Slam,
  SLAM_LEN,
  Split,
  SPLIT_LEN,
  Stack,
  STACK_LEN,
  Tunnel,
  TUNNEL_LEN,
} from '../../kit';

/**
 * The motion showreels: 10 s each, 9:16, built only from the scene kit
 * (src/kit). Each beat is one word acting out the craft it names; hard cuts;
 * the mark resolves at the end. No data on screen, so no facts file.
 * See HANDOFF.md.
 */
const SECONDS_10 = 300;
/** The mark takes whatever is left of the 10 s. */
const withMark = (beats: TrackScene[], theme: 'light' | 'night' | 'electric'): TrackScene[] => [
  ...beats,
  beat(`Mark-${theme}`, Mark, { text: 'Mysocial', theme }, SECONDS_10 - beats.reduce((n, b) => n + b.frames, 0)),
];

/** Light: the house look. Physics, rhythm, depth, type, speed. */
export const SHOWREEL_FILM = withMark(
  [
    beat('Physics', Drop, { text: 'Physics.', theme: 'light' }, DROP_LEN),
    beat('Rhythm', Pulse, { text: 'Rhythm.', theme: 'light' }, PULSE_LEN),
    beat('Depth', Tunnel, { text: 'Depth.', theme: 'light' }, TUNNEL_LEN),
    beat('Type', Stack, { text: 'Type.', theme: 'light' }, STACK_LEN),
    beat('Speed', Slam, { text: 'Speed.', theme: 'light' }, SLAM_LEN),
  ],
  'light',
);

/** Night: the dark look, the new choreographies. Draw, orbit, flip, split. */
export const SHOWREEL_NIGHT_FILM = withMark(
  [
    beat('Draw', Draw, { text: 'Draw.', theme: 'night' }, DRAW_LEN),
    beat('Orbit', Orbit, { text: 'Orbit.', theme: 'night' }, ORBIT_LEN),
    beat('Flip', Flip, { text: 'Flip.', theme: 'night' }, FLIP_LEN),
    beat('Split', Split, { text: 'Split.', to: 'Reveal.', theme: 'night' }, SPLIT_LEN),
  ],
  'night',
);

/** Electric: the gradient ground. The tagline, then three fast beats. */
export const SHOWREEL_ELECTRIC_FILM = withMark(
  [
    beat('Tagline', Lines, { text: LINES_TEXT, theme: 'electric' }, linesFrames(LINES_TEXT)),
    beat('Bounce', Drop, { text: 'Bounce.', theme: 'electric' }, 46),
    beat('Deeper', Tunnel, { text: 'Deeper.', theme: 'electric' }, 44),
    beat('Faster', Slam, { text: 'Faster.', theme: 'electric' }, 38),
  ],
  'electric',
);

export const SHOWREEL_LEN = SECONDS_10;

export const Showreel: React.FC = () => <SceneTrack scenes={SHOWREEL_FILM} />;
export const ShowreelNight: React.FC = () => <SceneTrack scenes={SHOWREEL_NIGHT_FILM} />;
export const ShowreelElectric: React.FC = () => <SceneTrack scenes={SHOWREEL_ELECTRIC_FILM} />;

export const ShowreelSafeCheck: React.FC = () => (
  <AbsoluteFill>
    <Showreel />
    <SafeGuides />
  </AbsoluteFill>
);
