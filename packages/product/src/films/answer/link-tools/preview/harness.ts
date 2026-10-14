import React from 'react';
import { AbsoluteFill, Composition } from 'remotion';
import { Backdrop } from '../../../../Backdrop';
import { loadMySocialFonts } from '../../../../fonts';

loadMySocialFonts();

/**
 * One scene of Answer-LinkTools cut 2 on its own, on the film's ground, so a scene can be
 * stilled without bundling the other scenes:
 *
 *   node scripts/stills.mjs AL-Hook 0 30 60 --entry src/films/answer/link-tools/preview/Hook.tsx
 */
export const sceneRoot = (id: string, Scene: React.FC, len: number): React.FC => {
  const Framed: React.FC = () => React.createElement(AbsoluteFill, null, React.createElement(Backdrop), React.createElement(Scene));
  return () => React.createElement(Composition, { id, component: Framed, durationInFrames: len, fps: 30, width: 1080, height: 1920 });
};
