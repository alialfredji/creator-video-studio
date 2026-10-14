import React from 'react';
import { AbsoluteFill, Composition, registerRoot } from 'remotion';
import { loadMySocialFonts } from '../../../fonts';
import { SceneTrack, type TrackScene } from '../../../lib/SceneTrack';
import { Idea, LEN } from '../scenes/Idea';
import { Machine, LEN as MACHINE_LEN } from '../scenes/Machine';
import { Memory, LEN as MEMORY_LEN } from '../scenes/Memory';

loadMySocialFonts();

/**
 * Scene 5 on its own (Idea-Idea), and scenes 4 → 5 → 6 back to back (Idea-Handoffs: the Machine, the Idea,
 * then the first second of Memory), played the way the film plays them (lib/SceneTrack), to judge both cuts:
 *
 *   node scripts/stills.mjs Idea-Idea 0 30 60 89 --entry src/films/idea/preview/Idea.tsx
 *   node scripts/stills.mjs Idea-Handoffs --clip out/idea/machine-idea.mp4 --entry src/films/idea/preview/Idea.tsx
 */
const Framed: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: '#f7f4ee' }}>
    <Idea />
  </AbsoluteFill>
);

const MEMORY_HEAD = 30;
const SCENES: TrackScene[] = [
  { id: 'Idea-04-machine', name: '4 The machine', component: Machine, frames: MACHINE_LEN },
  { id: 'Idea-05-idea', name: '5 The idea', component: Idea, frames: LEN },
  { id: 'Idea-06-memory', name: '6 The memory', component: Memory, frames: Math.min(MEMORY_HEAD, MEMORY_LEN) },
];
const Handoffs: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: '#f7f4ee' }}>
    <SceneTrack scenes={SCENES} />
  </AbsoluteFill>
);

registerRoot(() => (
  <>
    <Composition id="Idea-Idea" component={Framed} durationInFrames={LEN} fps={30} width={1920} height={1080} />
    <Composition id="Idea-Handoffs" component={Handoffs} durationInFrames={MACHINE_LEN + LEN + MEMORY_HEAD} fps={30} width={1920} height={1080} />
  </>
));
