import React from 'react';
import { useCurrentFrame } from 'remotion';
import { useWordSize, WordCard } from './WordCard';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { logoGradient } from '../theme';

const WORD = 'Create';
/** Frames per letter — the cadence of an AI streaming its answer. */
const RATE = 1.2;

/** SCENE 11 — "Create." streams in behind a caret, like an AI writing it. */
export const S11Create: React.FC = () => {
  const frame = useCurrentFrame();
  const WORD_SIZE = useWordSize();
  const shown = Math.min(WORD.length, Math.floor(frame / RATE) + 1);
  const done = shown >= WORD.length;

  return (
    <WordCard
      stopAt={Math.ceil(WORD.length * RATE) + 1}
      // a soft key for every other letter as it streams in
      sfx={[0, 2, 4].map((k) => <Sfx key={k} src={asmr.key(k)} at={Math.round(k * RATE)} volume={0.6} />)}
    >
      <span style={{ display: 'inline-block' }}>{WORD.slice(0, shown)}</span>
      {!done && (
        <span
          style={{
            display: 'inline-block',
            width: WORD_SIZE * 0.07,
            height: WORD_SIZE * 0.78,
            marginLeft: WORD_SIZE * 0.04,
            borderRadius: WORD_SIZE * 0.02,
            background: logoGradient,
            alignSelf: 'center',
          }}
        />
      )}
    </WordCard>
  );
};
