import React from 'react';
import { Img, staticFile } from 'remotion';
import { BrandGlyph } from '../../../../lib/BrandGlyph';
import { Check } from '../../../../lib/icons';
import { ScanBeam } from '../../../../lib/Scan';
import { channels, creator, linkedinTopPost, wall } from '../../../../data/memory';
import { LightSweep } from '../../look';
import type { CardPost } from './pool';

/**
 * One of his posts as it flows down the river, drawn at its world size (the scene scales it). The media is
 * his own (public/posts). Platform chrome uses the system face, as the apps do, and never a count: this
 * ad shows no numbers. LinkedIn and Threads text posts are drawn in their own light chrome, verbatim from
 * data/memory.ts; image posts carry their platform's exact mark, as on the launch film's scan wall.
 */
const SYS = "-apple-system, 'SF Pro Text', 'Helvetica Neue', Arial, sans-serif";
const INK = '#101114';
const GREY = '#6e6e73';

/**
 * Two of his posts that are pulled into public/posts (scripts/posts.manifest.json) but not on the launch
 * film's wall: the Instagram card "Be careful hurting someone…" (post 18006567191953209, also Hit DNA
 * evidence in data/memory.ts) and the Threads card "The smarter she gets…" (post 18133224946638194).
 */
const MORE_MEDIA: Record<string, string> = {
  'ig-divinely': 'posts/ig-divinely.jpg',
  'threads-sharp': 'posts/threads-sharp.jpg',
};

const media = (key: string): string => {
  const m = wall[key]?.media ?? MORE_MEDIA[key];
  if (!m) throw new Error(`memory: no media for ${key}`);
  return m;
};

const threadsHandle = channels.find((c) => c.vendor === 'threads')!.handle.replace(/^@/, '');

const Author: React.FC<{ name: string; sub?: string; glyph: 'linkedin' | 'threads'; uid: string; avatar: number }> = ({ name, sub, glyph, uid, avatar }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: avatar * 0.26 }}>
    <Img src={staticFile(creator.avatar)} style={{ width: avatar, height: avatar, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: avatar * 0.37, fontWeight: 700, letterSpacing: '-0.01em', color: INK, whiteSpace: 'nowrap' }}>{name}</div>
      {sub ? <div style={{ fontSize: avatar * 0.29, fontWeight: 500, color: GREY, marginTop: 2, whiteSpace: 'nowrap' }}>{sub}</div> : null}
    </div>
    <BrandGlyph name={glyph} size={avatar * 0.66} uid={`memory-${uid}`} />
  </div>
);

const Body: React.FC<{ post: CardPost }> = ({ post }) => {
  const { w, key } = post;
  switch (post.kind) {
    case 'li-text':
      // His LinkedIn text post, without the third-party screenshot it carried (data/memory.ts wallSource).
      return (
        <div style={{ position: 'absolute', inset: 0, background: '#fff', padding: '34px 40px', fontFamily: SYS }}>
          <Author name={creator.name} sub={creator.headline} glyph="linkedin" uid={key} avatar={84} />
          <div style={{ marginTop: 24, fontSize: 33, fontWeight: 500, lineHeight: 1.32, color: INK, whiteSpace: 'pre-line' }}>{wall[key].text}</div>
        </div>
      );
    case 'li-photo':
      // His best LinkedIn post: the finalist photo with his co-founder, in LinkedIn's own chrome.
      return (
        <div style={{ position: 'absolute', inset: 0, background: '#fff', fontFamily: SYS, display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '30px 36px 0' }}>
            <Author name={creator.name} sub={creator.headline} glyph="linkedin" uid={key} avatar={80} />
            <div style={{ marginTop: 18, fontSize: 27, fontWeight: 500, lineHeight: 1.3, color: INK }}>{linkedinTopPost.hook}</div>
          </div>
          <div style={{ flex: 1, marginTop: 22, overflow: 'hidden' }}>
            <Img src={staticFile(media(key))} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          </div>
        </div>
      );
    case 'threads-text':
      return (
        <div style={{ position: 'absolute', inset: 0, background: '#fff', padding: '32px 38px', fontFamily: SYS }}>
          <Author name={threadsHandle} glyph="threads" uid={key} avatar={66} />
          <div style={{ marginTop: 20, fontSize: 35, fontWeight: 400, lineHeight: 1.32, color: INK, whiteSpace: 'pre-line' }}>{wall[key].text}</div>
        </div>
      );
    default:
      return (
        <>
          <Img src={staticFile(media(key))} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
          <BrandGlyph
            name={post.vendor}
            size={Math.round(w * 0.105)}
            uid={`memory-${key}`}
            style={{ position: 'absolute', left: w * 0.04, top: w * 0.04, boxShadow: '0 2px 10px rgba(0,0,0,0.25)' }}
          />
        </>
      );
  }
};

/**
 * The card. `light` 0 → 1 is the soft light passing through a post that moved people (a white sweep), and
 * `glow` its warm halo once it is alive. On the scan wall: `grey` 1 → 0 as Mysocial analyzes it (grey
 * means not yet, as on the launch film's wall), `scan` the app's beam passing over it, `check` its check.
 */
export const Card: React.FC<{ post: CardPost; light?: number; glow?: number; grey?: number; scan?: number; check?: number }> = ({
  post,
  light = 0,
  glow = 0,
  grey = 0,
  scan = 0,
  check = 0,
}) => {
  const { w, h } = post;
  const r = Math.round(w * 0.045);
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: w,
        height: h,
        borderRadius: r,
        overflow: 'hidden',
        background: '#111',
        boxShadow: [
          '0 30px 80px rgba(0,0,0,0.55)',
          glow > 0 ? `0 0 ${Math.round(w * 0.16)}px ${Math.round(w * 0.02)}px rgba(255, 243, 228, ${(0.26 * glow).toFixed(3)})` : null,
        ]
          .filter(Boolean)
          .join(', '),
      }}
    >
      <div style={{ position: 'absolute', inset: 0, filter: grey > 0.01 ? `grayscale(${grey.toFixed(2)}) brightness(${(1 - 0.25 * grey).toFixed(3)})` : undefined }}>
        <Body post={post} />
      </div>
      {/* a hairline, so his black cards still read as cards on the night ground */}
      <div style={{ position: 'absolute', inset: 0, borderRadius: r, boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.09)', pointerEvents: 'none' }} />
      <LightSweep p={light} angle={20} width={0.7} color="255,250,242" opacity={0.3} />
      <ScanBeam progress={scan} height={h} beamHeight={w * 0.46} />
      {check > 0 ? (
        <div style={{ position: 'absolute', right: w * 0.045, top: w * 0.045, scale: String(check), opacity: Math.min(1, check * 1.5) }}>
          <Check size={Math.round(w * 0.12)} />
        </div>
      ) : null}
    </div>
  );
};
