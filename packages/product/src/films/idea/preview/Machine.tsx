import React from 'react';
import { AbsoluteFill, Composition, registerRoot } from 'remotion';
import { loadMySocialFonts } from '../../../fonts';
import { SceneTrack, type TrackScene } from '../../../lib/SceneTrack';
import { Machine, LEN } from '../scenes/Machine';
import { Making, LEN as MAKING_LEN } from '../scenes/Making';

loadMySocialFonts();

/**
 * Scene 4 on its own (Idea-Machine), and scenes 3 → 4 back to back (Idea-MakingMachine), played the way the
 * film plays them (lib/SceneTrack), to judge the cut into it (Making's frame 179 → the Machine's frame 0 is
 * frame 179 → 180 here):
 *
 *   node scripts/stills.mjs Idea-Machine 0 54 194 --entry src/films/idea/preview/Machine.tsx
 *   node scripts/stills.mjs Idea-MakingMachine 176 178 179 180 181 184 --entry src/films/idea/preview/Machine.tsx
 */
const Framed: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: '#f7f4ee' }}>
    <Machine />
  </AbsoluteFill>
);

const SCENES: TrackScene[] = [
  { id: 'Idea-03-making', name: '3 Making', component: Making, frames: MAKING_LEN },
  { id: 'Idea-04-machine', name: '4 The machine', component: Machine, frames: LEN },
];
const MakingMachine: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: '#f7f4ee' }}>
    <SceneTrack scenes={SCENES} />
  </AbsoluteFill>
);

registerRoot(() => (
  <>
    <Composition id="Idea-Machine" component={Framed} durationInFrames={LEN} fps={30} width={1920} height={1080} />
    <Composition id="Idea-MakingMachine" component={MakingMachine} durationInFrames={MAKING_LEN + LEN} fps={30} width={1920} height={1080} />
  </>
));
