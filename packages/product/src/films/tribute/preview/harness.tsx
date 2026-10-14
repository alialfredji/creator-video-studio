import React from 'react';
import { AbsoluteFill, Composition, staticFile } from 'remotion';
import { Audio } from '@remotion/media';
import { loadMySocialFonts } from '../../../fonts';
import { FPS, MUSIC, SCENE_BEATS, beat, type SceneKey } from '../grid';

loadMySocialFonts();

/**
 * One tribute scene on its own, 1920×1080, with the stretch of the song it plays over, so a scene can be
 * stilled (or clipped) without bundling the others:
 *
 *   node scripts/stills.mjs Tribute-Makers 0 40 120 --entry src/films/tribute/preview/Makers.tsx
 *   node scripts/stills.mjs Tribute-Makers --clip out/tribute/makers.mp4 --entry src/films/tribute/preview/Makers.tsx
 */
export const sceneRoot = (id: string, key: SceneKey, Scene: React.FC, len: number): React.FC => {
  const from = Math.round(MUSIC.from * FPS) + beat(SCENE_BEATS[key][0]);
  const Framed: React.FC = () => (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <Scene />
      <Audio src={staticFile(MUSIC.src)} trimBefore={from} volume={0.8} />
    </AbsoluteFill>
  );
  return () => <Composition id={id} component={Framed} durationInFrames={len} fps={FPS} width={1920} height={1080} />;
};
