import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { readFrames } from '../lib/read';
import { LogoMark, LOGO_HANDOFF } from '../lib/Logo';
import { RiseText, WordsIn } from '../lib/RiseText';
import { BrandGlyph } from '../lib/BrandGlyph';
import { font, ms } from '../theme';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const TAGLINE = 'Bring your AI. We bring the memory.';
/** The tagline's last word lands at about frame 44; then its reading time and a beat on the pills. */
export const END_LEN = 34 + readFrames(TAGLINE) + 10;

/**
 * SCENE 15 — End card. Opens on the mark exactly where the recap assembled it,
 * then makes room for the name, the line, and "Works with ChatGPT · Claude".
 * The way in (mysocial.io) moved to the last beat, S17Available: with it here
 * the card was "too crowded" (Mustafa, 2026-09-25).
 */
export const S15EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const settle = spring({ frame: frame - 3, fps, config: { damping: 200, mass: 0.8 }, durationInFrames: 22 });
  const size = interpolate(settle, [0, 1], [LOGO_HANDOFF.size, 170]);
  const cy = interpolate(settle, [0, 1], [LOGO_HANDOFF.cy, 270]);
  const pills = spring({ frame: frame - 28, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 12 });

  return (
    <Scene
      sfx={
        <>
          {/* the tagline, word by word, as feather-light ticks */}
          {Array.from({ length: 7 }, (_, k) => (
            <Sfx key={k} src={asmr.tick(k)} at={Math.round(14 + k * 1.5)} volume={0.25} />
          ))}
          <Sfx src={asmr.pop(2)} at={28} volume={0.5} />
        </>
      }
    >
      {/* Soft glow in the mark's own colours, the end card's only decoration */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 58% 52% at 50% ${(cy / 1080) * 100}%, ${ms.logo.a}24 0%, ${ms.logo.c}0d 38%, transparent 72%)`,
          opacity: interpolate(frame, [6, 30], [0, 1], clamp),
        }}
      />

      <LogoMark
        size={size}
        style={{ position: 'absolute', left: LOGO_HANDOFF.cx - size / 2, top: cy - size / 2 }}
      />

      <AbsoluteFill style={{ alignItems: 'center', fontFamily: font.sans }}>
        <div style={{ position: 'absolute', top: 400 }}>
          <RiseText
            text="Mysocial"
            start={9}
            style={{ fontSize: 156, fontWeight: 700, letterSpacing: '-0.045em', color: ms.ink }}
          />
        </div>
        <div style={{ position: 'absolute', top: 608 }}>
          <WordsIn
            text={TAGLINE}
            start={14}
            every={1.5}
            style={{ fontSize: 72, fontWeight: 600, letterSpacing: '-0.03em', color: ms.ink2 }}
          />
        </div>
        <div
          style={{
            position: 'absolute',
            top: 752,
            display: 'flex',
            gap: 26,
            opacity: pills,
            translate: `0px ${(1 - pills) * 20}px`,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              padding: '20px 40px 20px 26px',
              borderRadius: 999,
              border: `2px solid ${ms.line}`,
              background: ms.white,
              fontSize: 46,
              fontWeight: 600,
              color: ms.ink,
            }}
          >
            <span style={{ color: ms.grey, fontWeight: 500, marginLeft: 12 }}>Works with</span>
            <BrandGlyph name="openai" size={62} />
            ChatGPT
            <BrandGlyph name="claude" size={62} style={{ marginLeft: 10 }} />
            Claude
          </div>
        </div>
      </AbsoluteFill>
    </Scene>
  );
};
