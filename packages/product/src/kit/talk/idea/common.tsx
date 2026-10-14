import React from 'react';
import { Img, staticFile } from 'remotion';
import { BrandGlyph, GlyphName } from '../../../lib/BrandGlyph';
import { LogoMark } from '../../../lib/Logo';
import { compact } from '../../../lib/format';
import { font, logoGradient, ms } from '../../../theme';
import { IDEA, OUTLIERS } from './data';

/**
 * The two objects that travel between beats of "No idea what to post", drawn once so every scene
 * shows them the same way: an outlier (outliers → pick → ask → responding → questions) and his
 * idea (script → voice → save → apps). FROZEN while the scene agents work: import, don't edit.
 * Both are static; animate them from the outside (position, scale, 3D, opacity) and with props.
 */

export type Outlier = (typeof OUTLIERS)[number];

/**
 * An outlier as a 9:16 video card: the post's real cover (Mustafa, 2026-10-12: "just add real
 * thumbnails, that would make it much more powerful"), the platform mark and the views over a dark
 * fade at the foot. Never the creator's handle, name or caption. `lit` (0–1) brings in the gradient
 * edge and the multiple pill ("27×", the post's views ÷ its creator's usual views). `seed` only
 * varies the ground behind the cover while it loads.
 */
export const OutlierCard: React.FC<{ o: Outlier; width: number; lit?: number; seed?: number; style?: React.CSSProperties }> = ({ o, width, lit = 0, seed = 0, style }) => {
  const h = (width * 16) / 9;
  const u = width / 300;
  const hue = [212, 228, 198, 246, 220, 204, 236, 190][seed % 8];
  const lx = 30 + ((seed * 37) % 45);
  const ly = 22 + ((seed * 23) % 40);
  return (
    <div style={{ position: 'relative', width, height: h, borderRadius: 26 * u, overflow: 'hidden', background: `radial-gradient(circle at ${lx}% ${ly}%, hsl(${hue} 45% 46%) 0%, hsl(${hue} 40% 22%) 45%, hsl(${hue} 35% 11%) 100%)`, boxShadow: `0 ${24 * u}px ${60 * u}px rgba(29,29,31,${0.18 + 0.12 * lit})`, ...style }}>
      <Img src={staticFile(o.thumb)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '38%', background: 'linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0.72))' }} />
      {/* the gradient edge when lit */}
      <div style={{ position: 'absolute', inset: 0, borderRadius: 26 * u, padding: 4 * u, background: logoGradient, opacity: lit, WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude' }} />
      <div style={{ position: 'absolute', left: 18 * u, bottom: 18 * u, display: 'flex', alignItems: 'center', gap: 10 * u, fontFamily: font.sans, color: '#fff', fontWeight: 600, fontSize: 24 * u, letterSpacing: '-0.01em' }}>
        <BrandGlyph name={o.platform as GlyphName} size={38 * u} uid={`oc-${seed}`} />
        <span>{compact(o.views)} views</span>
      </div>
      <div style={{ position: 'absolute', right: 16 * u, top: 16 * u, padding: `${8 * u}px ${16 * u}px`, borderRadius: 999, background: logoGradient, color: '#fff', fontFamily: font.sans, fontWeight: 700, fontSize: 34 * u, letterSpacing: '-0.03em', opacity: lit, scale: String(0.7 + 0.3 * lit), transformOrigin: 'top right' }}>
        {o.multiple}×
      </div>
    </div>
  );
};

/**
 * His idea as Mysocial keeps it: a white house card with the mark, "Idea" and the hook in his words.
 * `saved` (0–1) brings in the "Saved" chip. The hook is his real next idea (data.ts IDEA); nothing
 * else in it is text, so no line on it is invented.
 */
export const IdeaCard: React.FC<{ width: number; saved?: number; style?: React.CSSProperties }> = ({ width, saved = 0, style }) => {
  const u = width / 800;
  return (
    <div style={{ width, boxSizing: 'border-box', padding: `${40 * u}px ${48 * u}px ${48 * u}px`, borderRadius: 30 * u, background: ms.white, border: `1px solid ${ms.line}`, boxShadow: '0 30px 70px rgba(29,29,31,0.10), 0 6px 16px rgba(29,29,31,0.05)', fontFamily: font.sans, ...style }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 * u, marginBottom: 26 * u }}>
        <LogoMark size={44 * u} />
        <span style={{ fontSize: 30 * u, fontWeight: 600, color: ms.ink2, letterSpacing: '-0.01em' }}>Idea</span>
        <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 * u, padding: `${8 * u}px ${18 * u}px`, borderRadius: 999, background: '#e8f1ff', color: ms.logo.c, fontSize: 26 * u, fontWeight: 600, opacity: saved, scale: String(0.8 + 0.2 * saved) }}>
          <svg viewBox="0 0 24 24" style={{ width: 24 * u, height: 24 * u }}><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke={ms.logo.c} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" /></svg>
          Saved
        </span>
      </div>
      <div style={{ fontSize: 50 * u, fontWeight: 700, lineHeight: 1.14, letterSpacing: '-0.035em', color: ms.ink }}>{IDEA.hook}</div>
    </div>
  );
};
