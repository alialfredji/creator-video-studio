import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { readFrames } from '../lib/read';
import { LogoMark, LOGO_HANDOFF } from '../lib/Logo';
import { ArrowUpRight } from '../lib/icons';
import { SAFE, useTall } from '../lib/canvas';
import { font, ms } from '../theme';

/*
 * SCENE 17 — Where to get it, the last beat (Mustafa, 2026-09-25: the end card
 * was "too crowded"; keep "works with ChatGPT and Claude" there, and end on
 * "available on the web and iOS… just like a second"). The mark holds exactly
 * where the end card settled it, so the cut reads as one ending; under it the
 * line and the way in. Both are true: the web app at mysocial.io and the iOS
 * app on the App Store. No Apple logo: Apple's marketing rules allow its
 * badge, not its mark, so "iOS" is plain type.
 */

export const AVAILABLE_LINE = 'Available on the web and iOS.';
/** A closing line gets a steady look, not a full read (about 70% of its reading time). */
export const AVAILABLE_LEN = 6 + Math.round(readFrames(AVAILABLE_LINE) * 0.7);

/** Where each end card settles the mark, so this frame can hold it in place. */
const MARK_WIDE = { cx: LOGO_HANDOFF.cx, cy: 270, size: 170 };
const MARK_TALL = { cx: 540, cy: SAFE.top + 170, size: 190 };

export const S17Available: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tall = useTall();
  const mark = tall ? MARK_TALL : MARK_WIDE;
  const line = spring({ frame, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });
  const pill = spring({ frame: frame - 6, fps, config: { damping: 14, mass: 0.45, stiffness: 200 }, durationInFrames: 12 });

  return (
    <Scene
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.35} />
          <Sfx src={asmr.pop(3)} at={7} volume={0.5} />
        </>
      }
    >
      <AbsoluteFill
        style={{ background: `radial-gradient(ellipse ${tall ? '80% 40%' : '58% 52%'} at 50% ${(mark.cy / (tall ? 1920 : 1080)) * 100}%, ${ms.logo.a}24 0%, ${ms.logo.c}0d 38%, transparent 72%)` }}
      />
      <LogoMark size={mark.size} style={{ position: 'absolute', left: mark.cx - mark.size / 2, top: mark.cy - mark.size / 2 }} />

      <AbsoluteFill style={{ alignItems: 'center', fontFamily: font.sans }}>
        <div
          style={{
            position: 'absolute',
            top: tall ? mark.cy + 170 : 420,
            fontSize: tall ? 100 : 104,
            fontWeight: 700,
            letterSpacing: '-0.045em',
            lineHeight: 1.04,
            textAlign: 'center',
            whiteSpace: 'pre',
            color: ms.ink,
            opacity: line,
            translate: `0px ${(1 - line) * 24}px`,
          }}
        >
          {tall ? 'Available on\nthe web and iOS.' : AVAILABLE_LINE}
        </div>
        <div
          style={{
            position: 'absolute',
            top: tall ? mark.cy + 440 : 600,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            padding: tall ? '30px 50px 30px 58px' : '28px 44px 28px 52px',
            borderRadius: 999,
            background: ms.ink,
            fontSize: tall ? 60 : 56,
            fontWeight: 600,
            color: ms.white,
            opacity: Math.min(1, pill * 1.5),
            scale: String(0.85 + 0.15 * pill),
          }}
        >
          mysocial.io
          <ArrowUpRight size={tall ? 52 : 48} />
        </div>
      </AbsoluteFill>
    </Scene>
  );
};
