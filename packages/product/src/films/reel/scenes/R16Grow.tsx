import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile } from 'remotion';
import { Scene } from '../../../lib/Scene';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { CHART, Eye, GrowChart, GrowCounter, GrowFigure, GrowSfx, Heart, LIKES, useGrow, VIEWS } from '../../../lib/grow';
import { topPost, topPostLikes, wall } from '../../../data/memory';
import { font, ms } from '../../../theme';
import { SAFE, SAFE_CX, SAFE_CY } from '../layout';

export { GROW_LEN } from '../../../lib/grow';

/*
 * REEL 16 — What it's all for (Mustafa, 2026-09-25: "you make more content
 * that wins, which leads to growing your followers and getting hundreds of
 * thousands of views and millions of likes… the end state"). The line
 * "Make more of / what wins." settles into the top of the frame. Under it his
 * top post lands and its real views and likes count up, then the camera pans
 * down to his real Instagram follower curve, drawn by date from 8,166 to
 * 34,261, ending on +319%. His numbers, from his memory; the scene shows what
 * winning content did and doesn't say Mysocial caused it. Timing, sound and
 * the curve are shared with the landscape film (lib/grow.tsx).
 */

// The board, in world pixels: the post and its figures, then the follower curve below.
const CARD = { w: 460, h: Math.round(460 / wall['ig-effort'].aspect) };
const ROWS_TOP = CARD.h + 48;
const ROW_H = 116;
/** icon, gap, the number box (as wide as "2,164,673" at 96px), gap, the unit */
const ROW_W = 64 + 20 + 420 + 20 + 130;
const S1_BOTTOM = ROWS_TOP + 2 * ROW_H + 12;
const S2 = S1_BOTTOM + 420;
const CH = { left: 120, w: 840, top: S2 + 280, h: 360 };
const S2_BOTTOM = CH.top + CH.h + 64;
/** Where the world sits on screen: centred in the space under the settled headline. */
const VIEW_CY = (SAFE.top + 150 + SAFE.bottom) / 2;
const VIEW_1 = S1_BOTTOM / 2;
const VIEW_2 = (S2 + S2_BOTTOM) / 2;

export const R16Grow: React.FC = () => {
  const g = useGrow();
  const viewY = interpolate(g.pan, [0, 1], [VIEW_1, VIEW_2]);
  // The world rises in from below as the line moves up.
  const enter = (1 - g.post) * 260;
  // Headline: big in the middle, then settled at the top of the safe area.
  const headY = interpolate(g.up, [0, 1], [SAFE_CY, SAFE.top + 75]);
  const headK = interpolate(g.up, [0, 1], [1, 0.5]);

  return (
    <Scene blur={0} tone={ms.ice} vignette={false} sfx={<GrowSfx />}>
      <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink, transform: `translateY(${VIEW_CY - viewY + enter}px)`, opacity: g.post }}>
        {/* 1 · the post that won, and what it did */}
        <div style={{ opacity: g.leave }}>
          <div
            style={{
              position: 'absolute',
              left: SAFE_CX - CARD.w / 2,
              top: 0,
              width: CARD.w,
              height: CARD.h,
              borderRadius: 32,
              overflow: 'hidden',
              background: ms.white,
              boxShadow: '0 50px 110px rgba(29,29,31,0.16), 0 12px 30px rgba(29,29,31,0.08)',
              rotate: `${g.tilt}deg`,
            }}
          >
            <Img src={staticFile(wall['ig-effort'].media!)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <BrandGlyph name="instagram" size={60} uid="grow-ig" style={{ position: 'absolute', left: 22, top: 22, boxShadow: '0 2px 10px rgba(0,0,0,0.2)' }} />
          </div>
          <GrowFigure icon={<Eye size={64} />} value={g.count(VIEWS, topPost.views)} unit="views" left={SAFE_CX - ROW_W / 2} top={ROWS_TOP} height={ROW_H} numberW={420} size={96} unitSize={50} p={g.viewsIn} />
          <GrowFigure icon={<Heart size={64} />} value={g.count(LIKES, topPostLikes)} unit="likes" left={SAFE_CX - ROW_W / 2} top={ROWS_TOP + ROW_H + 12} height={ROW_H} numberW={420} size={96} unitSize={50} p={g.likesIn} />
        </div>

        {/* 2 · the followers over the year */}
        <div style={{ opacity: g.chartIn }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: S2, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16 }}>
            <BrandGlyph name="instagram" size={56} uid="grow-ig2" />
            <div style={{ fontSize: 46, fontWeight: 600, letterSpacing: '-0.02em', color: ms.ink2 }}>Instagram followers</div>
          </div>
          <div style={{ position: 'absolute', left: SAFE_CX - 400, top: S2 + 84 }}>
            <GrowCounter followers={g.followers} landed={g.landed} chip={g.chip} landedYet={g.frame >= CHART[1]} numberW={560} size={160} chipSize={52} />
          </div>
          <GrowChart left={CH.left} top={CH.top} w={CH.w} h={CH.h} drawn={g.drawn} tNow={g.tNow} landed={g.landed} labelSize={36} stroke={9} uid="grow" />
        </div>
      </AbsoluteFill>

      {/* Content passing under the settled line fades out rather than colliding with it. */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: SAFE.top + 250, background: `linear-gradient(${ms.ice} 0%, ${ms.ice} 70%, ${ms.ice}00 100%)`, opacity: g.up }} />

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: headY,
          translate: '0 -50%',
          textAlign: 'center',
          fontFamily: font.sans,
          fontSize: 116,
          fontWeight: 700,
          letterSpacing: '-0.045em',
          lineHeight: 1.02,
          whiteSpace: 'pre',
          color: ms.ink,
          opacity: g.headIn,
          scale: String(headK * (0.96 + 0.04 * g.headIn)),
        }}
      >
        {'Make more of\nwhat wins.'}
      </div>
    </Scene>
  );
};
