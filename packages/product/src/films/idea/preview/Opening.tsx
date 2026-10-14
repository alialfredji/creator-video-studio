import React from 'react';
import { AbsoluteFill, Composition, registerRoot } from 'remotion';
import { loadMySocialFonts } from '../../../fonts';
import { SceneTrack, type TrackScene } from '../../../lib/SceneTrack';
import { Nothing, LEN as NOTHING_LEN } from '../scenes/Nothing';
import { Brainstorm, LEN as BRAINSTORM_LEN } from '../scenes/Brainstorm';
import { Making, LEN as MAKING_LEN } from '../scenes/Making';

loadMySocialFonts();

/**
 * Scenes 1–3 back to back, played the way the film will play them (lib/SceneTrack: pictures cut on the
 * frame, sounds ring across the cut), to judge the handoffs between Nothing, Brainstorm and Making:
 *
 *   node scripts/stills.mjs Idea-Opening --clip out/idea/opening.mp4 --entry src/films/idea/preview/Opening.tsx
 */
const SCENES: TrackScene[] = [
  { id: 'Idea-01-nothing', name: '1 Nothing', component: Nothing, frames: NOTHING_LEN },
  { id: 'Idea-02-brainstorm', name: '2 Brainstorm', component: Brainstorm, frames: BRAINSTORM_LEN },
  { id: 'Idea-03-making', name: '3 Making', component: Making, frames: MAKING_LEN },
];

const Opening: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: '#f7f4ee' }}>
    <SceneTrack scenes={SCENES} />
  </AbsoluteFill>
);

registerRoot(() => <Composition id="Idea-Opening" component={Opening} durationInFrames={NOTHING_LEN + BRAINSTORM_LEN + MAKING_LEN} fps={30} width={1920} height={1080} />);
