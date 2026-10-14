import React from 'react';
import { AbsoluteFill, Composition, registerRoot } from 'remotion';
import { TalkFilm, takeFrames } from '../../TalkFilm';
import { PhraseCaptions } from '../Captions';
import { CAPTION_LINES } from '../lines';
import { TIMELINE } from '../timeline';
import { take } from '../take';

/**
 * The whole film without its scenes, to judge the phrase captions alone (bundles none of the scene files):
 *   node scripts/stills.mjs ZM-captions 20 60 300 560 600 700 --entry src/films/talk/claude-machine/preview/CaptionsPreview.tsx
 */
const Film: React.FC = () => (
  <AbsoluteFill>
    <TalkFilm take={take} beats={TIMELINE} captions={false} />
    <PhraseCaptions take={take} beats={TIMELINE} lines={CAPTION_LINES} />
  </AbsoluteFill>
);

registerRoot(() => <Composition id="ZM-captions" component={Film} durationInFrames={takeFrames(take)} fps={take.fps} width={1080} height={1920} />);
