import React from 'react';
import { AbsoluteFill, Freeze, useCurrentFrame } from 'remotion';

/**
 * Motion blur for one layer: its children rendered at `samples` moments across a shutter centred on the
 * frame, added back together (plus-lighter at 1/n each). 1, 3, 5, 15 and 17 samples sum back to exactly
 * full brightness in 8 bits (look.tsx), so a layer can switch between them frame to frame without
 * pumping. Children must compute their motion from useCurrentFrame() to blur.
 *
 * Blur a layer only while it moves fast: identical samples posterise soft gradients (pipeline.md), so a
 * still that is barely moving is rendered once.
 */
export const MotionBlur: React.FC<{ samples?: 1 | 3 | 5 | 15; shutter?: number; children: React.ReactNode }> = ({ samples = 5, shutter = 180, children }) => {
  const frame = useCurrentFrame();
  if (samples <= 1) return <>{children}</>;
  const open = shutter / 360;
  return (
    <AbsoluteFill style={{ isolation: 'isolate' }}>
      {Array.from({ length: samples }, (_, i) => (
        <AbsoluteFill key={i} style={{ mixBlendMode: 'plus-lighter', filter: `opacity(${1 / samples})` }}>
          <Freeze frame={frame + open * ((i + 0.5) / samples - 0.5)}>{children}</Freeze>
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};
