import React from 'react';
import { ms } from '../theme';

/*
 * Glyphs drawn as SVG rather than typed: BR Sonoma has no arrows or check
 * marks, and a per-glyph fallback to the system font would look pasted in.
 */

export const SendButton: React.FC<{ size?: number; style?: React.CSSProperties }> = ({
  size = 58,
  style,
}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: '50%',
      background: ms.ink,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      ...style,
    }}
  >
    <svg width={size * 0.44} height={size * 0.44} viewBox="0 0 24 24" fill="none">
      <path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" stroke="#fff" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
);

export const Check: React.FC<{ size?: number; color?: string }> = ({
  size = 30,
  color = ms.green,
}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: '50%',
      background: color,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none">
      <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
);

export const ArrowUpRight: React.FC<{ size?: number; color?: string }> = ({
  size = 26,
  color = '#fff',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M7 17L17 7M8.5 7H17v8.5" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Play: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M7 4.5v15l13-7.5z" fill="#fff" />
  </svg>
);

/** Simplified platform marks for the "connected channels" list. */
export const Platform: React.FC<{ kind: 'tiktok' | 'instagram' | 'youtube'; size?: number }> = ({
  kind,
  size = 52,
}) => {
  const box: React.CSSProperties = {
    width: size,
    height: size,
    borderRadius: size * 0.26,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  };
  if (kind === 'tiktok') {
    return (
      <div style={{ ...box, background: '#000' }}>
        <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none">
          <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" />
          <path d="M14 3c.5 2.6 2.4 4.4 5 4.6" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" />
        </svg>
      </div>
    );
  }
  if (kind === 'instagram') {
    return (
      <div style={{ ...box, background: 'linear-gradient(45deg, #feda75, #fa7e1e 30%, #d62976 60%, #962fbf 85%)' }}>
        <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="none">
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" stroke="#fff" strokeWidth={2.2} />
          <circle cx="12" cy="12" r="4" stroke="#fff" strokeWidth={2.2} />
          <circle cx="17.2" cy="6.8" r="1.2" fill="#fff" />
        </svg>
      </div>
    );
  }
  return (
    <div style={{ ...box, background: '#ff0033' }}>
      <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24">
        <path d="M8 5.5v13l11-6.5z" fill="#fff" />
      </svg>
    </div>
  );
};

/** The composer's attach control. */
export const Plus: React.FC<{ size?: number; color?: string }> = ({ size = 40, color = ms.ink }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M12 4v16M4 12h16" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </svg>
);

/** The composer's dictation control. */
export const Mic: React.FC<{ size?: number; color?: string }> = ({ size = 40, color = ms.ink }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round">
    <rect x="8.5" y="2.8" width="7" height="12" rx="3.5" />
    <path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v2.7" />
  </svg>
);
