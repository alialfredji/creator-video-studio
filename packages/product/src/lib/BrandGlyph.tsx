import React from 'react';

/**
 * Platform and AI marks, ported verbatim from the MySocial website's
 * BrandGlyph.astro (creators website, features/home/components) so the film
 * and the landing page show exactly the same marks in the same tiles.
 */
export type GlyphName = 'instagram' | 'tiktok' | 'youtube' | 'linkedin' | 'threads' | 'substack' | 'claude' | 'openai';

const TILE: Record<GlyphName, React.CSSProperties> = {
  instagram: { background: '#fff', boxShadow: 'inset 0 0 0 1px #e9edf4' },
  tiktok: { background: '#0b0d12', color: '#fff' },
  threads: { background: '#0b0d12', color: '#fff' },
  youtube: { background: '#ff0033', color: '#fff' },
  linkedin: { background: '#0a66c2', color: '#fff' },
  substack: { background: '#ff6719', color: '#fff' },
  claude: { background: '#d97757', color: '#fff' },
  openai: { background: '#0d0d0d', color: '#fff' },
};

const INNER: Partial<Record<GlyphName, string>> = { linkedin: '70%', claude: '62%', substack: '56%' };

const Mark: React.FC<{ name: GlyphName; uid: string }> = ({ name, uid }) => {
  switch (name) {
    case 'instagram': {
      const id = `ig-${uid}`;
      return (
        <svg viewBox="0 0 24 24" fill="none" width="100%" height="100%">
          <defs>
            <linearGradient id={id} x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFC94B" />
              <stop offset="28%" stopColor="#F7643B" />
              <stop offset="60%" stopColor="#D62976" />
              <stop offset="84%" stopColor="#962FBF" />
              <stop offset="100%" stopColor="#4F5BD5" />
            </linearGradient>
          </defs>
          <g stroke={`url(#${id})`} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="5.4" />
            <circle cx="12" cy="12" r="4.1" />
          </g>
          <circle cx="17.1" cy="6.9" r="1.35" fill={`url(#${id})`} />
        </svg>
      );
    }
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
          <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.59 2.59 0 1 1 .77-5.06V9.7a5.67 5.67 0 0 0-.77-.05A5.66 5.66 0 1 0 15.54 15.3V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.28 4.28 0 0 1-3.24-1.48Z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
          <path d="M21.58 7.19a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.82.42A2.5 2.5 0 0 0 2.42 7.2 26.1 26.1 0 0 0 2 12a26.1 26.1 0 0 0 .42 4.81 2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.82-.42a2.5 2.5 0 0 0 1.76-1.77A26.1 26.1 0 0 0 22 12a26.1 26.1 0 0 0-.42-4.81ZM10 15.02V8.98L15.2 12 10 15.02Z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
          <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.42v1.56h.04c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13Zm1.78 13.02H3.55V9h3.57v11.45Z" />
        </svg>
      );
    case 'threads':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
          <path d="M17.1 11.1a7 7 0 0 0-.27-.12c-.16-2.9-1.75-4.56-4.43-4.58h-.04c-1.6 0-2.93.68-3.75 1.93l1.47 1c.61-.93 1.57-1.13 2.28-1.13h.02c.88 0 1.54.26 1.96.75.31.37.52.87.62 1.5a11.2 11.2 0 0 0-2.51-.11c-2.53.14-4.16 1.61-4.05 3.66.06 1.04.58 1.94 1.47 2.52.75.5 1.72.74 2.73.69 1.33-.07 2.38-.58 3.1-1.51.55-.71.9-1.62 1.05-2.77.63.38 1.1.88 1.36 1.49.44 1.02.46 2.7-.9 4.06-1.2 1.2-2.64 1.72-4.82 1.73-2.42-.02-4.25-.8-5.44-2.31-1.11-1.42-1.68-3.37-1.7-6.1.02-2.74.59-4.69 1.7-6.1 1.19-1.51 3.02-2.29 5.44-2.31 2.44.02 4.3.8 5.54 2.32.6.75 1.06 1.7 1.36 2.79l1.74-.47c-.36-1.35-.94-2.51-1.72-3.47-1.57-1.92-3.9-2.94-6.91-2.96h-.01c-3 .02-5.3 1.04-6.83 3.03C3.15 6.03 2.46 8.4 2.43 11.5v.02c.03 3.11.72 5.48 2.07 7.18 1.52 1.92 3.82 2.95 6.83 2.96h.01c2.68-.02 4.57-.72 6.13-2.28 2.04-2.04 1.98-4.6 1.31-6.17-.48-1.13-1.4-2.04-2.67-2.65Zm-4.06 5.33c-1.12.06-2.29-.44-2.35-1.55-.04-.82.59-1.74 2.42-1.85.21-.01.41-.02.61-.02.67 0 1.29.07 1.86.19-.21 2.65-1.46 3.17-2.54 3.23Z" />
        </svg>
      );
    case 'substack':
      // Simple Icons' Substack mark, as services/website/src/components/ui/BrandGlyph.astro draws it.
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
          <path d="M22.539 8.242H1.46V5.406h21.08v2.836zM1.46 10.812V24L12 18.11 22.54 24V10.812H1.46zM22.54 0H1.46v2.836h21.08V0z" />
        </svg>
      );
    case 'claude':
      return (
        <svg viewBox="0 0 24 24" fill="none" width="100%" height="100%">
          <g stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" transform="translate(12 12)">
            {[0, 32.7, 65.4, 98.1, 130.9, 163.6].map((r) => (
              <path key={r} d="M0 -8.2V8.2" transform={`rotate(${r})`} />
            ))}
          </g>
        </svg>
      );
    case 'openai':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
          <path d="M22.28 9.82a5.98 5.98 0 0 0-.51-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .75 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.51 2.9A5.98 5.98 0 0 0 13.26 24a6.06 6.06 0 0 0 5.77-4.21 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.75-7.07Zm-9.02 12.61a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.79.79 0 0 0 .4-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.05v5.59a4.5 4.5 0 0 1-4.5 4.49ZM3.6 18.3a4.47 4.47 0 0 1-.53-3.01l.14.08 4.78 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06L9.74 19.95a4.5 4.5 0 0 1-6.14-1.65ZM2.34 7.9a4.49 4.49 0 0 1 2.37-1.98v5.68a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0l-4.83-2.79A4.5 4.5 0 0 1 2.34 7.9Zm16.6 3.86-5.84-3.39L15.12 7.2a.08.08 0 0 1 .07 0l4.83 2.79a4.49 4.49 0 0 1-.68 8.1v-5.67a.79.79 0 0 0-.4-.67Zm2.01-3.02-.14-.09-4.77-2.78a.78.78 0 0 0-.79 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66ZM8.31 12.86l-2.02-1.16a.08.08 0 0 1-.04-.06V6.07a4.5 4.5 0 0 1 7.38-3.45l-.14.08-4.78 2.76a.79.79 0 0 0-.4.68v6.72Zm1.1-2.36 2.6-1.5 2.61 1.5v3l-2.6 1.5-2.6-1.5v-3Z" />
        </svg>
      );
  }
};

export const BrandGlyph: React.FC<{ name: GlyphName; size?: number; uid?: string; style?: React.CSSProperties }> = ({
  name,
  size = 48,
  uid = 'a',
  style,
}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.29,
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
      ...TILE[name],
      ...style,
    }}
  >
    {/* flex, so the SVG is a box, not inline text: inside big type it would otherwise sit on that type's baseline and drift off-centre */}
    <div style={{ width: INNER[name] ?? '64%', height: INNER[name] ?? '64%', display: 'flex', lineHeight: 0 }}>
      <Mark name={name} uid={uid} />
    </div>
  </div>
);
