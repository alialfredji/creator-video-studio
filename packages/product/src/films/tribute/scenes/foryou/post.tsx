import React from 'react';
import { Img, staticFile } from 'remotion';
import { BrandGlyph } from '../../../../lib/BrandGlyph';
import { creator, nextIdea } from '../../../../data/memory';

/**
 * His posts as cards. The next one (data/memory.ts nextIdea, check_if_idea_already_posted: safe to post) is
 * drawn in the format of his own black text cards in the same Hit DNA strand (ig-grocery, ig-deepsleep):
 * bold white type on black, his name small at the foot. It has no platform mark: it isn't posted yet.
 * The real ones are his own images (public/posts), with Instagram's exact mark, as the Memory scene drew them.
 */
const HELV = "'Helvetica Neue', Helvetica, Arial, sans-serif";

/** The hook as his cards set it: one paragraph a sentence. */
export const NEXT_PARAS = nextIdea.hook.split(/(?<=\.)\s+/);

/** His posts are 3:4. */
export const POST_ASPECT = 4 / 3;

export const NextPost: React.FC<{ w: number; style?: React.CSSProperties }> = ({ w, style }) => {
  const h = w * POST_ASPECT;
  const fs = w * 0.094;
  const r = Math.round(w * 0.045);
  return (
    <div style={{ position: 'relative', width: w, height: h, borderRadius: r, overflow: 'hidden', background: '#0a0a0b', ...style }}>
      <div
        style={{
          position: 'absolute',
          left: w * 0.1,
          right: w * 0.09,
          top: 0,
          bottom: 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: fs * 0.95,
          fontFamily: HELV,
          fontWeight: 700,
          fontSize: fs,
          lineHeight: 1.04,
          letterSpacing: '-0.035em',
          color: '#ffffff',
        }}
      >
        {NEXT_PARAS.map((p) => (
          <div key={p}>{p}</div>
        ))}
      </div>
      <div style={{ position: 'absolute', right: w * 0.065, bottom: w * 0.055, fontFamily: HELV, fontWeight: 700, fontSize: w * 0.021, letterSpacing: '0.03em', color: '#ffffff' }}>
        {creator.name.toUpperCase()}
      </div>
      {/* a hairline, so his black card still reads as a card on the dark */}
      <div style={{ position: 'absolute', inset: 0, borderRadius: r, boxShadow: `inset 0 0 0 ${Math.max(1, w * 0.003).toFixed(1)}px rgba(255,255,255,0.12)` }} />
    </div>
  );
};

/** His real Instagram posts that burst out around it: text cards, no faces (public/posts). */
export const REAL = ['ig-grocery', 'ig-butterflies', 'ig-deepsleep', 'ig-secure', 'ig-divinely', 'ig-save'] as const;
export type RealKey = (typeof REAL)[number];

export const RealPost: React.FC<{ id: RealKey; w: number; style?: React.CSSProperties }> = ({ id, w, style }) => {
  const h = w * POST_ASPECT;
  const r = Math.round(w * 0.045);
  return (
    <div style={{ position: 'relative', width: w, height: h, borderRadius: r, overflow: 'hidden', background: '#111', ...style }}>
      <Img src={staticFile(`posts/${id}.jpg`)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      <BrandGlyph name="instagram" size={Math.round(w * 0.105)} uid={`foryou-${id}`} style={{ position: 'absolute', left: w * 0.04, top: w * 0.04, boxShadow: '0 2px 10px rgba(0,0,0,0.25)' }} />
      <div style={{ position: 'absolute', inset: 0, borderRadius: r, boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.09)' }} />
    </div>
  );
};
