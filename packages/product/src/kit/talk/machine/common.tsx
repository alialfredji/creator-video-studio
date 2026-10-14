import React from 'react';
import { Img, staticFile } from 'remotion';
import { BrandGlyph, GlyphName } from '../../../lib/BrandGlyph';
import { LogoMark } from '../../../lib/Logo';
import { compact } from '../../../lib/format';
import { font, logoGradient, ms } from '../../../theme';
import { IDEA } from './data';

/**
 * The two objects that travel between beats of "Claude social media machine", drawn once so every
 * scene shows them the same way: the video from the creator niche (give → breakdown → transcript →
 * comments → performance → ask → version) and his idea (script → save → devices → notes). FROZEN while
 * the scene agents work: import, don't edit. Both are static; animate them from the outside (position, scale,
 * 3D, opacity) and with props. Adapted from "No idea what to post" (kit/talk/idea/common.tsx).
 */

export type Video = { platform: string; views: number; viewsLabel?: string; multiple?: number; thumb?: string; handle?: string };

/**
 * A video from the creator niche as a 9:16 card: its real TikTok cover (cut 2, 2026-10-12: Mustafa wants
 * "real thumbnails of videos and real stats"), a soft shade at the foot so the handle and the views read
 * on any cover, the platform mark, the handle, and the views as TikTok shows them (the multiple pill is
 * the one that carries meaning, so it is the biggest: ≥ 48 px from a 315 px card). `lit` (0–1) brings in
 * the gradient edge and the multiple pill ("51×", views ÷ that creator's usual views) when the video has
 * one. A card without a `thumb` falls back to a dark surface with a soft light (`seed` varies it).
 */
export const VideoCard: React.FC<{ v: Video; width: number; lit?: number; seed?: number; style?: React.CSSProperties }> = ({ v, width, lit = 0, seed = 0, style }) => {
  const h = (width * 16) / 9;
  const u = width / 300;
  const hue = [212, 228, 198, 246, 220, 204, 236, 190][seed % 8];
  const lx = 30 + ((seed * 37) % 45);
  const ly = 22 + ((seed * 23) % 40);
  const views = v.viewsLabel ?? compact(v.views);
  return (
    <div style={{ position: 'relative', width, height: h, borderRadius: 26 * u, overflow: 'hidden', background: `radial-gradient(circle at ${lx}% ${ly}%, hsl(${hue} 45% 46%) 0%, hsl(${hue} 40% 22%) 45%, hsl(${hue} 35% 11%) 100%)`, boxShadow: `0 ${24 * u}px ${60 * u}px rgba(29,29,31,${0.18 + 0.12 * lit})`, ...style }}>
      {v.thumb ? <Img src={staticFile(v.thumb)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} /> : (
        <svg viewBox="0 0 100 100" style={{ position: 'absolute', left: '50%', top: '46%', width: 64 * u, height: 64 * u, translate: '-50% -50%', opacity: 0.55 }}>
          <path d="M34 22 L80 50 L34 78 Z" fill="#fff" />
        </svg>
      )}
      {/* a shade at the foot so the handle and views read on a bright cover */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '34%', background: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.62) 100%)' }} />
      <div style={{ position: 'absolute', inset: 0, borderRadius: 26 * u, padding: 4 * u, background: logoGradient, opacity: lit, WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude' }} />
      <div style={{ position: 'absolute', left: 18 * u, right: 18 * u, bottom: 16 * u, fontFamily: font.sans, color: '#fff', textShadow: '0 1px 6px rgba(0,0,0,0.35)' }}>
        {v.handle ? <div style={{ fontSize: 26 * u, fontWeight: 700, letterSpacing: '-0.01em', marginBottom: 6 * u, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v.handle}</div> : null}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 * u, fontWeight: 600, fontSize: 28 * u, letterSpacing: '-0.01em' }}>
          <BrandGlyph name={v.platform as GlyphName} size={38 * u} uid={`vc-${seed}`} />
          <span>{views} views</span>
        </div>
      </div>
      {v.multiple ? (
        <div style={{ position: 'absolute', right: 16 * u, top: 16 * u, padding: `${8 * u}px ${18 * u}px`, borderRadius: 999, background: logoGradient, color: '#fff', fontFamily: font.sans, fontWeight: 700, fontSize: 46 * u, letterSpacing: '-0.03em', opacity: lit, scale: String(0.7 + 0.3 * lit), transformOrigin: 'top right', boxShadow: '0 6px 18px rgba(37,110,255,0.35)' }}>
          {v.multiple}×
        </div>
      ) : null}
    </div>
  );
};

/**
 * His idea as Mysocial keeps it: a white house card with the mark, "Idea" and the hook in his words.
 * `saved` (0–1) brings in the "Saved" chip. `typed` (0–1) reveals the hook letter by letter (Claude
 * writing it). The hook is his real next idea (data.ts IDEA); nothing else on it is text.
 */
export const IdeaCard: React.FC<{ width: number; saved?: number; typed?: number; style?: React.CSSProperties }> = ({ width, saved = 0, typed = 1, style }) => {
  const u = width / 800;
  const shown = IDEA.hook.slice(0, Math.round(Math.max(0, Math.min(1, typed)) * IDEA.hook.length));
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
      <div style={{ position: 'relative', fontSize: 50 * u, fontWeight: 700, lineHeight: 1.14, letterSpacing: '-0.035em', color: ms.ink }}>
        {/* the full hook holds the card's height while it types */}
        <span style={{ visibility: 'hidden' }}>{IDEA.hook}</span>
        <span style={{ position: 'absolute', inset: 0 }}>{shown}</span>
      </div>
    </div>
  );
};

/** The Claude mark, exactly (BrandGlyph): the engine of the machine. */
export const ClaudeMark: React.FC<{ size: number; uid: string; style?: React.CSSProperties }> = ({ size, uid, style }) => (
  <div style={{ display: 'inline-flex', ...style }}><BrandGlyph name="claude" size={size} uid={uid} /></div>
);
