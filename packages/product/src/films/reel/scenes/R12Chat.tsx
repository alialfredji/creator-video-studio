import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../../../lib/Scene';
import { Sfx } from '../../../lib/Sfx';
import { asmr, typingFrames } from '../../../lib/asmr';
import { LogoMark } from '../../../lib/Logo';
import { Check } from '../../../lib/icons';
import { font, ms } from '../../../theme';
import { Composer, Mention, QUESTION } from '../../../scenes/ChatThread';
import { SEND, STEPS, TYPED_AT } from '../../../scenes/S12Chat';
import { SAFE, SAFE_CY } from '../layout';

/**
 * REEL 12 — Create, vertically: the composer (narrow, wrapping) types and
 * sends in the middle of the safe area; then the question sits at the top and
 * Mysocial's two steps check off under it. Same timing as the film (S12Chat).
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const Step: React.FC<{ label: string; from: number; to: number }> = ({ label, from, to }) => {
  const frame = useCurrentFrame();
  if (frame < from) return null;
  const p = interpolate(frame, [from, to], [0, 1], clamp);
  const done = p >= 1;
  const pop = [0, 1, 2].map((i) => (done ? 1 : 0.6 + 0.4 * Math.abs(Math.sin(p * 9 - i)))) as [number, number, number];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 22, height: 112, fontSize: 60, fontWeight: 600, letterSpacing: '-0.03em', color: done ? ms.ink : ms.grey, opacity: Math.min(1, p * 5) }}>
      {/* the mark is the "Mysocial": on a phone the step is just the mark and what it did */}
      <LogoMark size={64} pop={pop} />
      <span style={{ whiteSpace: 'nowrap' }}>{label}</span>
      {done && <Check size={58} />}
    </div>
  );
};

export const R12Chat: React.FC = () => {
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
      {boxOut > 0 && (
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: boxOut, translate: `0px ${SAFE_CY - 960}px` }}>
          <Composer
            text={QUESTION}
            typed={typed}
            ready={typed >= 1}
            textStyle={{ opacity: 1 - sent, translate: `0px ${-sent * 36}px` }}
            sendStyle={{ scale: String(press) }}
            width={940}
            rows={2}
            fontSize={56}
          />
        </AbsoluteFill>
      )}

      {frame >= SEND && (
        <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink }}>
          <div style={{ position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: SAFE.top + 20, display: 'flex', justifyContent: 'flex-end' }}>
            <div
              style={{
                opacity: sent,
                translate: `0px ${(1 - sent) * 80}px`,
                background: ms.fill,
                borderRadius: 44,
                padding: '26px 36px',
                fontSize: 48,
                whiteSpace: 'nowrap',
                fontWeight: 500,
                letterSpacing: '-0.02em',
                lineHeight: 1.25,
              }}
            >
              <Mention size={46} />
              {QUESTION}
            </div>
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: SAFE_CY - 112, display: 'flex', justifyContent: 'center' }}>
            {/* a fixed-width column, so the steps share a left edge and the block stays centred as they appear */}
            <div style={{ width: 800 }}>
              {STEPS.map((s) => (
                <Step key={s.label} {...s} />
              ))}
            </div>
          </div>
        </AbsoluteFill>
      )}
    </Scene>
  );
};
