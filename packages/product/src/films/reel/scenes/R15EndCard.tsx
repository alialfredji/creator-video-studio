import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../../../lib/Scene';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { LogoMark } from '../../../lib/Logo';
import { RiseText, WordsIn } from '../../../lib/RiseText';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { font, ms } from '../../../theme';
import { REEL_HANDOFF, SAFE } from '../layout';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/**
 * REEL 15 — End card, vertically: the mark where the recap left it, rising to
 * the top of the safe area; the name, the line on two lines, then "Works with
 * ChatGPT · Claude". The way in (mysocial.io) is the last beat, S17Available:
 * with it here the card was "too crowded" (Mustafa, 2026-09-25).
 */
const MARK_Y = SAFE.top + 170;

export const R15EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const settle = spring({ frame: frame - 3, fps, config: { damping: 200, mass: 0.8 }, durationInFrames: 22 });
  const size = interpolate(settle, [0, 1], [REEL_HANDOFF.size, 190]);
  const cy = interpolate(settle, [0, 1], [REEL_HANDOFF.cy, MARK_Y]);
  const pills = spring({ frame: frame - 28, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 12 });

  return (
    <Scene
      sfx={
        <>
          {Array.from({ length: 7 }, (_, k) => (
            <Sfx key={k} src={asmr.tick(k)} at={Math.round(14 + k * 1.5)} volume={0.25} />
          ))}
          <Sfx src={asmr.pop(2)} at={28} volume={0.5} />
        </>
      }
    >
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 80% 40% at 50% ${(cy / 1920) * 100}%, ${ms.logo.a}24 0%, ${ms.logo.c}0d 38%, transparent 72%)`,
          opacity: interpolate(frame, [6, 30], [0, 1], clamp),
        }}
      />

      <LogoMark size={size} style={{ position: 'absolute', left: REEL_HANDOFF.cx - size / 2, top: cy - size / 2 }} />

      <AbsoluteFill style={{ alignItems: 'center', fontFamily: font.sans }}>
        <div style={{ position: 'absolute', top: MARK_Y + 130 }}>
          <RiseText text="Mysocial" start={9} style={{ fontSize: 176, fontWeight: 700, letterSpacing: '-0.045em', color: ms.ink }} />
        </div>
        <div style={{ position: 'absolute', top: MARK_Y + 350, width: 940, textAlign: 'center' }}>
          <WordsIn text="Bring your AI." start={14} every={1.5} style={{ display: 'block', fontSize: 76, fontWeight: 600, letterSpacing: '-0.03em', color: ms.ink2 }} />
          <WordsIn text="We bring the memory." start={18} every={1.5} style={{ display: 'block', fontSize: 76, fontWeight: 600, letterSpacing: '-0.03em', color: ms.ink2, marginTop: 6 }} />
        </div>
        <div
          style={{
            position: 'absolute',
            top: MARK_Y + 600,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 22,
            opacity: pills,
            translate: `0px ${(1 - pills) * 20}px`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '20px 40px 20px 26px', borderRadius: 999, border: `2px solid ${ms.line}`, background: ms.white, fontSize: 44, fontWeight: 600, color: ms.ink }}>
            <span style={{ color: ms.grey, fontWeight: 500, marginLeft: 10 }}>Works with</span>
            <BrandGlyph name="openai" size={58} uid="rend-openai" />
            ChatGPT
            <BrandGlyph name="claude" size={58} uid="rend-claude" style={{ marginLeft: 8 }} />
            Claude
          </div>
        </div>
      </AbsoluteFill>
    </Scene>
  );
};
