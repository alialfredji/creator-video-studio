import React from 'react';
import { AbsoluteFill, Composition, registerRoot } from 'remotion';
import { loadMySocialFonts } from '../../../fonts';
import { SceneTrack, type TrackScene } from '../../../lib/SceneTrack';
import { Mark, LEN } from '../scenes/Mark';
import { Next, LEN as NEXT_LEN } from '../scenes/Next';

loadMySocialFonts();

/**
 * Scene 8 on its own (Idea-Mark), and the close, scenes 7–8 back to back as the film plays them
 * (Idea-Close: lib/SceneTrack, pictures cut on the frame, sounds ring across the cut), to judge the
 * handoff between Next and the end card:
 *
 *   node scripts/stills.mjs Idea-Mark 0 20 89 --entry src/films/idea/preview/Mark.tsx
 *   node scripts/stills.mjs Idea-Close --clip out/idea/close.mp4 --scale 0.5 --entry src/films/idea/preview/Mark.tsx
 */
const SCENES: TrackScene[] = [
  { id: 'Idea-07-next', name: '7 Next', component: Next, frames: NEXT_LEN },
  { id: 'Idea-08-mark', name: '8 The mark', component: Mark, frames: LEN },
];

const Framed: React.FC<{ children: React.ReactNode }> = ({ children }) => <AbsoluteFill style={{ backgroundColor: '#f7f4ee' }}>{children}</AbsoluteFill>;
const MarkAlone: React.FC = () => (
  <Framed>
    <Mark />
  </Framed>
);
const Close: React.FC = () => (
  <Framed>
    <SceneTrack scenes={SCENES} />
  </Framed>
);

registerRoot(() => (
  <>
    <Composition id="Idea-Mark" component={MarkAlone} durationInFrames={LEN} fps={30} width={1920} height={1080} />
    <Composition id="Idea-Close" component={Close} durationInFrames={NEXT_LEN + LEN} fps={30} width={1920} height={1080} />
  </>
));
