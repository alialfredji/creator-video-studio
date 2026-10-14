import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr, typingFrames } from '../lib/asmr';
import { readFrames, revealFrames } from '../lib/read';
import { LogoMark } from '../lib/Logo';
import { Check } from '../lib/icons';
import { font, ms } from '../theme';
import { Composer, Mention, QUESTION } from './ChatThread';

/**
 * SCENE 12 — Create. A new chat with Mysocial mentioned in the composer; five
 * words go in and send. Then, in the same frame, the question sits at the top
 * and Mysocial's two steps run below it, big: it analyzes his Hit DNA and
 * checks the idea is new. The answer is the next frame (S12b).
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
/** Typed at reading speed, a beat, sent. */
export const TYPED_AT = 3 + Math.round(revealFrames(QUESTION) / 1.6);
export const SEND = TYPED_AT + 5;
export const STEPS: Array<{ label: string; from: number; to: number }> = [
  { label: 'Analyzed your Hit DNA', from: SEND + 8, to: SEND + 18 },
  { label: 'Checked it’s new', from: SEND + 18, to: SEND + 28 },
];
export const CHAT_LEN = STEPS[1].to + readFrames(`Mysocial · ${STEPS[1].label}`);

/** One Mysocial step, as the assistant shows its tool use: working dots, then a check. */
export const Step: React.FC<{ label: string; from: number; to: number }> = ({ label, from, to }) => {
  const frame = useCurrentFrame();
  if (frame < from) return null;
  const p = interpolate(frame, [from, to], [0, 1], clamp);
  const done = p >= 1;
  const pop = [0, 1, 2].map((i) => (done ? 1 : 0.6 + 0.4 * Math.abs(Math.sin(p * 9 - i)))) as [number, number, number];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 26, height: 96, fontSize: 56, fontWeight: 600, letterSpacing: '-0.025em', color: done ? ms.ink : ms.grey, opacity: Math.min(1, p * 5) }}>
      <LogoMark size={56} pop={pop} />
      <span>
        <span style={{ color: ms.logo.c }}>Mysocial</span> · {label}
      </span>
      {done && <Check size={52} />}
    </div>
  );
};

export const S12Chat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const typed = interpolate(frame, [3, TYPED_AT], [0, 1], clamp);
  const sent = spring({ frame: frame - SEND, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });
  const press = frame >= SEND && frame < SEND + 3 ? 0.9 : 1;
  const boxOut = interpolate(frame, [SEND + 2, SEND + 10], [1, 0], clamp);

  return (
    <Scene
      blur={0}
      tone={ms.ice}
      vignette={false}
      sfx={
        <>
          {typingFrames(3, TYPED_AT, 2, 'chat').map((at, k) => (
            <Sfx key={`k${k}`} src={asmr.key(k)} at={at} volume={0.55} />
          ))}
          <Sfx src={asmr.tap(2)} at={SEND} volume={0.6} />
          <Sfx src={asmr.swishSoft} at={SEND + 2} volume={0.35} />
          {STEPS.map((s, i) => (
            <Sfx key={s.label} src={asmr.tick(i)} at={s.to} volume={0.5} />
          ))}
        </>
      }
    >
      {/* The composer, centred like a new chat, until it sends */}
      {boxOut > 0 && (
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: boxOut }}>
          <AbsoluteFill style={{ background: `radial-gradient(ellipse 45% 22% at 50% 62%, ${ms.logo.c}22 0%, ${ms.logo.c}00 70%)` }} />
          <Composer
            text={QUESTION}
            typed={typed}
            ready={typed >= 1}
            textStyle={{ opacity: 1 - sent, translate: `0px ${-sent * 36}px` }}
            sendStyle={{ scale: String(press) }}
            style={{ scale: '1.24' }}
          />
        </AbsoluteFill>
      )}

      {/* Sent: the question at the top, Mysocial working below it */}
      {frame >= SEND && (
        <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink }}>
          <div
            style={{
              position: 'absolute',
              right: 200,
              top: 150,
              opacity: sent,
              translate: `0px ${(1 - sent) * 80}px`,
              background: ms.fill,
              borderRadius: 48,
              padding: '28px 44px',
              fontSize: 58,
              fontWeight: 500,
              letterSpacing: '-0.02em',
              whiteSpace: 'nowrap',
            }}
          >
            <Mention size={54} />
            {QUESTION}
          </div>
          <div style={{ position: 'absolute', left: 200, top: 440 }}>
            {STEPS.map((s) => (
              <Step key={s.label} {...s} />
            ))}
          </div>
        </AbsoluteFill>
      )}
    </Scene>
  );
};
