import React from 'react';
import { Easing, interpolate } from 'remotion';
import { font } from '../../../../theme';
import { NIGHT, STOP_D } from '../../look';
import { baselineEm } from '../toast/kit';
import { STOP_GAP, TRACKING, WORD_GAP, rowEm } from './measure';

const clampX = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const LH = 1.12;

/**
 * A super in one row, anchored on its full stop. The row is centred on `x` by BR Sonoma's own metrics
 * (measure.ts), but it is placed by its right edge, so the dot slot sits exactly where `superDot` says,
 * whatever the browser's rounding: a dot can fly in and land on it to the pixel. Scale (push-ins and
 * punches) happens about the dot (`origin: 'dot'`) or about the row's cap-height centre (`'centre'`).
 *
 * The words land like look.tsx's Line (rise, sharpen, fade in within `arrive` frames, starting 2 frames
 * before `at`), unless `wordStyle` takes over.
 */
export type SuperProps = {
  text: string;
  size: number;
  /** The row's centre x and its baseline y, canvas px. */
  x: number;
  baseline: number;
  /** Frame (local) the words land on, and how long they take. */
  at?: number;
  arrive?: number;
  frame: number;
  /** What sits in the full stop's slot (diameter d, its bottom on the baseline). Nothing = no stop drawn. */
  dot?: (d: number) => React.ReactNode;
  scale?: number;
  origin?: 'dot' | 'centre';
  ink?: string;
  wordStyle?: (i: number, frame: number) => React.CSSProperties | undefined;
};

/** Words of a line, and whether it ends on a full stop (drawn as the dot slot, never as a glyph). */
const parse = (text: string) => {
  const words = text.split(' ');
  return { words, stop: text.endsWith('.') };
};

/** The dot slot's centre and diameter for a super laid out at (x, baseline). */
export const superDot = (text: string, size: number, x: number, baseline: number) => {
  const { words, stop } = parse(text);
  const d = size * STOP_D;
  const right = x + (rowEm(words, STOP_D, stop) * size) / 2;
  return { x: right - d / 2, y: baseline - d / 2, d };
};

/** The row's left and right edges and its cap top, for placing what sits around it. */
export const superBox = (text: string, size: number, x: number, baseline: number) => {
  const { words, stop } = parse(text);
  const w = rowEm(words, STOP_D, stop) * size;
  return { left: x - w / 2, right: x + w / 2, capTop: baseline - 0.7 * size, descent: baseline + 0.234 * size, width: w };
};

export const Super: React.FC<SuperProps> = ({
  text,
  size,
  x,
  baseline,
  at = 0,
  arrive = 6,
  frame,
  dot,
  scale = 1,
  origin = 'dot',
  ink = NIGHT.ink,
  wordStyle,
}) => {
  const { words, stop } = parse(text);
  const d = size * STOP_D;
  const right = x + (rowEm(words, STOP_D, stop) * size) / 2;
  const by = baselineEm(LH) * size;
  const top = baseline - by;
  const total = words.length;
  const stagger = total > 1 ? Math.min(1.5, Math.max(0, arrive - 4) / (total - 1)) : 0;
  const dur = Math.max(3, arrive - stagger * (total - 1));
  const t0 = at - 2;
  const ox = origin === 'dot' ? `calc(100% - ${d / 2}px)` : '50%';
  const oy = origin === 'dot' ? by - d / 2 : by - 0.35 * size;
  return (
    <div
      style={{
        position: 'absolute',
        left: right,
        top,
        width: 'max-content',
        transformOrigin: `${ox} ${oy}px`,
        transform: `translateX(-100%) scale(${scale})`,
        display: 'flex',
        alignItems: 'baseline',
        fontFamily: font.sans,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: `${TRACKING}em`,
        lineHeight: LH,
        color: ink,
        whiteSpace: 'pre',
      }}
    >
      {words.map((w, i) => {
        const word = i === total - 1 && stop ? w.slice(0, -1) : w;
        const custom = wordStyle?.(i, frame);
        let style: React.CSSProperties;
        if (custom) style = custom;
        else {
          const p = interpolate(frame, [t0 + i * stagger, t0 + i * stagger + dur], [0, 1], { ...clampX, easing: Easing.out(Easing.cubic) });
          style = { opacity: p, translate: `0px ${(1 - p) * 0.2}em`, filter: p < 1 ? `blur(${((1 - p) * 10).toFixed(2)}px)` : undefined };
        }
        return (
          <span key={i} style={{ display: 'inline-block', marginRight: i < total - 1 ? `${WORD_GAP}em` : 0, ...style }}>
            {word}
          </span>
        );
      })}
      {stop ? <div style={{ position: 'relative', width: d, height: d, marginLeft: `${STOP_GAP}em`, flexShrink: 0 }}>{dot?.(d)}</div> : null}
    </div>
  );
};
