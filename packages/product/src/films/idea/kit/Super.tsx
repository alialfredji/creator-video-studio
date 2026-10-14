import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, logoGradient } from '../../../theme';
import { readFrames } from '../../../lib/read';
import { INK } from './palette';

/**
 * THE SUPER: a line printed on the page. BR Sonoma 700 in ink, set like a heading in clear space, its
 * full stop the blue idea dot. Words arrive quickly (rise + ink-in), the dot pops last, then the line
 * drifts slowly while it is read, and leaves on `out`.
 *
 *   <Super text={'Here’s to\nthe creators.'} at={16} x={170} y={330} out={69} />
 *
 * Screen space: put it in Paper's `screen` slot (under the grain, so it sits on the paper).
 * Timing helpers: `superReady(text, at)` is the frame it is fully legible; hold it at least
 * `superHold(text)` frames after that (lib/read.ts; 1–2 words: at least 30).
 */
export const WORD_STAGGER = 3;
export const WORD_IN = 9;

const words = (text: string) => text.replace(/\n/g, ' ').split(/\s+/).filter(Boolean);

/** Frame the super is fully legible (last word settled, dot landed). */
export const superReady = (text: string, at: number) => at + (words(text).length - 1) * WORD_STAGGER + WORD_IN;

/** Frames a super must stay legible after it is ready (lib/read.ts; 1–2 word lines at least 30). */
export const superHold = (text: string) => Math.max(words(text).length <= 2 ? 30 : 0, readFrames(text.replace(/\n/g, ' ')));

/** Split a one-line super into two balanced lines at a space (for the big two-line setting). */
export const balance = (text: string): string => {
  const w = text.split(' ');
  if (w.length < 3) return text;
  let best = 1;
  let bestD = Infinity;
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i).join(' ').length;
    const b = w.slice(i).join(' ').length;
    const d = Math.abs(a - b) + (b < a ? 0.5 : 0);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return `${w.slice(0, best).join(' ')}\n${w.slice(best).join(' ')}`;
};

/** Approximate width of a line of the super at `size` (BR Sonoma 700, the super's tracking). */
export const superWidth = (line: string, size: number) => line.length * size * 0.53;

const TRACK = -0.038;
const LINE_H = 1.02;
const GAP = 0.24;
let ctx: CanvasRenderingContext2D | null = null;
const metricCache = new Map<string, { w: number; asc: number; desc: number }>();

/** A word's width and the font's ascent/descent at `size` (BR Sonoma 700 with the super's tracking), measured in the page. */
export const measureWord = (word: string, size: number) => {
  const key = `${size}|${word}`;
  const hit = metricCache.get(key);
  if (hit) return hit;
  const fallback = { w: word.length * size * 0.53, asc: size * 0.92, desc: size * 0.24 };
  if (typeof document === 'undefined') return fallback;
  ctx = ctx ?? document.createElement('canvas').getContext('2d');
  if (!ctx) return fallback;
  const spec = `700 ${size}px 'BR Sonoma'`;
  ctx.font = spec;
  (ctx as unknown as { letterSpacing: string }).letterSpacing = `${TRACK * size}px`;
  const m = ctx.measureText(word);
  const res = { w: m.width, asc: m.fontBoundingBoxAscent || fallback.asc, desc: m.fontBoundingBoxDescent || fallback.desc };
  if (document.fonts.check(spec)) metricCache.set(key, res);
  return res;
};

/**
 * Where a left-aligned super's full stop sits on screen (its centre and diameter) at `frame`, drift
 * included: so something can fly in and BECOME the full stop (scene 1's grid dot does). Pass the same
 * props as the <Super>.
 */
export const superStop = (p: { text: string; at: number; x: number; y: number; size?: number; drift?: [number, number] }, frame: number) => {
  const size = p.size ?? 112;
  const lines = p.text.split('\n');
  const last = lines[lines.length - 1].split(/\s+/).filter(Boolean);
  let w = 0;
  last.forEach((word, i) => {
    const body = i === last.length - 1 ? word.replace(/[.]$/, '') : word;
    w += measureWord(body, size).w + (i < last.length - 1 ? GAP * size : 0);
  });
  const { asc, desc } = measureWord('Hg', size);
  const top = p.y + (lines.length - 1) * LINE_H * size;
  const baseline = top + (LINE_H * size - (asc + desc)) / 2 + asc;
  const t = Math.max(0, frame - p.at);
  const drift = p.drift ?? [0.06, -0.2];
  const d = size * 0.2;
  return { x: p.x + w + size * 0.05 + d / 2 + drift[0] * t, y: baseline - d / 2 + drift[1] * t, d };
};

export type SuperProps = {
  text: string;
  at: number;
  x: number;
  y: number;
  size?: number;
  align?: 'left' | 'center' | 'right';
  /** frame it starts to leave (8 frames); omit to stay */
  out?: number;
  /** slow drift while held, px per frame */
  drift?: [number, number];
  color?: string;
  /** the full stop is the idea dot (true) */
  dot?: boolean;
  /**
   * the frame the full stop LANDS (something flew in and became it): before it there is no stop; at it
   * the dot appears full size with a landing squash instead of popping from nothing
   */
  stopAt?: number;
};

export const Super: React.FC<SuperProps> = ({ text, at, x, y, size = 112, align = 'left', out, drift = [0.06, -0.2], color = INK.color, dot = true, stopAt }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const lines = text.split('\n');
  const all = words(text);
  const lastLine = lines.length - 1;
  const leave = out === undefined ? 0 : Math.max(0, Math.min(1, (frame - out) / 8));
  if (leave >= 1) return null;
  const t = frame - at;
  const dx = drift[0] * t;
  const dy = drift[1] * t - leave * leave * 14;
  const landed = stopAt !== undefined;
  const sp = landed ? (frame < stopAt ? 0 : 1) : stopSpring(frame - (superReady(text, at) - 3));
  const squash = landed && frame >= stopAt ? Math.exp(-(frame - stopAt) * 0.35) * Math.cos((frame - stopAt) * 1.3) * 0.32 : 0;
  let wi = 0;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(${dx}px, ${dy}px)`,
        fontFamily: font.sans,
        fontWeight: 700,
        fontSize: size,
        lineHeight: LINE_H,
        letterSpacing: `${TRACK}em`,
        color,
        textAlign: align,
        opacity: 1 - leave,
        mixBlendMode: 'multiply',
        whiteSpace: 'pre',
      }}
    >
      {lines.map((line, li) => {
        const ws = line.split(/\s+/).filter(Boolean);
        return (
          <div key={li} style={{ display: 'flex', justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start', alignItems: 'baseline' }}>
            {ws.map((w, k) => {
              const i = wi++;
              const u = Math.max(0, Math.min(1, (frame - at - i * WORD_STAGGER) / WORD_IN));
              const e = 1 - Math.pow(1 - u, 3);
              const isLast = li === lastLine && k === ws.length - 1 && i === all.length - 1;
              const body = dot && isLast && /[.]$/.test(w) ? w.slice(0, -1) : w;
              return (
                <span key={k} style={{ display: 'inline-flex', alignItems: 'baseline', marginRight: k < ws.length - 1 ? `${GAP}em` : 0 }}>
                  <span style={{ display: 'inline-block', opacity: e, transform: `translateY(${(1 - e) * size * 0.2}px)`, filter: e < 1 ? `blur(${(1 - e) * 5}px)` : undefined }}>{body}</span>
                  {dot && isLast && body !== w ? (
                    <span
                      style={{
                        display: 'inline-block',
                        width: size * 0.2,
                        height: size * 0.2,
                        marginLeft: size * 0.05,
                        borderRadius: '50%',
                        background: logoGradient,
                        transform: `scale(${Math.max(0, sp) * (1 + squash * 0.6)}, ${Math.max(0, sp) * (1 - squash)})`,
                        transformOrigin: '50% 100%',
                        boxShadow: `0 0 ${size * 0.22}px ${size * 0.05}px rgba(86, 204, 242, ${0.32 * Math.min(1, Math.max(0, sp))})`,
                        mixBlendMode: 'normal',
                      }}
                    />
                  ) : null}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

/** The full stop's landing: a quick pop with one overshoot (0 before, ~1 after ~10 frames). */
const stopSpring = (f: number) => {
  if (f <= 0) return 0;
  const x = f / 10;
  return 1 - Math.exp(-5.2 * x) * Math.cos(9.5 * x) * (1 - x * 0.1);
};

