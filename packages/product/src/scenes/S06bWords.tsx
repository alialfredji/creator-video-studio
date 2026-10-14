import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { readFrames } from '../lib/read';
import { topicMap } from '../data/memory';
import { font, logoGradient, ms } from '../theme';
import { SAFE_CY, useTall } from '../lib/canvas';

/*
 * SCENE 6b — The point of the topic map, as its own frame: two near-synonyms,
 * one moves people 17× more. Computed from the two weights (21.48 / 1.25),
 * truncated like every figure in the film.
 */

const APART = Math.floor(
  topicMap.words.find((w) => w.label === topicMap.pair.moves)!.weight / topicMap.words.find((w) => w.label === topicMap.pair.flat)!.weight,
);
const LINE = `“${topicMap.pair.moves}” moves people ${APART}× more than “${topicMap.pair.flat}.”`;
/** The line has landed by about frame 20; then its full reading time. */
export const WORDS_LEN = 10 + readFrames(LINE);

export const S06bWords: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tall = useTall();
  const at = (f: number) => spring({ frame: frame - f, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const kicker = at(0);
  const line = at(2);
  const big = spring({ frame: frame - 7, fps, config: { damping: 12, mass: 0.5, stiffness: 180 }, durationInFrames: 12 });

  return (
    <Scene
      blur={0}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.4} />
          <Sfx src={asmr.pop(4)} at={8} volume={0.55} />
          <Sfx src={asmr.chimeLow} at={10} volume={0.4} />
        </>
      }
    >
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', fontFamily: font.sans, color: ms.ink }}>
        <div style={{ width: tall ? 940 : 1500, textAlign: 'center', translate: tall ? `0px ${SAFE_CY - 960}px` : undefined }}>
          <div style={{ fontSize: tall ? 40 : 40, fontWeight: 700, letterSpacing: '0.12em', color: ms.logo.c, opacity: kicker, translate: `0px ${(1 - kicker) * 16}px` }}>
            SAME FEELING. DIFFERENT WORD.
          </div>
          <div style={{ fontSize: tall ? 100 : 108, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.06, marginTop: 34, opacity: line, translate: `0px ${(1 - line) * 24}px` }}>
            “{topicMap.pair.moves}” moves people{' '}
            <span
              style={{
                display: 'inline-block',
                scale: String(0.6 + big * 0.4),
                opacity: Math.min(1, big * 1.5),
                backgroundImage: logoGradient,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
              }}
            >
              {APART}×
            </span>{' '}
            more than “{topicMap.pair.flat}.”
          </div>
        </div>
      </AbsoluteFill>
    </Scene>
  );
};
