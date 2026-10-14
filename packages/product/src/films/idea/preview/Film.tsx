import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { loadMySocialFonts } from '../../../fonts';
import { TheIdea, IDEA_FRAMES } from '../Film';

loadMySocialFonts();

/**
 * The whole of "The Idea" on its own entry point, so it renders even when another film in src/Root.tsx is
 * mid-edit (the main entry bundles every film):
 *
 *   npx remotion render src/films/idea/preview/Film.tsx TheIdea out/idea/the-idea.raw.mp4 --crf=16
 *   node scripts/stills.mjs TheIdea 0 75 270 450 645 735 990 1110 1199 --entry src/films/idea/preview/Film.tsx
 */
registerRoot(() => <Composition id="TheIdea" component={TheIdea} durationInFrames={IDEA_FRAMES} fps={30} width={1920} height={1080} />);
