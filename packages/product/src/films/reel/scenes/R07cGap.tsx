import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../../../lib/Scene';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { tiktokGap } from '../../../data/memory';
import { font, logoGradient, ms } from '../../../theme';
import { Mention } from '../../../scenes/ChatThread';
import { GAP_QUESTION } from '../../../scenes/S07bAsk';
import { CARD_AT, COUNT_FROM, GAP_LEN, LAND, SUB, SUB_AT, TICKS } from '../../../scenes/S07cGap';
import { RAIL, SAFE } from '../layout';

/*
 * REEL 7c — The answer to the question, vertically: the question at the top of
 * the safe area as the sent message, 247 counting up under it, one line, then
 * the three strongest topics as rows. Same data and timing as the film
 * (S07cGap).
 */

export { GAP_LEN };

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const R07cGap: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = (f: number) => spring({ frame: frame - f, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const bubble = at(0);
  const counted = Math.round(interpolate(frame, [COUNT_FROM, LAND], [0, tiktokGap.total], { ...clamp, easing: Easing.out(Easing.cubic) }));
  const numIn = at(COUNT_FROM - 2);
  const land = spring({ frame: frame - LAND, fps, config: { damping: 11, mass: 0.5, stiffness: 200 }, durationInFrames: 12 });
  const ring = interpolate(frame, [LAND, LAND + 18], [0, 1], clamp);
  const sub = at(SUB_AT);

  return (
    <Scene
      blur={0}
      tone={ms.ice}
      vignette={false}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.35} />
          {TICKS.map((t, k) => (
            <Sfx key={`t${k}`} src={asmr.tick(k)} at={t} volume={0.25 + k * 0.03} />
          ))}
          <Sfx src={asmr.pop(5)} at={LAND} volume={0.6} />
          <Sfx src={asmr.chime} at={LAND + 1} volume={0.5} />
          {tiktokGap.topics.map((t, i) => (
            <Sfx key={t.label} src={asmr.pop(2 + i)} at={CARD_AT(i)} volume={0.45} />
          ))}
        </>
      }
    >
      <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink }}>
        {/* The question, as sent */}
        <div style={{ position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: SAFE.top + 10, display: 'flex', justifyContent: 'center' }}>
          <div
            style={{
              opacity: bubble,
              translate: `0px ${(1 - bubble) * 50}px`,
              background: ms.fill,
              borderRadius: 44,
              padding: '24px 38px',
              fontSize: 50,
              fontWeight: 500,
              letterSpacing: '-0.02em',
              lineHeight: 1.3,
              textAlign: 'center',
            }}
          >
            <Mention size={50} />
            {GAP_QUESTION}
          </div>
        </div>

        {/* The number, counting, then landing */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: SAFE.top + 220, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ position: 'relative', opacity: numIn, scale: String(frame >= LAND ? 0.9 + 0.1 * land : 0.9) }}>
            {ring > 0 && ring < 1 && (
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  width: 300 + ring * 420,
                  height: 300 + ring * 420,
                  translate: '-50% -50%',
                  borderRadius: '50%',
                  border: `4px solid ${ms.logo.b}`,
                  opacity: (1 - ring) * 0.5,
                }}
              />
            )}
            <div
              style={{
                fontSize: 300,
                fontWeight: 800,
                letterSpacing: '-0.06em',
                lineHeight: 0.9,
                fontVariantNumeric: 'tabular-nums',
                backgroundImage: logoGradient,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
              }}
            >
              {counted}
            </div>
          </div>
          <div style={{ width: 900, marginTop: 16, textAlign: 'center', fontSize: 62, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1.08, opacity: sub, translate: `0px ${(1 - sub) * 16}px` }}>
            {SUB}{' '}
            {/* inline-grid keeps the tile's own centring; nudged up onto the middle of the capitals */}
            <BrandGlyph name="tiktok" size={58} uid="rgap-tt" style={{ display: 'inline-grid', verticalAlign: 'middle', translate: '0px -5px' }} />
          </div>
        </div>

        {/* The strongest three, as rows: centred and narrow enough to clear the button rail */}
        <div style={{ position: 'absolute', left: 1080 - RAIL.x, right: 1080 - RAIL.x, bottom: 1920 - SAFE.bottom, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {tiktokGap.topics.map((t, i) => {
            const p = spring({ frame: frame - CARD_AT(i), fps, config: { damping: 14, mass: 0.5, stiffness: 190 }, durationInFrames: 12 });
            return (
              <div
                key={t.label}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: 6,
                  height: 140,
                  padding: '0 36px',
                  borderRadius: 30,
                  background: ms.white,
                  border: `1px solid ${ms.line}`,
                  boxShadow: '0 18px 44px rgba(37,110,255,0.10), 0 4px 12px rgba(29,29,31,0.05)',
                  opacity: Math.min(1, p * 1.6),
                  translate: `${(1 - p) * 40}px 0px`,
                }}
              >
                <div style={{ fontSize: 58, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1.05 }}>{t.label}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 40, fontWeight: 500, color: ms.ink2, whiteSpace: 'nowrap' }}>
                  <BrandGlyph name="instagram" size={40} uid={`rgap-ig-${i}`} />
                  {t.performance}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </Scene>
  );
};
