import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { BrandGlyph } from '../lib/BrandGlyph';
import { readFrames } from '../lib/read';
import { SAFE, SAFE_CY, useTall } from '../lib/canvas';
import { tiktokGap } from '../data/memory';
import { font, logoGradient, ms } from '../theme';
import { SUB } from './S07cGap';

/*
 * SCENE 6f — It spots the gaps between channels (Mustafa, 2026-09-25: "parallel
 * understanding across channels so we can see what is a content gap"). The
 * line alone, then it settles at the top. Two lanes side by side: what is
 * proven on his other channels, and TikTok. The proven topics drop into the
 * first lane; beside the first three the TikTok lane stays empty, and the
 * empty slots glow; lines carry the topics across; then the count lands: 247
 * proven topics he has never taken to TikTok. The three topics and their
 * numbers are his (get_topics absentFromChannel tiktok); the other rows are
 * shapes.
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const ACROSS_LINE = 'It spots the gaps between channels.';

// Timing
const UP = Math.round(readFrames(ACROSS_LINE) * 0.55);
/** The lanes wait until the line has settled at the top. */
const HEADERS_AT = UP + 9;
const chipAt = (r: number) => UP + 11 + r * 4;
const GAP_AT = UP + 30;
const LINK = [UP + 34, UP + 46] as const;
const COUNT = [UP + 40, UP + 58] as const;
export const ACROSS_LEN = COUNT[1] + Math.round(readFrames(`${tiktokGap.total} ${SUB}`) * 0.6);

const ROWS = 4;
const TOPICS = tiktokGap.topics;

const Bars: React.FC = () => (
  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
    <div style={{ width: '70%', height: 16, borderRadius: 8, background: '#d9dbe3' }} />
    <div style={{ width: '45%', height: 16, borderRadius: 8, background: '#e8e9ee' }} />
  </div>
);

export const S06fAcross: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tall = useTall();

  const head = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const up = spring({ frame: frame - UP, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 12 });
  const headY = interpolate(up, [0, 1], [tall ? SAFE_CY : 540, tall ? SAFE.top + 75 : 96]);
  const headK = interpolate(up, [0, 1], [1, 0.5]);
  const headers = spring({ frame: frame - HEADERS_AT, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });
  const glow = interpolate(frame, [GAP_AT, GAP_AT + 8], [0, 1], clamp);
  const pulse = glow * (0.75 + 0.25 * Math.sin((frame - GAP_AT) / 3));
  const link = interpolate(frame, LINK, [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const counted = Math.round(interpolate(frame, COUNT, [0, tiktokGap.total], { ...clamp, easing: Easing.out(Easing.cubic) }));
  const countIn = spring({ frame: frame - COUNT[0], fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });
  const land = spring({ frame: frame - COUNT[1], fps, config: { damping: 11, mass: 0.5, stiffness: 200 }, durationInFrames: 12 });

  // Layout: the lanes, then the count (under them on a phone, beside them on a wide screen).
  const lane = tall ? { w: 440, gap: 40, left: 100, top: SAFE.top + 290, rowH: 112, rowGap: 18 } : { w: 400, gap: 50, left: 170, top: 300, rowH: 120, rowGap: 22 };
  const laneX = (side: 0 | 1) => lane.left + side * (lane.w + lane.gap);
  const rowY = (r: number) => lane.top + r * (lane.rowH + lane.rowGap);
  const lanesBottom = rowY(ROWS - 1) + lane.rowH;
  const countBox = tall ? { x: 70, w: 940, top: lanesBottom + 40, size: 170 } : { x: 1080, w: 720, top: 330, size: 240 };

  return (
    <Scene
      blur={0}
      tone={ms.ice}
      vignette={false}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.4} />
          <Sfx src={asmr.swishSoft} at={UP} volume={0.3} />
          {Array.from({ length: ROWS }, (_, r) => (
            <Sfx key={r} src={asmr.tap(r)} at={chipAt(r)} volume={0.4} />
          ))}
          <Sfx src={asmr.pop(3)} at={GAP_AT} volume={0.45} />
          <Sfx src={asmr.swishSoft} at={LINK[0]} volume={0.35} />
          {Array.from({ length: 6 }, (_, k) => (
            <Sfx key={`c${k}`} src={asmr.tick(k)} at={COUNT[0] + k * 3} volume={0.25} />
          ))}
          <Sfx src={asmr.pop(5)} at={COUNT[1]} volume={0.55} />
          <Sfx src={asmr.chime} at={COUNT[1] + 1} volume={0.45} />
        </>
      }
    >
      <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink }}>
        {/* lane headers: where it's proven, and TikTok */}
        {([0, 1] as const).map((side) => (
          <div
            key={side}
            style={{
              position: 'absolute',
              left: laneX(side),
              width: lane.w,
              top: lane.top - (tall ? 88 : 96),
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 14,
              opacity: headers,
              fontSize: tall ? 38 : 40,
              fontWeight: 700,
              letterSpacing: '-0.02em',
            }}
          >
            {side === 0 ? (
              <>
                {(['instagram', 'threads', 'linkedin'] as const).map((g, k) => (
                  <BrandGlyph key={g} name={g} size={52} uid={`across-${g}`} style={{ marginLeft: k ? -14 : 0, boxShadow: '0 0 0 3px #f7f9fd' }} />
                ))}
                <span style={{ color: ms.ink2 }}>Proven</span>
              </>
            ) : (
              <>
                <BrandGlyph name="tiktok" size={52} uid="across-tt" />
                <span>TikTok</span>
              </>
            )}
          </div>
        ))}

        {/* the rows */}
        {Array.from({ length: ROWS }, (_, r) => {
          const inP = spring({ frame: frame - chipAt(r), fps, config: { damping: 15, mass: 0.5, stiffness: 190 }, durationInFrames: 12 });
          const gapRow = r < TOPICS.length;
          const t = TOPICS[r];
          const card: React.CSSProperties = {
            position: 'absolute',
            top: rowY(r),
            width: lane.w,
            height: lane.rowH,
            borderRadius: 24,
            display: 'flex',
            alignItems: 'center',
            padding: '0 26px',
            opacity: Math.min(1, inP * 1.6),
            translate: `0px ${(1 - inP) * 30}px`,
          };
          return (
            <React.Fragment key={r}>
              {/* proven */}
              <div style={{ ...card, left: laneX(0), background: ms.white, border: `1.5px solid ${gapRow ? `${ms.logo.c}40` : ms.line}`, boxShadow: '0 12px 30px rgba(29,29,31,0.06)' }}>
                {gapRow ? (
                  <div>
                    <div style={{ fontSize: tall ? 44 : 46, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.05 }}>{t.label}</div>
                    <div style={{ fontSize: tall ? 28 : 28, fontWeight: 600, color: ms.grey, marginTop: 4 }}>{t.performance}</div>
                  </div>
                ) : (
                  <Bars />
                )}
              </div>
              {/* TikTok: empty where the topic never went */}
              {gapRow ? (
                <div
                  style={{
                    ...card,
                    left: laneX(1),
                    border: `3px dashed rgba(37,110,255,${0.25 + 0.55 * glow})`,
                    background: `rgba(86,204,242,${0.1 * pulse})`,
                    boxShadow: glow > 0 ? `0 0 ${40 * pulse}px rgba(86,204,242,${0.4 * pulse})` : undefined,
                    justifyContent: 'center',
                  }}
                >
                  <div style={{ fontSize: tall ? 30 : 30, fontWeight: 700, letterSpacing: '0.12em', color: ms.logo.c, opacity: glow }}>NEVER POSTED</div>
                </div>
              ) : (
                <div style={{ ...card, left: laneX(1), background: ms.white, border: `1.5px solid ${ms.line}`, boxShadow: '0 12px 30px rgba(29,29,31,0.06)' }}>
                  <Bars />
                </div>
              )}
            </React.Fragment>
          );
        })}

        {/* carry it across */}
        <svg width={tall ? 1080 : 1920} height={tall ? 1920 : 1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {TOPICS.map((_, r) => {
            const y = rowY(r) + lane.rowH / 2;
            const x0 = laneX(0) + lane.w - 18;
            const x1 = laneX(1) + 18;
            return (
              <g key={r} opacity={link}>
                <line x1={x0} y1={y} x2={x0 + (x1 - x0) * link} y2={y} stroke={ms.logo.c} strokeWidth={5} strokeLinecap="round" />
                <circle cx={x0 + (x1 - x0) * link} cy={y} r={9} fill={ms.logo.c} />
              </g>
            );
          })}
        </svg>

        {/* the count */}
        <div style={{ position: 'absolute', left: countBox.x, width: countBox.w, top: countBox.top, textAlign: 'center', opacity: countIn }}>
          <div
            style={{
              fontSize: countBox.size,
              fontWeight: 800,
              letterSpacing: '-0.06em',
              lineHeight: 0.92,
              fontVariantNumeric: 'tabular-nums',
              backgroundImage: logoGradient,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
              scale: String(frame >= COUNT[1] ? 0.92 + 0.08 * land : 0.92),
            }}
          >
            {counted}
          </div>
          <div style={{ fontSize: tall ? 50 : 58, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1.08, marginTop: 10, padding: tall ? '0 60px' : 0 }}>
            {SUB} <BrandGlyph name="tiktok" size={tall ? 48 : 54} uid="across-tt2" style={{ display: 'inline-grid', verticalAlign: 'middle', translate: '0px -5px' }} />
          </div>
        </div>
      </AbsoluteFill>

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: headY,
          translate: '0 -50%',
          textAlign: 'center',
          fontFamily: font.sans,
          fontSize: tall ? 104 : 116,
          fontWeight: 700,
          letterSpacing: '-0.045em',
          lineHeight: 1.02,
          whiteSpace: 'pre',
          color: ms.ink,
          opacity: head,
          scale: String(headK * (0.96 + 0.04 * head)),
        }}
      >
        {tall ? 'It spots the gaps\nbetween channels.' : ACROSS_LINE}
      </div>
    </Scene>
  );
};
