import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { BrandGlyph } from '../lib/BrandGlyph';
import { full } from '../lib/format';
import { readFrames } from '../lib/read';
import { SAFE, SAFE_CY, useTall } from '../lib/canvas';
import { imagesThatTravel, wall } from '../data/memory';
import { font, ms } from '../theme';

/*
 * SCENE 6c — It sees which images travel (Mustafa, 2026-09-25: "it's not just
 * words that travel, but images that travel… what drives saves, what drives
 * shares"). Straight after the words: the line alone, then it settles at the
 * top; his three most-shared images land in a row with their real shares
 * counting up; the first lifts and Mysocial's read of why it travels lands
 * under it, verbatim. Landscape and vertical from one component.
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const IMAGES_LINE = 'It sees which images travel.';
const POSTS = imagesThatTravel.posts;
/** Mysocial's read of the most-shared image, in sentence case. */
const READ = POSTS[0].read.charAt(0) + POSTS[0].read.slice(1).toLowerCase();

// Timing
/** A set-up line: about 60% of its reading time alone, then it moves up. */
const UP = Math.round(readFrames(IMAGES_LINE) * 0.6);
const cardAt = (i: number) => UP + 2 + i * 4;
const countFrom = (i: number) => cardAt(i) + 4;
const countTo = (i: number) => countFrom(i) + 16;
const LIFT = countTo(POSTS.length - 1) + 4;
const READ_AT = LIFT + 4;
export const IMAGES_LEN = READ_AT + 8 + Math.round(readFrames(READ) * 0.7);

const ShareIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <path d="M21 3 3 10.5l7 2.5 2.5 7L21 3Z" fill="none" stroke={ms.ink} strokeWidth={2.2} strokeLinejoin="round" />
    <path d="M10 13 21 3" stroke={ms.ink} strokeWidth={2.2} strokeLinecap="round" />
  </svg>
);

export const S06cImages: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tall = useTall();
  const head = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const up = spring({ frame: frame - UP, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 12 });
  const lift = spring({ frame: frame - LIFT, fps, config: { damping: 14, mass: 0.5, stiffness: 180 }, durationInFrames: 14 });
  const read = spring({ frame: frame - READ_AT, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });

  // Layout: the row of cards, their badges and the read, per format.
  const card = tall ? { w: 300, gap: 20, top: 470 } : { w: 390, gap: 44, top: 200 };
  const cardH = Math.round(card.w / wall[POSTS[0].key].aspect);
  const rowW = POSTS.length * card.w + (POSTS.length - 1) * card.gap;
  const rowLeft = ((tall ? 1080 : 1920) - rowW) / 2;
  const badgeTop = card.top + cardH + (tall ? 22 : 26);
  const readTop = badgeTop + 110;
  // The line: big in the middle alone, then settled at the top.
  const headY = interpolate(up, [0, 1], [tall ? SAFE_CY : 540, tall ? SAFE.top + 75 : 96]);
  const headK = interpolate(up, [0, 1], [1, 0.5]);

  return (
    <Scene
      blur={0}
      tone={ms.ice}
      vignette={false}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.4} />
          <Sfx src={asmr.swishSoft} at={UP} volume={0.3} />
          {POSTS.map((_, i) => (
            <React.Fragment key={i}>
              <Sfx src={asmr.tap(i)} at={cardAt(i)} volume={0.45} />
              <Sfx src={asmr.tick(i)} at={countTo(i)} volume={0.4} />
            </React.Fragment>
          ))}
          <Sfx src={asmr.pop(4)} at={LIFT} volume={0.5} />
          <Sfx src={asmr.tap(3)} at={READ_AT} volume={0.35} />
        </>
      }
    >
      <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink }}>
        {POSTS.map((p, i) => {
          const inP = spring({ frame: frame - cardAt(i), fps, config: { damping: 15, mass: 0.5, stiffness: 190 }, durationInFrames: 12 });
          const shares = Math.floor(interpolate(frame, [countFrom(i), countTo(i)], [0, p.shares], { ...clamp, easing: Easing.out(Easing.cubic) }));
          const first = i === 0;
          const dim = first ? 1 : interpolate(lift, [0, 1], [1, 0.4]);
          const x = rowLeft + i * (card.w + card.gap);
          return (
            <React.Fragment key={p.key}>
              <div
                style={{
                  position: 'absolute',
                  left: x,
                  top: card.top,
                  width: card.w,
                  height: cardH,
                  borderRadius: tall ? 24 : 28,
                  overflow: 'hidden',
                  background: ms.white,
                  opacity: Math.min(1, inP * 1.6) * dim,
                  translate: `0px ${(1 - inP) * 60}px`,
                  scale: String(first ? 1 + 0.07 * lift : 1),
                  zIndex: first ? 2 : 1,
                  boxShadow: first
                    ? `0 0 0 ${5 * lift}px ${ms.logo.c}, 0 30px 70px rgba(37,110,255,${0.1 + 0.2 * lift})`
                    : '0 24px 54px rgba(29,29,31,0.14)',
                }}
              >
                <Img src={staticFile(wall[p.key].media!)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <BrandGlyph name="instagram" size={tall ? 44 : 52} uid={`img-${p.key}`} style={{ position: 'absolute', left: 14, top: 14, boxShadow: '0 2px 10px rgba(0,0,0,0.2)' }} />
              </div>
              {/* its shares, counting */}
              <div
                style={{
                  position: 'absolute',
                  left: x,
                  width: card.w,
                  top: badgeTop + (first ? 12 * lift : 0),
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 12,
                  opacity: Math.min(1, inP * 1.6) * dim,
                  whiteSpace: 'nowrap',
                }}
              >
                <ShareIcon size={tall ? 40 : 46} />
                <span style={{ fontSize: tall ? 50 : 58, fontWeight: 800, letterSpacing: '-0.04em', fontVariantNumeric: 'tabular-nums' }}>{full(shares)}</span>
              </div>
            </React.Fragment>
          );
        })}

        {/* Why the first one travels, in Mysocial's words */}
        <div
          style={{
            position: 'absolute',
            left: tall ? 1080 - 960 : 0,
            right: tall ? 1080 - 960 : 0,
            top: readTop,
            textAlign: 'center',
            opacity: read,
            translate: `0px ${(1 - read) * 20}px`,
          }}
        >
          <div style={{ fontSize: tall ? 34 : 34, fontWeight: 700, letterSpacing: '0.12em', color: ms.logo.c }}>WHY THE MOST SHARED ONE TRAVELS</div>
          <div style={{ fontSize: tall ? 60 : 64, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1.08, marginTop: 14 }}>{READ}</div>
        </div>
      </AbsoluteFill>

      {/* Content never passes under the settled line */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: headY,
          translate: '0 -50%',
          textAlign: 'center',
          fontFamily: font.sans,
          fontSize: tall ? 116 : 124,
          fontWeight: 700,
          letterSpacing: '-0.045em',
          lineHeight: 1.02,
          whiteSpace: 'pre',
          color: ms.ink,
          opacity: head,
          scale: String(headK * (0.96 + 0.04 * head)),
        }}
      >
        {tall ? 'It sees which\nimages travel.' : IMAGES_LINE}
      </div>
    </Scene>
  );
};
