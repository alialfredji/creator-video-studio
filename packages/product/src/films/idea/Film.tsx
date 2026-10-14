import React from 'react';
import { AbsoluteFill } from 'remotion';
import { SceneTrack, type TrackScene } from '../../lib/SceneTrack';
import { FILM_FRAMES, ORDER, sceneLen, type SceneKey } from './timeline';
import { Nothing } from './scenes/Nothing';
import { Brainstorm } from './scenes/Brainstorm';
import { Making } from './scenes/Making';
import { Machine } from './scenes/Machine';
import { Idea } from './scenes/Idea';
import { Memory } from './scenes/Memory';
import { Next } from './scenes/Next';
import { Mark } from './scenes/Mark';

export const IDEA_FRAMES = FILM_FRAMES;

const COMPONENTS: Record<SceneKey, { name: string; component: React.FC }> = {
  nothing: { name: '1 Nothing', component: Nothing },
  brainstorm: { name: '2 The brainstorm', component: Brainstorm },
  making: { name: '3 Making', component: Making },
  machine: { name: '4 The machine', component: Machine },
  idea: { name: '5 The idea', component: Idea },
  memory: { name: '6 The memory', component: Memory },
  next: { name: '7 Next', component: Next },
  mark: { name: '8 The mark', component: Mark },
};

export const IDEA_SCENES: TrackScene[] = ORDER.map((k, i) => ({
  id: `Idea-${String(i + 1).padStart(2, '0')}-${k}`,
  name: COMPONENTS[k].name,
  component: COMPONENTS[k].component,
  frames: sceneLen(k),
}));

/** "The Idea": the hand-drawn tribute ad (16:9). TREATMENT.md has the story; silent until the score is in. */
export const TheIdea: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: '#f7f4ee' }}>
    <SceneTrack scenes={IDEA_SCENES} />
  </AbsoluteFill>
);
