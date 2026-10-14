import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr, typingFrames } from '../lib/asmr';
import { readFrames } from '../lib/read';
import { Composer } from './ChatThread';
import { ms } from '../theme';
import { SAFE_CY, useTall } from '../lib/canvas';

/**
 * SCENE 13 — What else you can ask. Just the chat box, zoomed in, with
 * Mysocial mentioned, and prompt after prompt typing in and sending. No
 * answers: the questions alone show what's possible once the AI has his
 * memory. The first prompt types at reading speed and holds, so the idea
 * lands; the middle one flies by; the last slows back down and holds for its
 * reading time.
 */
const PROMPTS = [
  'What do my followers want to see next?',
  'Write my next TikTok script in my voice.',
  'What should I stop posting?',
];
/** Characters typed per frame, per prompt: near reading speed (0.67) first and last, a quick one between. */
const SPEED = [1.6, 3.2, 1.6];
/** Frames each finished prompt sits before it sends. The last one holds for its reading time. */
const HOLD = [10, 4, readFrames(PROMPTS[PROMPTS.length - 1])];
const SEND = 6;
const START = 4;

type Slot = { text: string; start: number; typedAt: number; sendAt: number; end: number };
const SLOTS: Slot[] = [];
{
  let t = START;
  PROMPTS.forEach((text, i) => {
    const typedAt = t + Math.ceil(text.length / SPEED[i]);
    const sendAt = typedAt + HOLD[i];
    const end = i === PROMPTS.length - 1 ? Infinity : sendAt + SEND;
    SLOTS.push({ text, start: t, typedAt, sendAt, end });
    t = sendAt + SEND;
  });
}
export const PROMPTS_DURATION = Math.ceil(SLOTS[SLOTS.length - 1].sendAt) + 4;

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const S13Prompts: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const tall = useTall();
  const slot = SLOTS.find((s) => frame < s.end) ?? SLOTS[SLOTS.length - 1];
  const typed = interpolate(frame, [slot.start, slot.typedAt], [0, 1], clamp);
  const last = slot === SLOTS[SLOTS.length - 1];
  const sending = last ? 0 : interpolate(frame, [slot.sendAt, slot.sendAt + SEND], [0, 1], clamp);
  const press = frame >= slot.sendAt && frame < slot.sendAt + 3 && !last ? 0.9 : 1;
  const zoom = interpolate(frame, [0, durationInFrames], [1.18, 1.3]);

  return (
    <Scene
      blur={0}
      tone={ms.ice}
      vignette={false}
      sfx={
        <>
          {SLOTS.map((s, i) => (
            <React.Fragment key={s.text}>
              {typingFrames(s.start, s.typedAt, 2, `p${i}`).map((at, k) => (
                <Sfx key={k} src={asmr.key(k + i)} at={at} volume={0.5} />
              ))}
              {s !== SLOTS[SLOTS.length - 1] && (
                <>
                  <Sfx src={asmr.tap(i)} at={s.sendAt} volume={0.55} />
                  <Sfx src={asmr.swishSoft} at={s.sendAt + 1} volume={0.3} />
                </>
              )}
            </React.Fragment>
          ))}
        </>
      }
    >
      {/* The reference's restrained cobalt glow under the box */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse ${tall ? '70% 14%' : '45% 22%'} at 50% ${tall ? ((SAFE_CY + 90) / 1920) * 100 : 62}%, ${ms.logo.c}22 0%, ${ms.logo.c}00 70%)` }} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', translate: tall ? `0px ${SAFE_CY - 960}px` : undefined }}>
        <Composer
          text={slot.text}
          typed={typed}
          ready={typed >= 1}
          textStyle={{ opacity: 1 - sending, translate: `0px ${-sending * 36}px` }}
          sendStyle={{ scale: String(press) }}
          style={{ scale: String(tall ? zoom / 1.3 : zoom) }}
          {...(tall ? { width: 940, rows: 3, fontSize: 56 } : {})}
        />
      </AbsoluteFill>
    </Scene>
  );
};
