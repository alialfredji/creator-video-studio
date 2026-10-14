import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { readFrames } from '../lib/read';
import { BrandGlyph } from '../lib/BrandGlyph';
import { tiktokGap } from '../data/memory';
import { font, logoGradient, ms } from '../theme';
import { Mention } from './ChatThread';
import { GAP_QUESTION } from './S07bAsk';

/*
 * SCENE 7c — The answer to the question just typed (S07b), as the answer to
 * THAT question: it sits at the top as the sent message, and the answer lands
 * under it. The number counts up to 247, big, in the mark's gradient, with a
 * run of ticks, and lands with a chime; one line says what it is; then the
 * three strongest topics land as cards, each with the views it already got on
 * Instagram. get_topics absentFromChannel tiktok (data/memory.ts → tiktokGap).
 * Mustafa (2026-09-25): keep it simple, make it much more impactful, and link
 * it to the prompt.
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const SUB = 'proven topics you’ve never taken to TikTok';
/** The count runs from COUNT_FROM to LAND. */
export const COUNT_FROM = 6;
export const LAND = 24;
export const SUB_AT = LAND - 2;
/** The cards come once the line has been read. */
export const CARD_AT = (i: number) => SUB_AT + Math.round(readFrames(SUB) * 0.55) + i * 6;
const last = tiktokGap.topics[tiktokGap.topics.length - 1];
export const GAP_LEN = CARD_AT(tiktokGap.topics.length - 1) + 8 + readFrames(`${last.label} ${last.performance}`);

/** Tick frames for the count: fast, then easing off as it lands. */
export const TICKS = Array.from({ length: 8 }, (_, k) => Math.round(COUNT_FROM + (LAND - COUNT_FROM) * Math.pow(k / 8, 1.6)));

export const S07cGap: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = (f: number) => spring({ frame: frame - f, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const bubble = at(0);
  const counted = Math.round(interpolate(frame, [COUNT_FROM, LAND], [0, tiktokGap.total], { ...clamp, easing: Easing.out(Easing.cubic) }));
  const numIn = at(COUNT_FROM - 2);
  const land = spring({ frame: frame - LAND, fps, config: { damping: 11, mass: 0.5, stiffness: 200 }, durationInFrames: 12 });
  const ring = interpolate(frame, [LAND, LAND + 18], [0, 1], clamp);
  const sub = at(SUB_AT);
  const drift = interpolate(frame, [LAND, GAP_LEN], [1, 1.03], clamp);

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
        <div style={{ position: 'absolute', left: 0, right: 0, top: 96, display: 'flex', justifyContent: 'center' }}>
          <div
            style={{
              opacity: bubble,
              translate: `0px ${(1 - bubble) * 60}px`,
              background: ms.fill,
              borderRadius: 44,
              padding: '24px 40px',
              fontSize: 50,
              fontWeight: 500,
              letterSpacing: '-0.02em',
              whiteSpace: 'nowrap',
            }}
          >
            <Mention size={48} />
            {GAP_QUESTION}
          </div>
        </div>

        {/* The answer: the number, counting, then landing */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 250, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ position: 'relative', opacity: numIn, scale: String((frame >= LAND ? 0.9 + 0.1 * land : 0.9) * drift) }}>
            {/* one soft ring off the landing */}
            {ring > 0 && ring < 1 && (
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  width: 360 + ring * 520,
                  height: 360 + ring * 520,
                  translate: '-50% -50%',
                  borderRadius: '50%',
                  border: `4px solid ${ms.logo.b}`,
                  opacity: (1 - ring) * 0.5,
                }}
              />
            )}
            <div
              style={{
                fontSize: 330,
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 26, fontSize: 64, fontWeight: 700, letterSpacing: '-0.035em', opacity: sub, translate: `0px ${(1 - sub) * 16}px` }}>
            {SUB}
            <BrandGlyph name="tiktok" size={64} uid="gap-tt" />
          </div>
        </div>

        {/* The strongest three, with what they already did on Instagram */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 800, display: 'flex', justifyContent: 'center', gap: 26 }}>
          {tiktokGap.topics.map((t, i) => {
            const p = spring({ frame: frame - CARD_AT(i), fps, config: { damping: 14, mass: 0.5, stiffness: 190 }, durationInFrames: 12 });
            return (
              <div
                key={t.label}
                style={{
                  width: 540,
                  padding: '26px 34px',
                  borderRadius: 30,
                  background: ms.white,
                  border: `1px solid ${ms.line}`,
                  boxShadow: '0 24px 60px rgba(37,110,255,0.12), 0 6px 18px rgba(29,29,31,0.06)',
                  opacity: Math.min(1, p * 1.6),
                  translate: `0px ${(1 - p) * 50}px`,
                  scale: String(0.9 + 0.1 * p),
                }}
              >
                <div style={{ fontSize: 60, fontWeight: 700, letterSpacing: '-0.035em' }}>{t.label}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8, fontSize: 36, fontWeight: 500, color: ms.ink2, whiteSpace: 'nowrap' }}>
                  <BrandGlyph name="instagram" size={40} uid={`gap-ig-${i}`} />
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
