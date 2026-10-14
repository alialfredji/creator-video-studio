import React, { useEffect, useState } from 'react';
import { continueRender, delayRender, Easing, interpolate, useCurrentFrame } from 'remotion';
import { loadMySocialFonts } from '../../../../fonts';
import { font } from '../../../../theme';
import { NIGHT, STOP_D } from '../../look';

/**
 * The Machines scene's type, measured in BR Sonoma so the full stop's position is known exactly.
 *
 * The scene's second half turns on one dot: the full stop of "Except the one thing that matters." stays
 * where it is when its words go, and "The idea." lands around it. That only works if both lines are laid
 * out from the same point, so this lays words out itself (from canvas measurements, behind delayRender
 * until the face is in, the pattern from kit/talk/mk/Turn.tsx) instead of leaving it to flexbox.
 *
 * The spacing mirrors look.tsx's `Line` exactly: -0.035em tracking (Chrome adds it after every letter,
 * the last one too), 0.25em between words, the stop 0.05em after the last word, sitting on the baseline,
 * 1.12 line height. The arrival is Line's too: each word rises, sharpens and fades in, staggered, within
 * `arrive` frames.
 */
const clampX = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const TRACK = -0.035;
export const WORD_GAP = 0.25;
export const STOP_GAP = 0.05;
export const LH = 1.12;

/* ---------------------------------------------------------------- measuring */

let typeReady = false;
const whenTypeReady = loadMySocialFonts()
  .then(() => {
    typeReady = true;
  })
  .catch(() => {
    typeReady = true;
  });

/** Holds the frame until BR Sonoma is in, so lines are laid out in their own face. */
export const useTypeReady = () => {
  const [ready, setReady] = useState(typeReady);
  const [handle] = useState(() => (typeReady ? null : delayRender('Machines: measuring the type in BR Sonoma')));
  useEffect(() => {
    if (handle === null || ready) return undefined;
    let live = true;
    whenTypeReady.then(() => {
      if (live) setReady(true);
    });
    return () => {
      live = false;
    };
  }, [handle, ready]);
  useEffect(() => {
    if (handle !== null && ready) continueRender(handle);
  }, [handle, ready]);
  return ready;
};

const PX = 200;
let pen: CanvasRenderingContext2D | null = null;
const measure = (s: string): TextMetrics | null => {
  if (typeof document === 'undefined') return null;
  if (!pen) pen = document.createElement('canvas').getContext('2d');
  if (!pen) return null;
  pen.font = `700 ${PX}px ${font.sans}`;
  (pen as CanvasRenderingContext2D & { fontKerning?: string }).fontKerning = 'normal';
  return pen.measureText(s);
};

/** BR Sonoma Bold's own vertical metrics (upm 1000), the fallback for the one render before the face is in. */
const FALLBACK = { asc: 0.974, desc: 0.234 };

const metrics = (ready: boolean) => {
  const H = ready ? measure('H') : null;
  const asc = H && H.fontBoundingBoxAscent ? H.fontBoundingBoxAscent / PX : FALLBACK.asc;
  const desc = H && H.fontBoundingBoxDescent ? H.fontBoundingBoxDescent / PX : FALLBACK.desc;
  // Where the baseline sits inside a 1.12em line box (CSS: half the leading above the ascent).
  return { asc, desc, baseline: (LH - (asc + desc)) / 2 + asc };
};

/** A word's advance in em, untracked. */
const advance = (w: string, ready: boolean) => {
  const m = ready ? measure(w) : null;
  return m ? m.width / PX : w.length * 0.53;
};

/* ---------------------------------------------------------------- layout */

export type Word = { text: string; left: number; baseline: number; index: number };
export type Layout = {
  size: number;
  words: Word[];
  /** The full stop (the idea): centre x, the baseline it sits on, its diameter. Null when the line keeps its own period. */
  stop: { x: number; baseline: number; d: number } | null;
  /** Ink-ish bounds of the block (line boxes), canvas px, for layout checks. */
  box: { left: number; right: number; top: number; bottom: number };
};

/**
 * Splits a line into two rows at a space, never retyping it: the closest balance (by measured width)
 * among the splits whose top row is the longer one, the shape a centred pair reads best in
 * ("Except the one thing" / "that matters.", not "Except the one" / "thing that matters.").
 */
export const balance = (text: string, count: number, ready: boolean): string[] => {
  const words = text.split(' ');
  if (count <= 1 || words.length < 2) return [text];
  if (count !== 2) throw new Error('balance: only one or two rows');
  let best = [text];
  let score = Infinity;
  for (let k = 1; k < words.length; k++) {
    const a = words.slice(0, k).join(' ');
    const b = words.slice(k).join(' ');
    const wa = advance(a, ready);
    const wb = advance(b, ready);
    const s = Math.abs(wa - wb) + (wb > wa ? 100 : 0);
    if (s < score) {
      score = s;
      best = [a, b];
    }
  }
  return best;
};

type RowM = { words: string[]; advs: number[]; width: number };

const rowMeasure = (row: string, withStop: boolean, stopD: number, ready: boolean): RowM => {
  const words = row.split(' ');
  const advs = words.map((w) => advance(w, ready) + [...w].length * TRACK);
  const width = advs.reduce((n, a) => n + a, 0) + (words.length - 1) * WORD_GAP + (withStop ? STOP_GAP + stopD : 0);
  return { words, advs, width };
};

/**
 * Lays rows out on a common centre axis.
 * - `at: { kind: 'centre', x, y }`: the block is centred on (x, y) (canvas px).
 * - `at: { kind: 'stop', x, baseline }`: the last row's full stop is centred on x and sits on `baseline`.
 * `stopD` is the full stop's diameter in em (look.tsx's STOP_D by default); `stop: false` keeps the text's own period.
 */
export const layOut = (
  rows: string[],
  size: number,
  at: { kind: 'centre'; x: number; y: number } | { kind: 'stop'; x: number; baseline: number },
  ready: boolean,
  opts: { stop?: boolean; stopD?: number } = {},
): Layout => {
  const withStop = (opts.stop ?? true) && rows[rows.length - 1].endsWith('.');
  const stopD = opts.stopD ?? STOP_D;
  const texts = rows.map((r, i) => (i === rows.length - 1 && withStop ? r.slice(0, -1) : r));
  const ms = texts.map((r, i) => rowMeasure(r, i === rows.length - 1 && withStop, stopD, ready));
  const { baseline: bl } = metrics(ready);
  const last = ms.length - 1;
  const lineH = LH * size;

  let axis: number;
  let firstBaseline: number;
  if (at.kind === 'centre') {
    axis = at.x;
    firstBaseline = at.y - (ms.length * lineH) / 2 + bl * size;
  } else {
    const lastLeft = at.x - (stopD / 2) * size - (ms[last].width - stopD) * size;
    axis = lastLeft + (ms[last].width * size) / 2;
    firstBaseline = at.baseline - last * lineH;
  }

  const words: Word[] = [];
  let index = 0;
  let stop: Layout['stop'] = null;
  ms.forEach((m, r) => {
    const baseline = firstBaseline + r * lineH;
    let x = axis - (m.width * size) / 2;
    m.words.forEach((w, k) => {
      words.push({ text: w, left: x, baseline, index: index++ });
      x += m.advs[k] * size + (k < m.words.length - 1 ? WORD_GAP * size : 0);
    });
    if (r === last && withStop) stop = { x: x + STOP_GAP * size + (stopD * size) / 2, baseline, d: stopD * size };
  });
  const widest = Math.max(...ms.map((m) => m.width)) * size;
  return {
    size,
    words,
    stop,
    box: { left: axis - widest / 2, right: axis + widest / 2, top: firstBaseline - bl * size, bottom: firstBaseline - bl * size + ms.length * lineH },
  };
};

/* ---------------------------------------------------------------- rendering */

/**
 * A laid-out line's words (no full stop: the scene draws the idea itself). It lands at `at` within
 * `arrive` frames like look.tsx's Line, and keeps a slow push of `push` over `hold` frames about
 * `origin` (canvas px; the stop for the lines that hand over to the idea). `hits` are downbeats the line
 * punches in on (a 3% kick that settles within the beat). The words are gone from frame `out` (a cut, or
 * a fade over the `outLen` frames before it).
 */
export const Words: React.FC<{
  L: Layout;
  at: number;
  arrive?: number;
  push?: number;
  hold?: number;
  origin?: { x: number; y: number };
  out?: number;
  outLen?: number;
  hits?: readonly number[];
  color?: string;
  ready: boolean;
}> = ({ L, at, arrive = 6, push = 0.035, hold = 90, origin, out, outLen = 0, hits = [], color = NIGHT.ink, ready }) => {
  const frame = useCurrentFrame();
  const { baseline: bl } = metrics(ready);
  const total = L.words.length;
  const stagger = total > 1 ? Math.min(1.5, Math.max(0, arrive - 4) / (total - 1)) : 0;
  const dur = Math.max(3, arrive - stagger * (total - 1));
  const kick = hits.reduce((n, h) => n + (frame < h ? 0 : frame < h + 1 ? (frame - h + 1) * 0.5 : Math.exp(-(frame - h - 1) / 4)), 0);
  const scale = (1 + interpolate(frame, [at, at + hold], [0, push], clampX)) * (1 + 0.03 * kick);
  const leave =
    out === undefined ? 1 : outLen <= 0 ? (frame < out ? 1 : 0) : interpolate(frame, [out - outLen, out], [1, 0], { ...clampX, easing: Easing.in(Easing.quad) });
  if (leave <= 0) return null;
  const o = origin ?? { x: (L.box.left + L.box.right) / 2, y: (L.box.top + L.box.bottom) / 2 };
  return (
    <div style={{ position: 'absolute', inset: 0, transformOrigin: `${o.x}px ${o.y}px`, transform: `scale(${scale})`, opacity: leave }}>
      {L.words.map((w) => {
        const p = interpolate(frame, [at + w.index * stagger, at + w.index * stagger + dur], [0, 1], { ...clampX, easing: Easing.out(Easing.cubic) });
        return (
          <div
            key={w.index}
            style={{
              position: 'absolute',
              left: w.left,
              top: w.baseline - bl * L.size,
              height: LH * L.size,
              fontFamily: font.sans,
              fontWeight: 700,
              fontSize: L.size,
              lineHeight: LH,
              letterSpacing: `${TRACK}em`,
              fontKerning: 'normal',
              whiteSpace: 'pre',
              color,
              opacity: p,
              translate: `0px ${(1 - p) * 0.2}em`,
              filter: p < 1 ? `blur(${((1 - p) * 10).toFixed(2)}px)` : undefined,
            }}
          >
            {w.text}
          </div>
        );
      })}
    </div>
  );
};
