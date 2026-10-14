import React from 'react';
import { AbsoluteFill, Composition } from 'remotion';
import { Backdrop } from '../../../../Backdrop';
import { loadMySocialFonts } from '../../../../fonts';

loadMySocialFonts();

/**
 * One scene of the media-kit film on its own, on the film's ground, so a scene
 * can be stilled without bundling the other scenes:
 *
 *   node scripts/stills.mjs MK-Hero 0 30 60 --entry src/films/talk/media-kit/preview/Hero.tsx
 */
export const sceneRoot = (id: string, Scene: React.FC, len: number): React.FC => {
  const Framed: React.FC = () => (
    <AbsoluteFill>
      <Backdrop />
      <Scene />
    </AbsoluteFill>
  );
  return () => <Composition id={id} component={Framed} durationInFrames={len} fps={30} width={1080} height={1920} />;
};
