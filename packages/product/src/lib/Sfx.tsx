import React, { useContext } from 'react';
import { Sequence, useCurrentFrame } from 'remotion';
import { Audio } from '@remotion/media';
import { WarpContext } from './Warp';

/**
 * A sound effect at a frame, relative to its scene.
 *
 * Sources are the film's own ASMR kit (lib/asmr.ts → public/sfx, synthesized
 * by `npm run make-sfx`): close, quiet, tactile. Set SFX_ON to false to
 * render silent.
 *
 * `peak` (frames from the file's start to its peak, for a whoosh or a riser placed so its peak
 * lands on a moment) only matters inside a Warp: the peak, not the start, is what moves with the
 * scene's time.
 */
export const SFX_ON = true;

export const Sfx: React.FC<{ src: string; at: number; volume?: number; peak?: number }> = ({
  src,
  at,
  volume = 0.3,
  peak = 0,
}) => {
  const warp = useContext(WarpContext);
  const frame = useCurrentFrame();
  if (!SFX_ON) return null;
  let from = at;
  if (warp) {
    // The warp's clock minus this cue's: a Sequence between them (the DM's trimmed start) shifts it.
    const shift = warp.frame - frame;
    const anchor = at + peak + shift;
    const beat = warp.toBeat(anchor);
    if (beat < 0 || anchor > warp.last + 1) return null;
    from = Math.round(beat - peak) - shift;
  }
  return (
    <Sequence from={from} layout="none" name="sfx">
      <Audio src={src} volume={volume} />
    </Sequence>
  );
};
