import React from 'react';
import { AbsoluteFill, Composition, Sequence } from 'remotion';
import { Beat, GraphicProps, resolveBeats } from '../../lib';
import { TalkFilm } from '../../TalkFilm';
import { TIMELINE } from '../timeline';
import { take } from '../take';

/**
 * One beat of "Claude social media machine" in context, bundling only its own scene: the film's ground,
 * the presenter in that beat's framing (the camera move in from the previous layout included), the word
 * captions, and the scene in its panel, plus AFTER frames of the next beat so the cut can be judged.
 * Frame 0 is the beat's first frame.
 *
 *   node scripts/stills.mjs ZM-performance 0 30 60 --entry src/films/talk/claude-machine/preview/Performance.tsx
 *   node scripts/stills.mjs ZM-performance --clip out/machine/performance.mp4 --entry src/films/talk/claude-machine/preview/Performance.tsx
 */
const AFTER = 12;

export const scenePreview = (id: string, Scene: React.FC<GraphicProps>): React.FC => {
  const beats: Beat[] = TIMELINE.map((b) => (b.id === id ? { ...b, graphic: Scene } : b));
  const resolved = resolveBeats(take, beats);
  const i = resolved.findIndex((b) => b.id === id);
  if (i < 0) throw new Error(`No beat "${id}" in the timeline`);
  const b = resolved[i];
  const len = b.frames + (i < resolved.length - 1 ? AFTER : 0);
  const InContext: React.FC = () => (
    <AbsoluteFill>
      <Sequence from={-b.start} durationInFrames={b.start + len} layout="none">
        <TalkFilm take={take} beats={beats} />
      </Sequence>
    </AbsoluteFill>
  );
  return () => <Composition id={`ZM-${id}`} component={InContext} durationInFrames={len} fps={take.fps} width={1080} height={1920} />;
};
