import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile } from 'remotion';
import { Scene } from '../lib/Scene';
import { BrandGlyph } from '../lib/BrandGlyph';
import { CHART, Eye, GROW_LINE, GrowChart, GrowCounter, GrowFigure, GrowSfx, Heart, LIKES, useGrow, VIEWS } from '../lib/grow';
import { topPost, topPostLikes, wall } from '../data/memory';
import { font, ms } from '../theme';

export { GROW_LEN } from '../lib/grow';

/*
 * SCENE 16 — What it's all for (Mustafa, 2026-09-25: "you make more content
 * that wins, which leads to growing your followers… the end state of what all
 * of this is all for"). After the prompts, before the recap. "Make more of
 * what wins." alone, then it settles at the top; his top post lands with its
 * real views and likes counting up beside it; the camera pans down to his real
 * Instagram follower curve for the year, 8,166 → 34,261, ending on +319%. His
 * numbers; the scene doesn't say Mysocial caused them. The reel lays out the
 * same beats vertically (R16Grow); timing, sound and the curve are shared
 * (lib/grow.tsx).
 */

// The board, in world pixels: the post beside its figures, then the follower curve below.
const CARD = { h: 640, w: Math.round(640 * wall['ig-effort'].aspect) };
const ROW_H = 150;
/** icon, gap, the number box (as wide as "2,164,673" at 124px), gap, the unit */
const ROW_W = 84 + 26 + 540 + 26 + 170;
const GROUP_LEFT = (1920 - (CARD.w + 90 + ROW_W)) / 2;
const ROWS_TOP = (CARD.h - (2 * ROW_H + 20)) / 2;
const S2 = CARD.h + 360;
const COUNTER_W = 640 + 27 + 256;
const CH = { left: 260, w: 1400, top: S2 + 310, h: 340 };
const S2_BOTTOM = CH.top + CH.h + 70;
/** Where the world sits on screen: centred in the space under the settled headline. */
const VIEW_CY = 610;
const VIEW_1 = CARD.h / 2;
const VIEW_2 = (S2 + S2_BOTTOM) / 2;

export const S16Grow: React.FC = () => {
  const g = useGrow();
  const viewY = interpolate(g.pan, [0, 1], [VIEW_1, VIEW_2]);
  const enter = (1 - g.post) * 200;
  // Headline: big in the middle, then settled at the top.
  const headY = interpolate(g.up, [0, 1], [540, 96]);
  const headK = interpolate(g.up, [0, 1], [1, 0.5]);

  return (
    <Scene blur={0} tone={ms.ice} vignette={false} sfx={<GrowSfx />}>
      <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink, transform: `translateY(${VIEW_CY - viewY + enter}px)`, opacity: g.post }}>
        {/* 1 · the post that won, and what it did */}
        <div style={{ opacity: g.leave }}>
          <div
            style={{
              position: 'absolute',
              left: GROUP_LEFT,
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
            <BrandGlyph name="instagram" size={60} uid="sgrow-ig" style={{ position: 'absolute', left: 22, top: 22, boxShadow: '0 2px 10px rgba(0,0,0,0.2)' }} />
          </div>
          <GrowFigure icon={<Eye size={84} />} value={g.count(VIEWS, topPost.views)} unit="views" left={GROUP_LEFT + CARD.w + 90} top={ROWS_TOP} height={ROW_H} numberW={540} size={124} unitSize={64} p={g.viewsIn} />
          <GrowFigure icon={<Heart size={84} />} value={g.count(LIKES, topPostLikes)} unit="likes" left={GROUP_LEFT + CARD.w + 90} top={ROWS_TOP + ROW_H + 20} height={ROW_H} numberW={540} size={124} unitSize={64} p={g.likesIn} />
        </div>

        {/* 2 · the followers over the year */}
        <div style={{ opacity: g.chartIn }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: S2, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18 }}>
            <BrandGlyph name="instagram" size={64} uid="sgrow-ig2" />
            <div style={{ fontSize: 54, fontWeight: 600, letterSpacing: '-0.02em', color: ms.ink2 }}>Instagram followers</div>
          </div>
          <div style={{ position: 'absolute', left: (1920 - COUNTER_W) / 2, top: S2 + 96 }}>
            <GrowCounter followers={g.followers} landed={g.landed} chip={g.chip} landedYet={g.frame >= CHART[1]} numberW={640} size={180} chipSize={64} />
          </div>
          <GrowChart left={CH.left} top={CH.top} w={CH.w} h={CH.h} drawn={g.drawn} tNow={g.tNow} landed={g.landed} labelSize={40} stroke={10} uid="sgrow" />
        </div>
      </AbsoluteFill>

      {/* Content passing under the settled line fades out rather than colliding with it. */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 240, background: `linear-gradient(${ms.ice} 0%, ${ms.ice} 70%, ${ms.ice}00 100%)`, opacity: g.up }} />

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: headY,
          translate: '0 -50%',
          textAlign: 'center',
          fontFamily: font.sans,
          fontSize: 124,
          fontWeight: 700,
          letterSpacing: '-0.045em',
          lineHeight: 1.02,
          whiteSpace: 'nowrap',
          color: ms.ink,
          opacity: g.headIn,
          scale: String(headK * (0.96 + 0.04 * g.headIn)),
        }}
      >
        {GROW_LINE}
      </div>
    </Scene>
  );
};
