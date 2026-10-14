import React, { createContext, useContext } from 'react';
import { AbsoluteFill } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { Backdrop } from '../Backdrop';
import { loadMySocialFonts } from '../fonts';

loadMySocialFonts();

/**
 * Which half of a scene to render. A film renders every scene twice:
 * - 'visual' inside the cut-to-cut TransitionSeries
 * - 'audio' in its own Sequence that runs past the cut
 * That way a chime or a swell rings out across a hard cut instead of being
 * chopped off when its scene ends (lib/SceneTrack.tsx). A scene opened on its
 * own in Studio renders 'both'.
 */
export type SceneLayer = 'both' | 'visual' | 'audio';
export const SceneLayerContext = createContext<SceneLayer>('both');

/**
 * Every scene sits in this.
 *
 * Visuals go inside the motion blur; `sfx` goes OUTSIDE it. CameraMotionBlur
 * renders its children once per sample (8×), so any <Audio> inside it would
 * play eight times on top of itself.
 *
 * The backdrop is inside the blur on purpose: each sample is then opaque, and
 * the additive average of stationary pixels comes back exact.
 */
export const Scene: React.FC<{
  children: React.ReactNode;
  tone?: string;
  /** Edge falloff. Off for pure-white cards, where it reads as a grey arc. */
  vignette?: boolean;
  /** Motion-blur samples. 0 turns blur off (UI scenes with slow drift). */
  blur?: number;
  sfx?: React.ReactNode;
}> = ({ children, tone, vignette, blur = 8, sfx }) => {
  const layer = useContext(SceneLayerContext);
  if (layer === 'audio') return <>{sfx}</>;
  const visuals = (
    <>
      <Backdrop tone={tone} vignette={vignette} />
      {children}
    </>
  );

  return (
    <AbsoluteFill>
      {blur > 0 ? (
        <CameraMotionBlur shutterAngle={200} samples={blur}>
          {visuals}
        </CameraMotionBlur>
      ) : (
        visuals
      )}
      {layer === 'both' ? sfx : null}
    </AbsoluteFill>
  );
};
