import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { Dot } from '../lib/Logo';
import { font, ms } from '../theme';
import { SAFE_CY, useTall } from '../lib/canvas';

/**
 * Shared frame for the three feature words. Each word supplies its own
 * self-enacting animation as `children`; this places it, adds the gradient
 * full stop, a soft swish on entry and a bubble pop as the stop lands.
 */
export const WORD_SIZE = 236;
/** On a vertical reel the word is smaller ("Understand." must fit the safe width). */
export const WORD_SIZE_TALL = 150;
export const useWordSize = () => (useTall() ? WORD_SIZE_TALL : WORD_SIZE);
/** Full stop diameter, as a fraction of the word's font size. */
export const STOP_D = 0.17;

export const WordCard: React.FC<{ children: React.ReactNode; stopAt: number; sfx?: React.ReactNode }> = ({
  children,
  stopAt,
  sfx,
}) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const tall = useTall();
  const size = tall ? WORD_SIZE_TALL : WORD_SIZE;
  const stop = spring({
    frame: frame - stopAt,
    fps,
    config: { damping: 11, mass: 0.45, stiffness: 200 },
    durationInFrames: 16,
  });

  return (
    <Scene
      tone={ms.wordGround}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.7} />
          <Sfx src={asmr.pop(3)} at={stopAt} volume={0.75} />
          {sfx}
        </>
      }
    >
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', translate: tall ? `0px ${SAFE_CY - height / 2}px` : undefined }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            fontFamily: font.sans,
            fontWeight: 700,
            fontSize: size,
            letterSpacing: '-0.05em',
            color: ms.ink,
            lineHeight: 1,
          }}
        >
          {children}
          <Dot
            size={size * STOP_D}
            style={{
              marginLeft: size * 0.03,
              scale: String(stop),
              alignSelf: 'baseline',
            }}
          />
        </div>
      </AbsoluteFill>
    </Scene>
  );
};
