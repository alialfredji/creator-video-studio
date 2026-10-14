import React from 'react';
import { AbsoluteFill, Composition } from 'remotion';
import { loadMySocialFonts } from '../../../fonts';

loadMySocialFonts();

/**
 * One scene of "The Idea" on its own (1920×1080, 30 fps, silent until the music is chosen), so a scene
 * can be stilled or clipped without bundling the others:
 *
 *   node scripts/stills.mjs Idea-Brainstorm 0 40 120 --entry src/films/idea/preview/Brainstorm.tsx
 */
export const sceneRoot = (id: string, Scene: React.FC, len: number): React.FC => {
  const Framed: React.FC = () => (
    <AbsoluteFill style={{ backgroundColor: '#f7f4ee' }}>
      <Scene />
    </AbsoluteFill>
  );
  return () => <Composition id={id} component={Framed} durationInFrames={len} fps={30} width={1920} height={1080} />;
};
