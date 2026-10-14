import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Img, continueRender, delayRender } from 'remotion';
import { loadMySocialFonts } from '../../../../fonts';
import { font, ms } from '../../../../theme';
import { clock } from '../../grid';
import { SAFE16, STOP_D } from '../../look';
import { linesOf } from '../../script';
import { STILLS } from '../../stills';

/**
 * The closing line and the room it is written in, shared by Next (it types itself on the wall of the dawn
 * studio) and End (the room dissolves into the house ground while the line's full stop flies off to become
 * the mark). Both scenes draw from the same camera and the same measurement, so End's first frame puts the
 * picture, every glyph and the dot exactly where Next's last frame left them.
 *
 * The line is measured in BR Sonoma once the face is in (behind delayRender, like kit/talk/mk/Turn.tsx):
 * each glyph's left and right edge, row by row, and the baseline. Words are then placed at their measured
 * x, so nothing can shift while the line types, and the caret and the dot are positioned from numbers.
 */

/** "Here’s to what you make next." from script.ts. */
export const NEXT_LINE = (() => {
  const lines = linesOf('next');
  if (lines.length !== 1 || !lines[0].text.endsWith('.')) throw new Error('close/line: expected one "next" line ending in a full stop');
  return lines[0];
})();

/** The line without its full stop (the stop is the blue dot), one entry per character. */
export const GLYPHS = [...NEXT_LINE.text.slice(0, -1)];

/** Words as [first, last] glyph indexes. */
const WORDS: Array<[number, number]> = (() => {
  const out: Array<[number, number]> = [];
  GLYPHS.forEach((ch, i) => {
    if (ch === ' ') return;
    if (i > 0 && GLYPHS[i - 1] !== ' ') out[out.length - 1][1] = i;
    else out.push([i, i]);
  });
  return out;
})();

const NEXT = clock('next');

/* ---------------------------------------------------------------- the room */

/**
 * The dawn still (stills.ts): dawn light into a quiet studio, the window on the left, a pale wall above a
 * desk with a camera and a laptop. Cover-fit, then framed ZOOM × closer with the source point FOCUS (still px)
 * at the canvas point (FX, FY): the window's light stays at the left edge, the wall fills the upper half,
 * the desk sits below. The camera pushes in about (FX, FY), the middle of the line.
 */
const SRC = { w: 2752, h: 1536 } as const;
const COVER = Math.max(1920 / SRC.w, 1080 / SRC.h);
const ZOOM = 1.2;
const FOCUS = { x: 1333, y: 556 } as const;
/** Where the line's block is centred on the canvas, on the wall between the window and the easel. */
export const FX = 988;
export const FY = 300;
// The framed still must cover the canvas before any push (the push only scales it up about (FX, FY)).
if (FX - FOCUS.x * COVER * ZOOM > 0 || FY - FOCUS.y * COVER * ZOOM > 0 || FX + (SRC.w - FOCUS.x) * COVER * ZOOM < 1920 || FY + (SRC.h - FOCUS.y) * COVER * ZOOM < 1080) {
  throw new Error('close/line: the dawn still must cover the frame at this ZOOM and FOCUS');
}
/** Next's push-in: scale 1 → 1 + PUSH about (FX, FY) across its frames. End keeps it going while the room dissolves. */
export const PUSH = 0.08;
export const pushAt = (nextFrame: number) => 1 + (PUSH * nextFrame) / NEXT.len;
/** Next's last frame. End's frame f draws the room at pushAt(HANDOFF + f), so End's first frame is Next's last, pixel for pixel. */
export const HANDOFF = NEXT.len - 1;
/** The dawn brightens a touch across Next (exposure 1 → 1 + DAWN); End carries it on into the light. */
const DAWN = 0.05;
export const dawnExposure = (nextFrame: number) => 1 + (DAWN * nextFrame) / NEXT.len;

/** A canvas point inside the camera layer, as it lands on screen at push `s`; and back. */
export const toScreen = (x: number, y: number, s: number) => ({ x: FX + (x - FX) * s, y: FY + (y - FY) * s });
export const fromScreen = (x: number, y: number, s: number) => ({ x: FX + (x - FX) / s, y: FY + (y - FY) / s });

/** The camera: everything inside scales about the line's centre. */
export const CameraLayer: React.FC<{ s: number; children: React.ReactNode }> = ({ s, children }) => (
  <div style={{ position: 'absolute', inset: 0, transform: `scale(${s})`, transformOrigin: `${FX}px ${FY}px` }}>{children}</div>
);

/** The studio at dawn, framed. `brightness` and `blur` (px) let End resolve it into the light. */
export const Room: React.FC<{ exposure: number; blur?: number; opacity?: number }> = ({ exposure, blur = 0, opacity = 1 }) => {
  const k = COVER * ZOOM;
  return (
    <Img
      src={STILLS.dawn.src}
      style={{
        position: 'absolute',
        left: FX - FOCUS.x * k,
        top: FY - FOCUS.y * k,
        width: SRC.w * k,
        height: SRC.h * k,
        maxWidth: 'none',
        filter: blur > 0 ? `brightness(${exposure.toFixed(4)}) blur(${blur.toFixed(2)}px)` : `brightness(${exposure.toFixed(4)})`,
        opacity,
      }}
    />
  );
};

/** A soft warm lift of light behind the line, like the dawn falling on the wall; calms the plaster's texture under the type. */
export const LightLift: React.FC<{ geo: CloseGeo; o?: number }> = ({ geo, o = 1 }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse ${Math.round(geo.block.w * 0.78)}px ${Math.round(geo.block.h * 1.15)}px at ${FX}px ${FY}px, rgba(255,251,244,${(0.5 * o).toFixed(3)}) 0%, rgba(255,251,244,${(0.26 * o).toFixed(3)}) 45%, rgba(255,251,244,0) 100%)`,
    }}
  />
);

/* ------------------------------------------------------------------ type */

/** Set as look.tsx's Line sets it: BR Sonoma 700, -0.035em, line-height 1.12. */
const WEIGHT = 700;
const TRACK = -0.035;
const LH = 1.12;
/** BR Sonoma's cap height (OS/2: 700 of 1000 units) and descender (the y and g reach 214). */
export const CAP = 0.7;
export const DESC = 0.214;
/** The type size, before the push (lines are 104–118 px). Two rows, so the line fits the wall's calm stretch. */
const SIZE = 112;

/** The widest a row may be at the end of the push: the wall's calm stretch, the window to the easel, inside SAFE16. */
const MAX_ROW = 1080;

type Measured = { chars: Array<{ l: number; r: number }>; baseline: number };

/** One row of glyphs laid out as the scenes lay it out (one span per character). */
const measureRow = (glyphs: string[], size: number): Measured => {
  const box = document.createElement('div');
  box.style.cssText = [
    'position:absolute',
    'left:0',
    'top:0',
    'visibility:hidden',
    'pointer-events:none',
    'white-space:pre',
    `font-family:${font.sans}`,
    `font-weight:${WEIGHT}`,
    `font-size:${size}px`,
    `letter-spacing:${TRACK}em`,
    `line-height:${LH}`,
  ].join(';');
  const spans = glyphs.map((ch) => {
    const s = document.createElement('span');
    s.textContent = ch;
    box.appendChild(s);
    return s;
  });
  // A zero-height inline-block on the baseline: its top is the baseline.
  const base = document.createElement('span');
  base.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
  box.appendChild(base);
  document.body.appendChild(box);
  const b = box.getBoundingClientRect();
  const chars = spans.map((s) => {
    const r = s.getBoundingClientRect();
    return { l: r.left - b.left, r: r.right - b.left };
  });
  const baseline = base.getBoundingClientRect().top - b.top;
  box.remove();
  return { chars, baseline };
};

export type CloseGeo = {
  size: number;
  /** Each glyph's left and right edge and its row, on the canvas at push 1. The space at the row break sits at the start of row 2 (typing it is the carriage return). */
  chars: Array<{ l: number; r: number; row: number }>;
  words: Array<[number, number]>;
  /** Each row's line-box top and baseline (canvas px, push 1). */
  rows: Array<{ top: number; baseline: number; left: number }>;
  /** The block's size (for the light behind it). */
  block: { w: number; h: number };
  /** The full stop: its box (x, y = top-left), diameter, centre (canvas px, push 1). */
  dot: { x: number; y: number; d: number; cx: number; cy: number };
};

let cached: CloseGeo | null = null;

const geometry = (): CloseGeo => {
  if (cached) return cached;
  const size = SIZE;
  // Break the words into two rows as evenly as the measured widths allow.
  const rowText = (from: number, to: number) => GLYPHS.slice(WORDS[from][0], WORDS[to][1] + 1);
  const width = (from: number, to: number, withDot: boolean) => {
    const m = measureRow(rowText(from, to), size);
    return m.chars[m.chars.length - 1].r + (withDot ? (0.05 + STOP_D) * size : 0);
  };
  let split = 1;
  let best = Infinity;
  for (let k = 1; k < WORDS.length; k++) {
    const w = Math.max(width(0, k - 1, false), width(k, WORDS.length - 1, true));
    if (w < best) {
      best = w;
      split = k;
    }
  }
  if (best * (1 + PUSH) > MAX_ROW) throw new Error(`close/line: the widest row is ${Math.round(best)} px, over the wall's ${MAX_ROW}`);
  const rowsGlyphs = [rowText(0, split - 1), rowText(split, WORDS.length - 1)];
  const m = rowsGlyphs.map((g) => measureRow(g, size));
  const d = STOP_D * size;
  const widths = [m[0].chars[m[0].chars.length - 1].r, m[1].chars[m[1].chars.length - 1].r + 0.05 * size + d];
  const blockW = Math.max(...widths);
  const lead = LH * size;
  // Left-aligned rows, as a post is written; the block centred on (FX, FY) by its capitals.
  const left = FX - blockW / 2;
  const cap1 = FY - lead / 2;
  const baselines = [cap1 + (CAP / 2) * size, cap1 + lead + (CAP / 2) * size];
  const rows = baselines.map((bl, i) => ({ top: bl - m[i].baseline, baseline: bl, left }));
  const chars: CloseGeo['chars'] = [];
  const start2 = WORDS[split][0];
  GLYPHS.forEach((_, i) => {
    if (i < start2 - 1) chars.push({ l: left + m[0].chars[i].l, r: left + m[0].chars[i].r, row: 0 });
    else if (i === start2 - 1) chars.push({ l: left, r: left, row: 1 }); // the break: the caret returns to the margin
    else chars.push({ l: left + m[1].chars[i - start2].l, r: left + m[1].chars[i - start2].r, row: 1 });
  });
  const textR = chars[chars.length - 1].r;
  const dotX = textR + 0.05 * size;
  cached = {
    size,
    chars,
    words: WORDS,
    rows,
    block: { w: blockW, h: lead + (CAP + DESC) * size },
    dot: { x: dotX, y: baselines[1] - d, d, cx: dotX + d / 2, cy: baselines[1] - d / 2 },
  };
  const top = toScreen(left, cap1 - (CAP / 2) * size, 1 + PUSH);
  const bottom = toScreen(left + blockW, baselines[1] + DESC * size, 1 + PUSH);
  if (top.x < SAFE16.left || top.y < SAFE16.top || bottom.x > SAFE16.right || bottom.y > SAFE16.bottom) {
    throw new Error('close/line: the line must stay inside SAFE16 to the end of the push');
  }
  return cached;
};

/**
 * The advance width of `text` in BR Sonoma (px), as a span with these styles lays it out (letter-spacing
 * included). Only valid once the face is in: call it after useCloseGeometry() has returned a geometry.
 */
const widths = new Map<string, number>();
export const measureWidth = (text: string, size: number, weight: number, trackEm: number) => {
  const key = `${text}|${size}|${weight}|${trackEm}`;
  const hit = widths.get(key);
  if (hit !== undefined) return hit;
  const s = document.createElement('span');
  s.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;white-space:pre;font-family:${font.sans};font-weight:${weight};font-size:${size}px;letter-spacing:${trackEm}em`;
  s.textContent = text;
  document.body.appendChild(s);
  const w = s.getBoundingClientRect().width;
  s.remove();
  widths.set(key, w);
  return w;
};

let fontsIn = false;
const whenFontsIn = loadMySocialFonts().then(
  () => {
    fontsIn = true;
  },
  () => {
    fontsIn = true;
  },
);

/** The line's geometry, once BR Sonoma is in (null for the instant before; the frame is held until then). */
export const useCloseGeometry = (): CloseGeo | null => {
  const [geo, setGeo] = useState<CloseGeo | null>(() => (fontsIn ? geometry() : null));
  const [handle] = useState(() => (geo ? null : delayRender('Measuring the closing line in BR Sonoma')));
  useEffect(() => {
    if (geo) return undefined;
    let live = true;
    whenFontsIn.then(() => {
      if (live) setGeo(geometry());
    });
    return () => {
      live = false;
    };
  }, [geo]);
  useEffect(() => {
    if (handle !== null && geo) continueRender(handle);
  }, [handle, geo]);
  return geo;
};

/* -------------------------------------------------------------- drawing */

const glyphStyle = (size: number): React.CSSProperties => ({
  position: 'absolute',
  whiteSpace: 'pre',
  fontFamily: font.sans,
  fontWeight: WEIGHT,
  fontSize: size,
  letterSpacing: `${TRACK}em`,
  lineHeight: LH,
});

/**
 * The line's words at their measured places. The first `typed` glyphs show; the rest keep their place
 * in transparent ink. `wordStyle(w)` adds a style to word w (End dissolves them).
 */
export const CloseWords: React.FC<{
  geo: CloseGeo;
  typed?: number;
  color?: string;
  wordStyle?: (w: number) => React.CSSProperties;
}> = ({ geo, typed = GLYPHS.length, color = ms.ink, wordStyle }) => (
  <>
    {geo.words.map(([a, b], w) => (
      <div key={w} style={{ ...glyphStyle(geo.size), left: geo.chars[a].l, top: geo.rows[geo.chars[a].row].top, color, ...wordStyle?.(w) }}>
        {GLYPHS.slice(a, b + 1).map((ch, i) => (
          <span key={i} style={a + i < typed ? undefined : { color: 'transparent' }}>
            {ch}
          </span>
        ))}
      </div>
    ))}
  </>
);

/**
 * The text cursor after `k` typed glyphs (canvas px, push 1): just past the last glyph on its row (at the
 * margin after the row break), from above the ascenders to the descenders, as wide as look.tsx's Cursor.
 */
export const caretBox = (geo: CloseGeo, k: number) => {
  const c = k === 0 ? { l: geo.chars[0].l, r: geo.chars[0].l, row: 0 } : geo.chars[k - 1];
  const atMargin = k === 0 || c.r === geo.rows[c.row].left;
  const w = Math.max(4, Math.round(geo.size * 0.075));
  const baseline = geo.rows[c.row].baseline;
  return { x: (atMargin ? c.r - w : c.r) + geo.size * (atMargin ? -0.02 : 0.05), y: baseline - 0.8 * geo.size, w, h: geo.size };
};
