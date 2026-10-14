import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr, typingFrames } from '../lib/asmr';
import { readFrames, revealFrames } from '../lib/read';
import { font, ms } from '../theme';
import { SAFE, SAFE_CY, useTall } from '../lib/canvas';

/**
 * SCENE 12b — The answer, the way Claude or ChatGPT actually writes one with
 * Mysocial connected: plain words, straight to the point. Phone-first, just
 * this line, big, streaming in and then holding for its reading time. (Its
 * evidence, "3 of your hits, one at 52.7×", was cut here: the Hit DNA frame
 * just showed it, and the next frame's source pill carries it.)
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

type Word = { w: string; bold?: boolean };
const WORDS: Word[] = [
  ...'Your strongest pattern right now is'.split(' ').map((w) => ({ w })),
  ...'calm love over chaotic romance.'.split(' ').map((w) => ({ w, bold: true })),
];
const TEXT = WORDS.map((w) => w.w).join(' ');
/** Streams at twice reading speed (it feels live), then holds: the answer is on screen for its full reading time. */
const STREAM: [number, number] = [2, 2 + Math.round(revealFrames(TEXT) / 2.5)];
export const ANSWER_LEN = 2 + readFrames(TEXT);

export const S12bAnswer: React.FC = () => {
  const frame = useCurrentFrame();
  const tall = useTall();
  const shown = Math.floor(interpolate(frame, STREAM, [0, WORDS.length], clamp));
  const streaming = shown > 0 && shown < WORDS.length;

  return (
    <Scene
      blur={0}
      tone={ms.ice}
      vignette={false}
      sfx={
        <>
          {/* the answer arriving: the faintest keys */}
          {typingFrames(STREAM[0], STREAM[1], 3, 'stream').map((at, k) => (
            <Sfx key={`s${k}`} src={asmr.key(k + 3)} at={at} volume={0.16} />
          ))}
        </>
      }
    >
      <AbsoluteFill style={{ justifyContent: 'center', padding: tall ? `0 ${1080 - SAFE.right + 40}px 0 ${SAFE.left + 40}px` : '0 200px', translate: tall ? `0px ${SAFE_CY - 960}px` : undefined, fontFamily: font.sans, color: ms.ink }}>
        <div style={{ fontSize: tall ? 90 : 104, fontWeight: 500, letterSpacing: '-0.04em', lineHeight: 1.12 }}>
          {WORDS.slice(0, shown).map((w, k) => (
            <span key={k} style={{ fontWeight: w.bold ? 700 : undefined, color: w.bold ? ms.ink : undefined }}>
              {k > 0 ? ' ' : ''}
              {w.w}
            </span>
          ))}
          {streaming && (
            <span style={{ display: 'inline-block', width: '0.42em', height: '0.42em', marginLeft: '0.25em', borderRadius: '50%', background: ms.ink, verticalAlign: 'middle' }} />
          )}
        </div>
      </AbsoluteFill>
    </Scene>
  );
};
