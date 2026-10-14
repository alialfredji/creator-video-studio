import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr, typingFrames } from '../lib/asmr';
import { revealFrames } from '../lib/read';
import { ms } from '../theme';
import { SAFE_CY, useTall } from '../lib/canvas';
import { Composer } from './ChatThread';

/*
 * SCENE 7b — One question for the world, as its own frame: the approved
 * composer, big, with Mysocial mentioned. It types and sends; the answer
 * (S07c) is the next frame.
 */

export const GAP_QUESTION = 'What’s on my Instagram but never on TikTok?';

/** Typed at reading speed (lib/read.ts), so the viewer reads along; a beat, then it sends. */
const TYPE_FROM = 4;
const TYPED_AT = TYPE_FROM + Math.round(revealFrames(GAP_QUESTION) / 1.6);
const SEND_AT = TYPED_AT + 8;
export const ASK_LEN = SEND_AT + 8;

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const S07bAsk: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tall = useTall();
  const inP = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const typed = interpolate(frame, [TYPE_FROM, TYPED_AT], [0, 1], clamp);
  const sending = interpolate(frame, [SEND_AT, SEND_AT + 6], [0, 1], clamp);
  const press = frame >= SEND_AT && frame < SEND_AT + 3 ? 0.9 : 1;

  return (
    <Scene
      blur={0}
      tone={ms.ice}
      vignette={false}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.35} />
          {typingFrames(TYPE_FROM, TYPED_AT, 2, 'ask').map((at, k) => (
            <Sfx key={k} src={asmr.key(k)} at={at} volume={0.5} />
          ))}
          <Sfx src={asmr.tap(2)} at={SEND_AT} volume={0.6} />
          <Sfx src={asmr.swishSoft} at={SEND_AT + 1} volume={0.35} />
        </>
      }
    >
      <AbsoluteFill style={{ background: `radial-gradient(ellipse ${tall ? '70% 14%' : '45% 22%'} at 50% ${tall ? ((SAFE_CY + 90) / 1920) * 100 : 62}%, ${ms.logo.c}22 0%, ${ms.logo.c}00 70%)` }} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', translate: tall ? `0px ${SAFE_CY - 960}px` : undefined }}>
        <Composer
          text={GAP_QUESTION}
          typed={typed}
          ready={typed >= 1}
          textStyle={{ opacity: 1 - sending, translate: `0px ${-sending * 36}px` }}
          sendStyle={{ scale: String(press) }}
          style={{ scale: String((tall ? 1 : 1.24) * (0.96 + inP * 0.04)), opacity: inP }}
          {...(tall ? { width: 940, rows: 3, fontSize: 56 } : {})}
        />
      </AbsoluteFill>
    </Scene>
  );
};
