import React from 'react';
import { AbsoluteFill, interpolate, staticFile, useVideoConfig } from 'remotion';
import { Audio } from '@remotion/media';
import { SceneTrack, type TrackScene } from '../../lib/SceneTrack';
import { FPS, FILM_FRAMES, MUSIC, SCENE_ORDER, sceneLen, type SceneKey } from './grid';
import { Creators } from './scenes/Creators';
import { Machines } from './scenes/Machines';
import { Memory } from './scenes/Memory';
import { Understood } from './scenes/Understood';
import { ForYou } from './scenes/ForYou';
import { Next } from './scenes/Next';
import { End } from './scenes/End';

export const TRIBUTE_FRAMES = FILM_FRAMES;

const COMPONENTS: Record<SceneKey, { name: string; component: React.FC }> = {
  creators: { name: '1 Here’s to the creators', component: Creators },
  machines: { name: '2 Machines / the idea', component: Machines },
  memory: { name: '3 Every idea, remembered', component: Memory },
  understood: { name: '4 Understood, what moved people', component: Understood },
  foryou: { name: '5 Your AI, for you', component: ForYou },
  next: { name: '6 What you make next', component: Next },
  end: { name: '7 The mark', component: End },
};

export const TRIBUTE_SCENES: TrackScene[] = SCENE_ORDER.map((k, i) => ({
  id: `Tribute-${String(i + 1).padStart(2, '0')}-${k}`,
  name: COMPONENTS[k].name,
  component: COMPONENTS[k].component,
  frames: sceneLen(k),
}));

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/**
 * The song, straight through from its 88.35 s downbeat (grid.ts) to its own ending; a 6-frame safety fade at
 * the very end. At 0.7 (-3 dB) so the mix keeps headroom for the accents: the song alone is mastered hot
 * (-13.3 LUFS, peaks at 0 dBFS); scripts/master-audio.mjs brings the whole mix to -14 LUFS.
 */
const Score: React.FC = () => {
  const { durationInFrames } = useVideoConfig();
  return (
    <Audio
      src={staticFile(MUSIC.src)}
      trimBefore={Math.round(MUSIC.from * FPS)}
      volume={(f) => 0.7 * interpolate(f, [durationInFrames - 6, durationInFrames - 1], [1, 0], clamp)}
    />
  );
};

/** "Here's to the creators.": the 40 s YouTube tribute ad (16:9). HANDOFF.md has the story and the decisions. */
export const Tribute: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: '#000' }}>
    <SceneTrack scenes={TRIBUTE_SCENES} />
    <Score />
  </AbsoluteFill>
);
