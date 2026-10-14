import React from 'react';
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../../../lib/Scene';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { Check } from '../../../lib/icons';
import { passProgress, ScanBeam } from '../../../lib/Scan';
import { wall } from '../../../data/memory';
import { font, ms } from '../../../theme';
import { FIND_AT, LI, LI_H, LinkedInPost, PASS, POSTS, startOf, valueOf } from '../../../scenes/S05bFound';
import { SAFE, SAFE_CX } from '../layout';

/*
 * REEL 5b — What Mysocial found, vertically: the post in the top half of the
 * safe area (LinkedIn in its own chrome, scaled), the one finding under it in
 * big type. Same posts, findings and timing as the film (S05bFound).
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
/** The post's box: the top of the safe area, as big as the finding under it allows. */
const BOX = { top: SAFE.top, h: 780, maxW: 900 };
/** The finding: under the post. */
const TEXT_TOP = BOX.top + BOX.h + 44;

const Post: React.FC<{ k: string; label: string; len: number }> = ({ k, label, len }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tile = wall[k];
  const value = valueOf(k, label);
  const isLinkedIn = tile.vendor === 'linkedin';
  // LinkedIn keeps its chrome at its own size and is scaled to fit; images fit the box.
  const liK = BOX.h / LI_H;
  const w = isLinkedIn ? LI.w * liK : Math.min(BOX.maxW, Math.round(BOX.h * tile.aspect));
  const h = isLinkedIn ? BOX.h : Math.round(w / tile.aspect);

  const inP = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const pass = passProgress(frame, 1, PASS);
  const check = spring({ frame: frame - PASS - 1, fps, config: { damping: 14, mass: 0.4, stiffness: 200 }, durationInFrames: 12 });
  const find = spring({ frame: frame - FIND_AT, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });
  const drift = interpolate(frame, [0, len], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink }}>
      <div
        style={{
          position: 'absolute',
          left: SAFE_CX - w / 2,
          top: BOX.top + (BOX.h - h) / 2,
          width: w,
          height: h,
          borderRadius: 32,
          overflow: 'hidden',
          background: ms.white,
          boxShadow: '0 50px 110px rgba(29,29,31,0.16), 0 12px 30px rgba(29,29,31,0.08)',
          opacity: inP,
          transform: `translateY(${(1 - inP) * 40}px) scale(${interpolate(drift, [0, 1], [1, 1.03])}) rotate(${interpolate(drift, [0, 1], [-1, -0.3])}deg)`,
        }}
      >
        {isLinkedIn ? (
          <div style={{ width: LI.w, height: LI_H, transformOrigin: '0 0', transform: `scale(${liK})` }}>
            <LinkedInPost pass={pass} check={check} />
          </div>
        ) : (
          <>
            <Img src={staticFile(tile.media!)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <BrandGlyph name={tile.vendor} size={60} uid={`rfound-${k}`} style={{ position: 'absolute', left: 22, top: 22, boxShadow: '0 2px 10px rgba(0,0,0,0.2)' }} />
            <div style={{ position: 'absolute', right: 20, top: 22, scale: String(check), opacity: Math.min(1, check * 1.5) }}>
              <Check size={52} />
            </div>
            <ScanBeam progress={pass} height={h} beamHeight={h * 0.34} />
          </>
        )}
      </div>

      <div style={{ position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: TEXT_TOP, textAlign: 'center', opacity: find, translate: `0px ${(1 - find) * 30}px` }}>
        <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: '0.1em', color: ms.grey, textTransform: 'uppercase' }}>Mysocial found</div>
        <div style={{ fontSize: 48, fontWeight: 700, letterSpacing: '0.02em', color: ms.logo.c, marginTop: 16 }}>{label}</div>
        {/* padded clear of the button rail on the right */}
        <div style={{ fontSize: 68, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1.08, marginTop: 12, padding: '0 50px' }}>{value}</div>
      </div>
    </AbsoluteFill>
  );
};

export const R05bFound: React.FC = () => (
  <Scene
    blur={0}
    sfx={
      <>
        {POSTS.map((p, i) => (
          <React.Fragment key={p.key}>
            <Sfx src={asmr.beam} at={startOf(i) + 1} volume={0.6} />
            <Sfx src={asmr.tick(i)} at={startOf(i) + PASS + 1} volume={0.4} />
            <Sfx src={asmr.pop(2 + i)} at={startOf(i) + FIND_AT + 2} volume={0.55} />
          </React.Fragment>
        ))}
      </>
    }
  >
    {POSTS.map((p, i) => (
      <Sequence key={p.key} from={startOf(i)} durationInFrames={p.len} layout="none">
        <Post k={p.key} label={p.label} len={p.len} />
      </Sequence>
    ))}
  </Scene>
);
