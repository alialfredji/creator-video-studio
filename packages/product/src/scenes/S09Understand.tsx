import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { WordCard } from './WordCard';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { BRAND_BLUE, BRAND_CYAN } from '../lib/Scan';
import { ms } from '../theme';

const WORD = 'Understand';

/**
 * SCENE 9 — "Understand." is read into focus: the scan beam from the wall
 * scene sweeps left to right, and the word goes from a grey blur to sharp ink
 * behind it.
 */
export const S09Understand: React.FC = () => {
  const frame = useCurrentFrame();
  const read = interpolate(frame, [1, 13], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.65, 0, 0.35, 1),
  });
  const beam = interpolate(read, [0, 0.08, 0.9, 1], [0, 1, 1, 0]);

  return (
    <WordCard stopAt={14} sfx={<Sfx src={asmr.beam} at={0} volume={0.9} />}>
      <span style={{ position: 'relative', display: 'inline-block' }}>
        <span style={{ color: '#c7c7cc', filter: `blur(${(1 - read) * 12}px)` }}>{WORD}</span>
        <span style={{ position: 'absolute', left: 0, top: 0, color: ms.ink, clipPath: `inset(-20% ${(1 - read) * 100}% -20% 0)` }}>{WORD}</span>
        <span
          style={{
            position: 'absolute',
            top: '-6%',
            height: '112%',
            left: `${read * 100}%`,
            width: 8,
            marginLeft: -4,
            borderRadius: 4,
            opacity: beam,
            background: `linear-gradient(180deg, ${BRAND_CYAN}, ${BRAND_BLUE})`,
            boxShadow: `0 0 28px 6px ${BRAND_CYAN}99`,
          }}
        />
      </span>
    </WordCard>
  );
};
