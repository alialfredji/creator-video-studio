import React from 'react';
import { Easing, interpolate, interpolateColors, useCurrentFrame } from 'remotion';
import { WordCard } from './WordCard';
import { ms } from '../theme';

/** SCENE 3 — "Remember." arrives as a faded memory and snaps into focus. */
export const S03Remember: React.FC = () => {
  const frame = useCurrentFrame();
  const focus = interpolate(frame, [0, 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.2, 0, 0, 1),
  });

  return (
    <WordCard stopAt={6}>
      <span
        style={{
          filter: `blur(${(1 - focus) * 26}px)`,
          color: interpolateColors(focus, [0, 1], ['#c7c7cc', ms.ink]),
          scale: String(1.08 - focus * 0.08),
          display: 'inline-block',
        }}
      >
        Remember
      </span>
    </WordCard>
  );
};
