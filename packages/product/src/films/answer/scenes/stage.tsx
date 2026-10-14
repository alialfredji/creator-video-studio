import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FullStop, KitScene } from '../../../kit/KitScene';
import { KitTheme, KitThemeName, kitTheme } from '../../../kit/theme';
import { SAFE, SAFE_H, SAFE_W } from '../../../lib/canvas';
import { font } from '../../../theme';

/**
 * The answer films' stage, on both canvases.
 *
 * 9:16 (1080×1920): everything readable sits in the platform-safe area (lib/canvas SAFE: x 70–1010,
 * y 250–1440). The top BAND of it is the signature's (the mark and "Mysocial" from `brandAt`), the
 * rest is the beat's box. Centred lines are capped at `textW` (820 px, x 130–950) so a long line in
 * the lower half never runs under the like/comment/share rail (x 960+).
 *
 * 16:9 (1920×1080): a band at the top for the signature (left) and the chapter label (right), the
 * box under it, 120 px margins. Everything scales with `k` from the 1080-wide / 1080-tall reference,
 * so a 4K render keeps the same layout.
 *
 * Copied patterns, not imports (the brief: never edit src/kit, src/lib or the talk films): the
 * drift and card from kit/talk/mk/common.tsx, the rising lines from kit/scenes/Lines.tsx.
 */
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const BAND = 90;

export type Box = { left: number; top: number; width: number; height: number };
export type Layout = { tall: boolean; k: number; width: number; height: number; band: Box; box: Box; /** The widest a centred readable line may be. */ textW: number };

export const useLayout = (): Layout => {
  const { width, height } = useVideoConfig();
  const tall = height > width;
  if (tall) {
    const k = width / 1080;
    return {
      tall,
      k,
      width,
      height,
      band: { left: SAFE.left * k, top: SAFE.top * k, width: SAFE_W * k, height: BAND * k },
      box: { left: SAFE.left * k, top: (SAFE.top + BAND) * k, width: SAFE_W * k, height: (SAFE_H - BAND) * k },
      textW: 820 * k,
    };
  }
  const k = height / 1080;
  const margin = 120 * k;
  const top = 170 * k;
  return {
    tall,
    k,
    width,
    height,
    band: { left: margin, top: 56 * k, width: width - 2 * margin, height: BAND * k },
    box: { left: margin, top, width: width - 2 * margin, height: height - top - 100 * k },
    textW: 1440 * k,
  };
};

/**
 * A beat's scene: the themed ground (light = the house, night = the one dark beat), the box drifting
 * gently so no held frame reads as a screenshot, sound outside the picture (the SceneTrack contract).
 */
export const AnswerStage: React.FC<{ theme?: KitThemeName; blur?: number; drift?: boolean; sfx?: React.ReactNode; children: React.ReactNode }> = ({
  theme: name = 'light',
  blur = 0,
  drift = true,
  sfx,
  children,
}) => {
  const theme = kitTheme(name);
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const L = useLayout();
  const u = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], clamp);
  const transform = drift
    ? `translateX(${interpolate(u, [0, 1], [6, -6])}px) rotateY(${interpolate(u, [0, 1], [1, -1])}deg) scale(${interpolate(u, [0, 1], [0.99, 1.02])})`
    : undefined;
  return (
    <KitScene theme={theme} blur={blur} sfx={sfx}>
      <AbsoluteFill style={{ fontFamily: font.sans, color: theme.ink, perspective: 2600 }}>
        <div style={{ position: 'absolute', left: L.box.left, top: L.box.top, width: L.box.width, height: L.box.height, transformStyle: 'preserve-3d', transform }}>
          {children}
        </div>
      </AbsoluteFill>
    </KitScene>
  );
};

/* ------------------------------------------------------------------ type fitting */

/**
 * BR Sonoma's average advance per character as a share of the font size, by style, measured on
 * the first stills (2026-10-13): Bold at -0.045em and SemiBold at -0.03em both ran about 0.41–0.43,
 * the Black lowercase title at -0.06em about 0.46 (its own extra is 0.1). Set a little over the
 * measurement so a line of wide glyphs still ends inside its box. The kit's Lines uses 0.54.
 */
export const CHAR = { headline: 0.45, hook: 0.46, body: 0.45 } as const;

/**
 * Split words into `n` lines so the longest line is as short as it can be; among ties, the split
 * whose lines are most even wins (least raggedness), so "Signed in:" stays together rather than
 * leaving "Signed" alone on the first line.
 */
export const splitEven = (words: string[], n: number): string[] => {
  if (n <= 1) return [words.join(' ')];
  let best: string[] = [words.join(' ')];
  let bestLongest = Infinity;
  let bestRagged = Infinity;
  const rec = (start: number, left: number, acc: string[]) => {
    if (left === 1) {
      const lines = [...acc, words.slice(start).join(' ')];
      const longest = Math.max(...lines.map((l) => l.length));
      const ragged = lines.reduce((sum, l) => sum + (longest - l.length) ** 2, 0);
      if (longest < bestLongest || (longest === bestLongest && ragged < bestRagged)) {
        bestLongest = longest;
        bestRagged = ragged;
        best = lines;
      }
      return;
    }
    for (let end = start + 1; end <= words.length - (left - 1); end++) rec(end, left - 1, [...acc, words.slice(start, end).join(' ')]);
  };
  rec(0, n, []);
  return best;
};

/**
 * The biggest type that fits `text` in a box, trying 1 to `maxLines` balanced lines (fewer lines
 * win unless one more makes the type at least 8% bigger). `charW` is the style's advance (CHAR), `lh` its line height, `extra` room for a full
 * stop. Returns the lines and the size.
 */
export const fitBlock = (
  text: string,
  o: { maxSize: number; width: number; height: number; charW: number; lh: number; maxLines?: number; extra?: number },
): { lines: string[]; size: number } => {
  const words = text.split(/\s+/).filter(Boolean);
  const maxLines = Math.max(1, Math.min(o.maxLines ?? 4, words.length));
  let best = { lines: [text], size: 0 };
  for (let n = 1; n <= maxLines; n++) {
    const lines = splitEven(words, n);
    const longest = Math.max(...lines.map((l) => l.length));
    const size = Math.min(o.maxSize, o.width / (longest * o.charW + (o.extra ?? 0.3)), o.height / (n * o.lh));
    // Fewer lines win unless one more line buys clearly bigger type.
    if (size > best.size * 1.08) best = { lines, size };
  }
  return { lines: best.lines, size: Math.floor(best.size) };
};

/** Greedy wrap at `maxChars` per line, for rows whose size is fixed. */
export const wrapChars = (text: string, maxChars: number): string[] => {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
};

/* ------------------------------------------------------------------ pieces */

export const settle = { damping: 200, mass: 0.6 } as const;
export const pop = { damping: 14, mass: 0.6, stiffness: 170 } as const;

/** The house card: white, radius 30, hairline, deep soft shadow (night: the theme's card). */
export const cardStyle = (theme: KitTheme, k: number): React.CSSProperties => ({
  background: theme.card,
  borderRadius: 30 * k,
  border: `1px solid ${theme.line}`,
  boxShadow: '0 30px 70px rgba(29,29,31,0.10), 0 6px 16px rgba(29,29,31,0.05)',
});

/**
 * Lines rising out of their own masks, 8 frames each and 2 apart (the kit's Lines, at the house
 * entrance speed, laid out for the stage). A last line ending in "." lands the theme's full stop:
 * the frame's accent. With `leaveAt` the lines leave upward through the same masks.
 */
export const RiseLines: React.FC<{
  lines: string[];
  size: number;
  theme: KitTheme;
  at?: number;
  lh?: number;
  weight?: number;
  tracking?: string;
  color?: string;
  stop?: boolean;
  align?: 'left' | 'center';
  leaveAt?: number;
  stagger?: number;
  rise?: number;
  style?: React.CSSProperties;
}> = ({ lines, size, theme, at = 0, lh = 1.12, weight = 700, tracking = '-0.045em', color, stop = true, align = 'center', leaveAt, stagger = 2, rise = 8, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const h = size * lh;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: align === 'left' ? 'flex-start' : 'center', width: '100%', ...style }}>
      {lines.map((line, i) => {
        const p = spring({ frame: frame - at - i * stagger, fps, config: { ...settle, stiffness: 140 }, durationInFrames: rise });
        const out = leaveAt == null ? 0 : interpolate(frame, [leaveAt + i * 1.5, leaveAt + i * 1.5 + 7], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
        const dot = stop && i === lines.length - 1 && line.endsWith('.');
        return (
          <div key={i} style={{ height: h, overflow: 'hidden', display: 'flex', justifyContent: align === 'left' ? 'flex-start' : 'center', width: '100%' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                translate: `0 ${(1 - p - out) * h}px`,
                rotate: `${(1 - p) * 4}deg`,
                transformOrigin: '0% 100%',
                fontSize: size,
                fontWeight: weight,
                letterSpacing: tracking,
                lineHeight: lh,
                whiteSpace: 'pre',
                color: color ?? theme.ink,
              }}
            >
              {dot ? line.slice(0, -1) : line}
              {dot ? <FullStop theme={theme} typeSize={size} /> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** The ink pill with the page on it (the end card's "where to go"). */
export const Pill: React.FC<{ text: string; size: number; theme: KitTheme; k: number; style?: React.CSSProperties }> = ({ text, size, theme, k, style }) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      padding: `${Math.round(size * 0.38)}px ${Math.round(size * 0.9)}px`,
      borderRadius: 999 * k,
      background: theme.name === 'light' ? theme.ink : theme.card,
      color: theme.name === 'light' ? '#ffffff' : theme.ink,
      fontSize: size,
      fontWeight: 600,
      letterSpacing: '-0.02em',
      whiteSpace: 'pre',
      ...style,
    }}
  >
    {text}
  </div>
);
