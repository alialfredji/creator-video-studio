import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { TransitionSeries } from '@remotion/transitions';
import { SceneLayerContext } from './Scene';

export type TrackScene = { id: string; name: string; component: React.FC; frames: number };

/** How long a scene's sounds may ring on after its cut. */
export const SOUND_TAIL = 150;

/**
 * Plays scenes back to back with hard cuts, with their sound on a separate
 * track: pictures cut exactly on the frame, sounds keep ringing across the
 * cut for up to SOUND_TAIL frames. Without this, Remotion stops a scene's
 * audio the moment its Sequence ends, so a chime near a cut was chopped to a
 * blip.
 */
export const SceneTrack: React.FC<{ scenes: TrackScene[] }> = ({ scenes }) => {
  let at = 0;
  const starts = scenes.map((s) => {
    const start = at;
    at += s.frames;
    return start;
  });
  return (
    <AbsoluteFill>
      <SceneLayerContext.Provider value="visual">
        <TransitionSeries>
          {scenes.map(({ id, name, component: C, frames }) => (
            <TransitionSeries.Sequence key={id} durationInFrames={frames} name={name}>
              <C />
            </TransitionSeries.Sequence>
          ))}
        </TransitionSeries>
      </SceneLayerContext.Provider>
      <SceneLayerContext.Provider value="audio">
        {scenes.map(({ id, name, component: C, frames }, i) => (
          <Sequence key={`${id}-sound`} from={starts[i]} durationInFrames={frames + SOUND_TAIL} name={`${name} · sound`} layout="none">
            <C />
          </Sequence>
        ))}
      </SceneLayerContext.Provider>
    </AbsoluteFill>
  );
};
