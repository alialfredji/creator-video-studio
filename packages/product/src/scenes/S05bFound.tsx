import React from 'react';
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { BrandGlyph } from '../lib/BrandGlyph';
import { Check } from '../lib/icons';
import { passProgress, ScanBeam } from '../lib/Scan';
import { readFrames } from '../lib/read';
import { creator, extracted, linkedinTopPost, wall } from '../data/memory';
import { full } from '../lib/format';
import { font, ms } from '../theme';

/*
 * SCENE 5b — What Mysocial found. One post per frame, big: the post on the
 * left gets its own scan pass, then ONE thing Mysocial extracted from it
 * lands on the right in type you can read on a phone. His best LinkedIn post
 * comes first, in LinkedIn's own post chrome (the film's paying customers are
 * thought leaders and CEOs), and gives up the feeling it created; then a
 * TikTok's transcript and an Instagram image's pattern. Each finding stays up
 * for its reading time (lib/read.ts). Hard cuts between posts. Values are
 * verbatim (data/memory.ts → extracted, linkedinTopPost).
 */

export const CARD_H = 780;
export const PASS = 10;
export const FIND_AT = 5;
/** The finding has fully arrived this many frames into its post. */
const LANDED = FIND_AT + 8;

export const valueOf = (key: string, label: string) => extracted[key].find((v) => v.label === label)!.value;
/**
 * Each post: its scan, then the finding, then 70% of the finding's reading
 * time. Mustafa (2026-09-25): "can be shortened by maybe thirty percent,
 * because I already have time to read it". A short, big, one-line finding next
 * to a post reads faster than the general rule assumes.
 */
const HOLD = 0.7;
export const POSTS = [
  { key: 'li-finalist', label: 'Emotion' },
  { key: 'tt-selfcontrol', label: 'Transcript' },
  { key: 'ig-effort', label: 'Pattern' },
].map((p) => ({ ...p, len: LANDED + Math.round(readFrames(valueOf(p.key, p.label)) * HOLD) }));
export const startOf = (i: number) => POSTS.slice(0, i).reduce((n, p) => n + p.len, 0);
export const FOUND_LEN = startOf(POSTS.length);

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/**
 * His LinkedIn post as LinkedIn draws it: author row, the hook, the photo,
 * the counts. Only the hook is shown from the caption.
 */
export const LI = { w: 780, head: 150, text: 120, foot: 76 };
const LI_IMG_H = Math.round(LI.w / wall['li-finalist'].aspect);
export const LI_H = LI.head + LI.text + LI_IMG_H + LI.foot;

export const LinkedInPost: React.FC<{ pass: number; check: number }> = ({ pass, check }) => (
  <div style={{ position: 'relative', width: LI.w, height: LI_H, background: ms.white, fontFamily: font.sans, color: ms.ink }}>
    <div style={{ height: LI.head, display: 'flex', alignItems: 'center', gap: 22, padding: '0 34px' }}>
      <Img src={staticFile(creator.avatar)} style={{ width: 92, height: 92, borderRadius: '50%', objectFit: 'cover' }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.02em' }}>{creator.name}</div>
        <div style={{ fontSize: 28, fontWeight: 500, color: ms.grey, marginTop: 2 }}>{creator.headline}</div>
      </div>
      <BrandGlyph name="linkedin" size={64} uid="found-li" />
    </div>
    <div style={{ height: LI.text, padding: '0 34px', fontSize: 31, fontWeight: 500, lineHeight: 1.3, overflow: 'hidden' }}>{linkedinTopPost.hook}</div>
    <div style={{ position: 'relative', height: LI_IMG_H }}>
      <Img src={staticFile(wall['li-finalist'].media!)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      <div style={{ position: 'absolute', right: 22, top: 22, scale: String(check), opacity: Math.min(1, check * 1.5) }}>
        <Check size={56} />
      </div>
    </div>
    <div style={{ height: LI.foot, display: 'flex', alignItems: 'center', gap: 28, padding: '0 34px', fontSize: 28, fontWeight: 500, color: ms.ink2 }}>
      <span>{full(linkedinTopPost.likes)} likes</span>
      <span>{full(linkedinTopPost.comments)} comments</span>
    </div>
    <ScanBeam progress={pass} height={LI_H} beamHeight={LI_H * 0.3} />
  </div>
);

const Post: React.FC<{ k: string; label: string; len: number }> = ({ k, label, len }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tile = wall[k];
  const value = valueOf(k, label);
  const isLinkedIn = tile.vendor === 'linkedin';
  const w = isLinkedIn ? LI.w : Math.round(CARD_H * tile.aspect);
  const h = isLinkedIn ? LI_H : CARD_H;

  const inP = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const pass = passProgress(frame, 1, PASS);
  const check = spring({ frame: frame - PASS - 1, fps, config: { damping: 14, mass: 0.4, stiffness: 200 }, durationInFrames: 14 });
  const find = spring({ frame: frame - FIND_AT, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });
  const drift = interpolate(frame, [0, len], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink }}>
      {/* the post */}
      <div
        style={{
          position: 'absolute',
          left: 540 - w / 2,
          top: (1080 - h) / 2,
          width: w,
          height: h,
          borderRadius: 36,
          overflow: 'hidden',
          background: ms.white,
          boxShadow: '0 50px 110px rgba(29,29,31,0.16), 0 12px 30px rgba(29,29,31,0.08)',
          opacity: inP,
          transform: `translateY(${(1 - inP) * 40}px) scale(${interpolate(drift, [0, 1], [1, 1.03])}) rotate(${interpolate(drift, [0, 1], [-1.2, -0.4])}deg)`,
        }}
      >
        {isLinkedIn ? (
          <LinkedInPost pass={pass} check={check} />
        ) : (
          <>
            <Img src={staticFile(tile.media!)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <BrandGlyph name={tile.vendor} size={64} uid={`found-${k}`} style={{ position: 'absolute', left: 24, top: 24, boxShadow: '0 2px 10px rgba(0,0,0,0.2)' }} />
            <div style={{ position: 'absolute', right: 22, top: 24, scale: String(check), opacity: Math.min(1, check * 1.5) }}>
              <Check size={56} />
            </div>
            <ScanBeam progress={pass} height={CARD_H} beamHeight={CARD_H * 0.34} />
          </>
        )}
      </div>

      {/* the one thing it found */}
      <div
        style={{
          position: 'absolute',
          left: 1000,
          right: 110,
          top: 0,
          bottom: 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          opacity: find,
          translate: `${(1 - find) * 40}px 0px`,
        }}
      >
        <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: '0.1em', color: ms.grey, textTransform: 'uppercase' }}>
          Mysocial found
        </div>
        <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: '0.04em', color: ms.logo.c, marginTop: 34 }}>{label}</div>
        <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1.08, marginTop: 14 }}>{value}</div>
      </div>
    </AbsoluteFill>
  );
};

export const S05bFound: React.FC = () => (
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
