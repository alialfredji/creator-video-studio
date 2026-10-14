import React from 'react';
import { Easing, interpolate } from 'remotion';

/**
 * The scanning beam from the mobile app's share-sheet import
 * (connect-mobile src/screens/ImportFocusScreen/MediaScanCard.tsx): the same
 * brand gradient, the same bright core line with its cyan glow, the same
 * dark scrim under it and the same fade at both ends of a pass. Only the
 * timing is film-paced — the app loops a 2.4s pass for as long as a
 * transcription takes; here each post gets one pass.
 */
export const BRAND_CYAN = '#08C0E6';
export const BRAND_BLUE = '#2968FF';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const easeInOutCubic = Easing.bezier(0.65, 0, 0.35, 1);

/** 0→1 progress of a pass that starts at `start` and lasts `duration` frames. */
export const passProgress = (frame: number, start: number, duration: number) =>
  interpolate(frame, [start, start + duration], [0, 1], { ...clamp, easing: easeInOutCubic });

/** Scrim + beam over a card of the given height. Render inside the card, after its media. */
export const ScanBeam: React.FC<{ progress: number; height: number; beamHeight: number }> = ({
  progress,
  height,
  beamHeight,
}) => {
  if (progress <= 0 || progress >= 1) return null;
  const core = Math.max(2, beamHeight * 0.022);
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(2, 4, 10, 0.24)' }} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: beamHeight,
          translate: `0px ${-beamHeight + progress * (height + beamHeight)}px`,
          opacity: interpolate(progress, [0, 0.06, 0.9, 1], [0, 1, 1, 0]),
          background: `linear-gradient(180deg, rgba(8,192,230,0) 0%, ${BRAND_CYAN}2E 55%, ${BRAND_BLUE}52 90%, rgba(41,104,255,0) 100%)`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: beamHeight * 0.09,
            height: core,
            background: '#7FE7FF',
            boxShadow: `0 0 ${core * 6}px ${core}px ${BRAND_CYAN}E6`,
          }}
        />
      </div>
    </>
  );
};
