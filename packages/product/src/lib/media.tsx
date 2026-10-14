import React from 'react';
import { Img, staticFile } from 'remotion';
import { creator } from '../data/memory';
import { full } from './format';

/**
 * Real posts in their platform's chrome, drawn at tile size. The media is
 * Mustafa's own published imagery from content memory (public/posts/, pulled
 * by scripts/pull-assets.mjs) — no camera footage, no stand-ins. Counts are
 * passed in from data/memory.ts.
 *
 * Every measurement is a multiple of `u` (1% of the tile width), so a tile
 * reads the same at any size. Platform chrome uses the system face, as the
 * real apps do.
 */
const SYS = "-apple-system, 'SF Pro Text', 'Helvetica Neue', Arial, sans-serif";

/* ---------------- icons ---------------- */

const Heart: React.FC<{ s: number; fill?: string; stroke?: string }> = ({ s, fill = '#fff', stroke }) => (
  <svg width={s} height={s} viewBox="0 0 24 24">
    <path
      fill={stroke ? 'none' : fill}
      stroke={stroke}
      strokeWidth={stroke ? 2 : 0}
      strokeLinejoin="round"
      d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 2.9 4.5 6.6 4.5c2.1 0 3.6 1.1 4.4 2.6.8-1.5 2.3-2.6 4.4-2.6 3.7 0 5.7 3.8 4.2 7.2C18.5 16.4 12 21 12 21z"
    />
  </svg>
);
const Bubble: React.FC<{ s: number; stroke?: string }> = ({ s, stroke }) => (
  <svg width={s} height={s} viewBox="0 0 24 24">
    {stroke ? (
      <path fill="none" stroke={stroke} strokeWidth={2} strokeLinejoin="round" d="M20.5 11.6a8.4 8.4 0 0 1-12.2 7.5L3.5 20.5l1.4-4.6A8.4 8.4 0 1 1 20.5 11.6z" />
    ) : (
      <path fill="#fff" d="M12 3C6.8 3 2.8 6.6 2.8 11c0 2.4 1.2 4.5 3.1 6l-.8 3.8 4.1-2.2c.9.2 1.8.3 2.8.3 5.2 0 9.2-3.6 9.2-8S17.2 3 12 3z" />
    )}
  </svg>
);
const PaperPlane: React.FC<{ s: number; stroke: string }> = ({ s, stroke }) => (
  <svg width={s} height={s} viewBox="0 0 24 24"><path fill="none" stroke={stroke} strokeWidth={2} strokeLinejoin="round" d="M21.5 3 3 10.2l7.3 2.6L21.5 3zm0 0-8.6 17.5-2.6-7.7" /></svg>
);
const Bookmark: React.FC<{ s: number; stroke: string }> = ({ s, stroke }) => (
  <svg width={s} height={s} viewBox="0 0 24 24"><path fill="none" stroke={stroke} strokeWidth={2} strokeLinejoin="round" d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" /></svg>
);
const More: React.FC<{ s: number; color: string }> = ({ s, color }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill={color}><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
);
/** His profile picture: a crop of one of his own TikTok covers. */
export const Avatar: React.FC<{ s: number; ring?: string }> = ({ s, ring }) => (
  <div
    style={{
      width: s,
      height: s,
      borderRadius: '50%',
      flexShrink: 0,
      overflow: 'hidden',
      background: '#2b2d33',
      boxShadow: ring ? `0 0 0 ${Math.max(1.5, s * 0.06)}px ${ring}` : 'none',
    }}
  >
    <Img src={staticFile(creator.avatar)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
  </div>
);

/* ---------------- Instagram feed post ---------------- */

const IG = { header: 13, footer: 25 };
/** Total height of an InstagramPost for a 3:4 image. */
export const instagramPostHeight = (w: number) => (w / 100) * (IG.header + 400 / 3 + IG.footer);

export const InstagramPost: React.FC<{
  w: number;
  src: string;
  handle: string;
  caption: string;
  likes: number;
  style?: React.CSSProperties;
}> = ({ w, src, handle, caption, likes, style }) => {
  const u = w / 100;
  const ink = '#0c1014';
  return (
    <div style={{ width: w, height: instagramPostHeight(w), borderRadius: 2.4 * u, background: '#fff', border: '1px solid #dbdbdb', overflow: 'hidden', fontFamily: SYS, color: ink, flexShrink: 0, ...style }}>
      <div style={{ height: IG.header * u, display: 'flex', alignItems: 'center', gap: 2.6 * u, padding: `0 ${3.5 * u}px` }}>
        <Avatar s={8 * u} />
        <div style={{ flex: 1, fontSize: 3.9 * u, fontWeight: 600 }}>{handle}</div>
        <More s={5 * u} color={ink} />
      </div>
      <div style={{ width: w, height: (w * 4) / 3, overflow: 'hidden', background: '#efefef' }}>
        <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
      <div style={{ padding: `${2.6 * u}px ${3.5 * u}px 0` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 * u }}>
          <Heart s={6.4 * u} stroke={ink} />
          <Bubble s={6.2 * u} stroke={ink} />
          <PaperPlane s={6 * u} stroke={ink} />
          <div style={{ marginLeft: 'auto' }}>
            <Bookmark s={6.2 * u} stroke={ink} />
          </div>
        </div>
        <div style={{ fontSize: 3.7 * u, fontWeight: 600, marginTop: 2.2 * u }}>{full(likes)} likes</div>
        <div style={{ fontSize: 3.5 * u, marginTop: 1 * u, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          <span style={{ fontWeight: 600 }}>{handle}</span> {caption}
        </div>
      </div>
    </div>
  );
};
