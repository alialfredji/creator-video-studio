import React from 'react';
import { AbsoluteFill, Easing, interpolate, interpolateColors, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { readFrames } from '../../../lib/read';
import { Dot } from '../../../lib/Logo';
import { ms } from '../../../theme';
import { BOX, Bloom, Camera, LightSweep, Odometer, Stage, card, clamp, keys, springs } from '../../../kit/talk/mk/common';
import { ANALYTICS, UI, WORDS } from './data';

/**
 * Analytics — "Every click, and whether the app opened." (150 frames, 5 s). Cut 2's tracking beat
 * had no chart ("that's cheap"); this one is the Smart Links panel as the web app draws it
 * (services/webapp/connect/app/pages/DashboardPage/components/SmartLinksPanel: the Section card,
 * the Segmented window chips, the clicks total over "clicks · last 7 days", the TrendChart area
 * line, the two signals), a dashboard being used, in the house light look.
 *
 * Frame 0 is already the use: a pointer pressing "7 days" on the window chips. The click (frame 1)
 * slides the blue pill from "48 hours" to "7 days"; the total's reels (one house Odometer per
 * digit, all already spinning on frame 0, locking left to right; ticks thinning as they slow)
 * land on 48,291 with a tick, and the TrendChart line draws across the seven days, its soft fill
 * following the head, a rise swelling under it. The line reaches its last day on frame 62: the
 * end dot lands, a ring, a light sweep across the card (the one sweep in this scene), a bloom
 * behind the point. The card extends to make room as the line lands,
 * the divider draws, and the two signals pop in, as the product labels them: "62% came from
 * in-app browsers", then "91% opened the app".
 *
 * The headline is kinetic in two halves: "Every click, and" rises at the top as the count starts;
 * "whether the app opened." lands with the second signal, its gradient full stop last. The whole
 * line is legible from frame 76 and holds its full budget (readFrames = 74 frames) to the cut.
 *
 * Camera: a slow push on the dashboard while it works (origin the card's top edge, so nothing
 * climbs into the headline), eased back out as the card extends, then a breath of push through the
 * hold; the Stage drifts under it. Every figure is a prop (ANALYTICS by default), so the
 * coordinator can swap in Mustafa's real dashboard figures without touching the layout.
 *
 * Truth: words from data.ts (WORDS.tracked), the product's own labels (UI.app), figures from
 * ANALYTICS (illustrative until replaced). The y-axis ticks are computed from the series the way
 * the product's chart (recharts) scales its axis, and labelled with the product's formatCount
 * ("2.5k"); the x-axis shows seven tick marks and no dates, because data.ts has none (`days`
 * takes them). ILLUSTRATIVE: the pointer and the "48 hours" → "7 days" switch are staged use.
 *
 * Sound: a tap on the click, ticks on the count (thinning), a rise under the line, a tick on the
 * lock, a soft swish on the sweep, two pops on the signals. Nothing tonal is synthesized.
 */

/* ------------------------------------------------------------- timeline */

export const LEN = 150;
/** The pointer clicks "7 days". */
const CLICK = 1;
/** The total's reels are already spinning on frame 0 (they started before the cut) and lock on the figure, left to right. */
const ROLL: readonly [number, number] = [-8, 30];
/** Frames between one reel locking and the next. */
const LOCK_STEP = 3;
/** The line draws across the seven days. */
const LINE: readonly [number, number] = [10, 62];
/** The light sweeps the card as the line completes. */
const SWEEP = LINE[1];
/** The card starts extending for the signals as the line reaches its last day. */
const EXTEND = LINE[1] - 2;
/** A headline line rises over this many frames. */
const RISE = 12;
/** The second half of the headline lands so the whole line holds its full reading budget to the cut. */
const H2 = LEN - RISE - readFrames(WORDS.tracked);
/** The two halves of the headline rise: with the count, and with the second signal. */
const HEAD: readonly [number, number] = [4, H2];
/** The signals land: the in-app share, then the app-open rate (with the headline's second line). */
const SIGNALS: readonly [number, number] = [H2 + 4, H2 + RISE];
/** The gradient full stop, the last accent. */
const STOP = H2 + 8;
/** Frames the whole headline is up and legible before the cut. */
export const LEGIBLE = LEN - (HEAD[1] + RISE);
/** Its moments, for fitting it to a voice-over (lib/Warp). */
export const SYNC = { click: CLICK, roll: ROLL, line: LINE, sweep: SWEEP, extend: EXTEND, headline: HEAD, signals: SIGNALS, stop: STOP, legible: HEAD[1] + RISE } as const;

if (LEGIBLE < readFrames(WORDS.tracked)) throw new Error(`Analytics: the headline is legible for ${LEGIBLE} frames, its budget is ${readFrames(WORDS.tracked)}`);
if (SIGNALS[1] + 18 > LEN) throw new Error('Analytics: the second signal lands too late for LEN');

/* ---------------------------------------------------------- geometry (safe-box px) */

/** The product's Section as a house card, bleeding 24 px past the safe box on each side; its text stays inside. */
const CARD = { left: -24, width: 988, top: 200, pad: 48, radius: 30 } as const;
const INNER = CARD.width - 2 * CARD.pad; // 892
/** The Segmented window chips (the product's: white capsule, hairline, the active one a solid blue pill). */
const CHIP = { top: 48, font: 40, padX: 22, padY: 8, gap: 4, trackPad: 6, border: 1.5 } as const;
const CHIP_H = Math.round(CHIP.font * 1.2 + 2 * CHIP.padY); // 64
const TRACK_H = CHIP_H + 2 * CHIP.trackPad + 2 * CHIP.border; // 79
/** The StatsValue and StatsLabel. */
const VALUE = { top: CHIP.top + TRACK_H + 26, size: 112 } as const;
const LABEL = { top: VALUE.top + VALUE.size + 8, size: 40 } as const;
/** The TrendChart box (recharts margin top 8, right 8; the y axis 40 px wide on the page). */
const CHART = { top: LABEL.top + Math.round(LABEL.size * 1.2) + 24, h: 284, axisW: 84, marginTop: 8, marginRight: 8, tickH: 10, labelsH: 36 } as const;
const PLOT = { x0: CHART.axisW, x1: INNER - CHART.marginRight, y0: CHART.marginTop, y1: CHART.h - 2 } as const;
const CHART_BOTTOM = CHART.top + CHART.h + CHART.labelsH;
/** The SignalRow: a soft divider, then two signals side by side. */
const DIVIDER = CHART_BOTTOM + 24;
const SIGNAL = { top: DIVIDER + 26, valueSize: 96, labelSize: 40, gap: 40 } as const;
const COL_W = (INNER - SIGNAL.gap) / 2;
const SIGNAL_H = SIGNAL.valueSize + 8 + 2 * Math.round(SIGNAL.labelSize * 1.2);
/** The card before and after the signals section exists. */
const CARD_H_SHORT = CHART_BOTTOM + CARD.pad;
const CARD_H_FULL = SIGNAL.top + SIGNAL_H + CARD.pad;
if (CARD.top + CARD_H_FULL > BOX.height) throw new Error(`Analytics: the card runs ${CARD.top + CARD_H_FULL - BOX.height}px past the safe box`);

/** The product's chart colours (connect theme): primary, hairline, the soft gridline. */
const BLUE = '#2772FF';
const HAIRLINE = '#E0E0E0';
const GRID = '#F0F0F0';
const DIVIDER_SOFT = '#F0F0F0';

/* ----------------------------------------------------------------- helpers */

const outC = Easing.out(Easing.cubic);
/** The line's draw: a quick start, a long settle into the last day (the rise swells under it). */
const DRAW = Easing.bezier(0.42, 0, 0.18, 1);
/** A quick rise to 1 over `up` frames, then a fall over `down`: a lock's punch. */
const bump = (x: number, up = 2, down = 10) => (x <= 0 ? 0 : x < up ? x / up : Math.max(0, 1 - (x - up) / down) ** 2);

/** Two balanced lines (or the lines given with "\n"). */
const balance = (text: string): string[] => {
  if (text.includes('\n')) return text.split('\n');
  const words = text.split(' ');
  if (words.length < 2) return [text];
  let best: string[] = [text];
  let bestW = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const w = Math.max(a.length, b.length);
    if (w < bestW) {
      bestW = w;
      best = [a, b];
    }
  }
  return best;
};

/** Headline size: 84 px, shrunk so the longest line fits the safe width (BR Sonoma 700 at −0.045em ≈ 0.54 em a character). */
const headSize = (lines: string[]) => Math.min(84, BOX.width / (Math.max(...lines.map((l) => l.length)) * 0.54 + 0.5));

/** The product's formatCount (lib/format.js): 2500 → "2.5k", 10000 → "10k". */
const formatCount = (n: number) => (n < 1000 ? String(n) : n < 1e6 ? `${(n / 1000).toFixed(n < 10_000 ? 1 : 0)}k` : `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)}M`);

/** Five "nice" y ticks from 0 past the series' top, the way recharts scales the product's axis (step 1 / 2 / 2.5 / 5 × 10^k). */
const niceTicks = (max: number, count = 5) => {
  if (!(max > 0)) return Array.from({ length: count }, (_, i) => i);
  const raw = max / (count - 1);
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s * (count - 1) >= max) ?? 10 * pow;
  return Array.from({ length: count }, (_, i) => i * step);
};

/** Ticks while the reels spin, thinning out as they slow. */
const ticksFor = (roll: number, lock: number, n = 9) => {
  const out: number[] = [];
  for (let k = 0; k < n; k++) {
    const t = Math.round(roll + Math.pow(k / n, 1.6) * (lock - 1 - roll));
    if (!out.includes(t)) out.push(t);
  }
  return out;
};

/* ------------------------------------------------- the TrendChart's curve */

type Pt = readonly [number, number];

/** d3's curveMonotoneX (what recharts' type="monotone" draws): the tangent at an interior point, Fritsch–Carlson. */
const slope3 = (p0: Pt, p1: Pt, p2: Pt) => {
  const h0 = p1[0] - p0[0];
  const h1 = p2[0] - p1[0];
  const s0 = (p1[1] - p0[1]) / (h0 || 1);
  const s1 = (p2[1] - p1[1]) / (h1 || 1);
  const p = (s0 * h1 + s1 * h0) / (h0 + h1 || 1);
  return (Math.sign(s0) + Math.sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0;
};
/** The tangent at an end point, from its neighbour's. */
const slope2 = (p0: Pt, p1: Pt, t: number) => {
  const h = p1[0] - p0[0];
  return h ? ((3 * (p1[1] - p0[1])) / h - t) / 2 : t;
};
const bez = (a: Pt, b: Pt, c: Pt, d: Pt, t: number): Pt => {
  const u = 1 - t;
  return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]];
};

/** The monotone curve through `pts`, flattened to a polyline (so it can be drawn on by length). */
const curve = (pts: readonly Pt[], samples = 28): Pt[] => {
  const n = pts.length;
  if (n < 2) return [...pts];
  if (n === 2) return [pts[0], pts[1]];
  const t: number[] = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) t[i] = slope3(pts[i - 1], pts[i], pts[i + 1]);
  t[0] = slope2(pts[0], pts[1], t[1]);
  t[n - 1] = slope2(pts[n - 2], pts[n - 1], t[n - 2]);
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < n; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const dx = (x1 - x0) / 3;
    const c1: Pt = [x0 + dx, y0 + dx * t[i - 1]];
    const c2: Pt = [x1 - dx, y1 - dx * t[i]];
    for (let k = 1; k <= samples; k++) out.push(bez(pts[i - 1], c1, c2, pts[i], k / samples));
  }
  return out;
};

const polyline = (pts: readonly Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The chart's geometry for a series: axis ticks, the day points, the flattened line and its lengths. */
const chartGeom = (series: readonly number[]) => {
  const ticks = niceTicks(Math.max(0, ...series));
  const top = ticks[ticks.length - 1] || 1;
  const n = series.length;
  const yOf = (v: number) => PLOT.y1 - (v / top) * (PLOT.y1 - PLOT.y0);
  const pts: Pt[] = series.map((v, i) => [PLOT.x0 + (n > 1 ? (i / (n - 1)) * (PLOT.x1 - PLOT.x0) : 0), yOf(v)]);
  const line = curve(pts);
  const cum = [0];
  for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const total = cum[cum.length - 1];
  const at = (len: number): Pt => {
    const L = Math.max(0, Math.min(total, len));
    let i = 1;
    while (i < line.length - 1 && cum[i] < L) i++;
    const k = (L - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
    return [lerp(line[i - 1][0], line[i][0], k), lerp(line[i - 1][1], line[i][1], k)];
  };
  const span = (l0: number, l1: number): Pt[] => [at(l0), ...line.filter((_, i) => cum[i] > l0 && cum[i] < l1), at(l1)];
  return { ticks, top, pts, line, total, yOf, span };
};

/* ---------------------------------------------------------------- headline */

/** Two lines rising out of their line boxes at the top of the safe box, each on its own frame; the full stop (the mark's dot) pops last. */
const Headline: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = balance(text);
  const size = headSize(lines);
  const lh = size * 1.18;
  const last = lines.length - 1;
  const stop = lines[last].endsWith('.');
  const dot = f < STOP ? 0 : spring({ frame: f - STOP, fps, config: springs.dot, durationInFrames: 16 });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0 }}>
      {lines.map((line, i) => {
        const at = HEAD[Math.min(i, HEAD.length - 1)];
        const p = f < at ? 0 : spring({ frame: f - at, fps, config: springs.settle, durationInFrames: RISE });
        const words = i === last && stop ? line.slice(0, -1) : line;
        return (
          <div key={i} style={{ height: lh, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', translate: `0 ${((1 - p) * lh).toFixed(2)}px`, fontSize: size, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.18, whiteSpace: 'pre', color: ms.ink }}>
              {words}
              {i === last && stop ? <Dot size={size * 0.2} style={{ marginLeft: size * 0.06, scale: String(Math.max(0, dot)), opacity: Math.min(1, dot * 1.5) }} /> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* --------------------------------------------------------------- the chips */

/** A chip's width: BR Sonoma 600 runs about 0.56 em a character at this size, plus the product's padding. */
const chipW = (label: string) => Math.round(label.length * 0.56 * CHIP.font + 2 * CHIP.padX);
const chipRects = (windows: readonly string[]) => {
  let x = CHIP.trackPad + CHIP.border;
  return windows.map((w) => {
    const r = { x, w: chipW(w) };
    x += r.w + CHIP.gap;
    return r;
  });
};
/** Where the pill sits, as a fraction from the window it leaves to the one clicked. */
const useSlide = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f < CLICK ? 0 : spring({ frame: f - CLICK, fps, config: springs.settle, durationInFrames: 10 });
};

/** The product's Segmented control: the capsule, the labels, the blue pill sliding from `from` to `active` on the click. */
const Chips: React.FC<{ windows: readonly string[]; from: number; active: number }> = ({ windows, from, active }) => {
  const slide = useSlide();
  const rects = chipRects(windows);
  const trackW = rects[rects.length - 1].x + rects[rects.length - 1].w + CHIP.trackPad + CHIP.border;
  const a = rects[from];
  const b = rects[active];
  const px = lerp(a.x, b.x, slide);
  const pw = lerp(a.w, b.w, slide);
  return (
    <div style={{ position: 'absolute', left: CARD.pad, top: CHIP.top, width: trackW, height: TRACK_H, boxSizing: 'border-box', borderRadius: 999, border: `${CHIP.border}px solid ${HAIRLINE}`, background: ms.white }}>
      <div style={{ position: 'absolute', left: px, top: CHIP.trackPad, width: pw, height: CHIP_H, borderRadius: 999, background: BLUE }} />
      {windows.map((w, i) => {
        const on = i === active ? slide : i === from ? 1 - slide : 0;
        return (
          <div
            key={w}
            style={{
              position: 'absolute',
              left: rects[i].x,
              top: CHIP.trackPad,
              width: rects[i].w,
              height: CHIP_H,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: CHIP.font,
              fontWeight: 600,
              letterSpacing: '-0.022em',
              lineHeight: 1.2,
              whiteSpace: 'nowrap',
              color: interpolateColors(on, [0, 1], [ms.ink2, ms.white]),
            }}
          >
            {w}
          </div>
        );
      })}
    </div>
  );
};

/** A pointer, tip at its origin: already on the chip, presses on the click, then gets out of the way. ILLUSTRATIVE. */
const Pointer: React.FC<{ windows: readonly string[]; active: number }> = ({ windows, active }) => {
  const f = useCurrentFrame();
  const r = chipRects(windows)[active];
  const tip = { x: CARD.left + CARD.pad + r.x + r.w / 2 + 12, y: CARD.top + CHIP.top + CHIP.trackPad + CHIP.border + CHIP_H / 2 + 8 };
  const u = interpolate(f, [CLICK + 3, CLICK + 14], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const press = interpolate(f, [CLICK - 1, CLICK, CLICK + 4], [0.86, 0.86, 1], clamp);
  const o = 1 - u;
  if (o <= 0) return null;
  const x = tip.x + 120 * u;
  const y = tip.y + 96 * u - Math.sin(Math.PI * u) * 26;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: 0, height: 0, opacity: o }}>
      <svg width={52} height={76} viewBox="0 0 22 32" style={{ position: 'absolute', left: -3.5, top: -3.5, overflow: 'visible', scale: String(press), transformOrigin: '3.5px 3.5px', filter: 'drop-shadow(0 6px 12px rgba(29,29,31,0.35))' }}>
        <path d="M1.5 1.5 L1.5 24.6 L7.3 19.4 L11 28.3 L14.7 26.8 L11 18.1 L18.5 18.1 Z" fill={ms.ink} stroke={ms.white} strokeWidth={1.7} strokeLinejoin="round" />
      </svg>
    </div>
  );
};

/* ---------------------------------------------------------------- the total */

/** The reel window: digits in transit fade at its top and bottom; settled glyphs are untouched. */
const REEL_MASK = 'linear-gradient(to bottom, transparent 0%, #000 15%, #000 89%, transparent 100%)';

/**
 * The figure's reels: one house Odometer per digit, each with its own clock, so every reel is in
 * motion on frame 0 (a single Odometer staggers its digits from zero, which read as "00,000" for
 * the first frames) and they lock left to right, the last one on ROLL[1]. Non-digits stay put.
 */
const Reels: React.FC<{ text: string; style: React.CSSProperties }> = ({ text, style }) => {
  const f = useCurrentFrame();
  const chars = [...text];
  const count = chars.filter((c) => /\d/.test(c)).length;
  let order = 0;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'baseline', fontVariantNumeric: 'tabular-nums', ...style }}>
      {chars.map((c, i) => {
        if (!/\d/.test(c)) return <span key={i}>{c}</span>;
        const lock = ROLL[1] - (count - 1 - order++) * LOCK_STEP;
        // a one-digit Odometer locks at p = 0.6
        const p = interpolate(f, [ROLL[0], lock], [0, 0.6], clamp);
        return <Odometer key={i} text={c} p={p} />;
      })}
    </span>
  );
};

/** The StatsValue rolling on its reels (landing exactly on the figure), and the StatsLabel under it. */
const Total: React.FC<{ text: string; label: string }> = ({ text, label }) => {
  const f = useCurrentFrame();
  const punch = 1 + 0.035 * bump(f - ROLL[1], 2, 10);
  return (
    <>
      <div style={{ position: 'absolute', left: CARD.pad, top: VALUE.top, height: VALUE.size, scale: String(punch), transformOrigin: '0% 100%', WebkitMaskImage: REEL_MASK, maskImage: REEL_MASK }}>
        <Reels text={text} style={{ fontSize: VALUE.size, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1, color: ms.ink }} />
      </div>
      <div style={{ position: 'absolute', left: CARD.pad, top: LABEL.top, fontSize: LABEL.size, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.2, whiteSpace: 'nowrap', color: ms.ink2 }}>{label}</div>
    </>
  );
};

/* ---------------------------------------------------------------- the chart */

/**
 * The product's TrendChart: faint horizontal gridlines at the axis ticks, formatCount labels on the
 * y axis, a hairline x axis with a tick per day, the monotone line in brand blue over a flat 8%
 * fill. The line draws on by length; the fill follows its head; a light head leads it; the end dot
 * lands with a ring.
 */
const Chart: React.FC<{ series: readonly number[]; days?: readonly string[] }> = ({ series, days }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = chartGeom(series);
  const drawn = interpolate(f, LINE, [0, 1], { ...clamp, easing: DRAW });
  const end = f < LINE[1] ? 0 : spring({ frame: f - LINE[1], fps, config: springs.dot, durationInFrames: 14 });
  const ring = interpolate(f, [LINE[1], LINE[1] + 16], [0, 1], clamp);
  const len = g.total * drawn;
  const shown = g.span(0, len);
  const tip = shown[shown.length - 1];
  const head = g.span(Math.max(0, len - 150), len);
  const uid = `al-an-${f}`;
  const axisY = PLOT.y1;
  const last = g.line[g.line.length - 1];
  return (
    <svg width={INNER} height={CHART.h + CHART.labelsH} viewBox={`0 0 ${INNER} ${CHART.h + CHART.labelsH}`} style={{ position: 'absolute', left: CARD.pad, top: CHART.top, overflow: 'visible' }}>
      <defs>
        <linearGradient id={`${uid}-head`} gradientUnits="userSpaceOnUse" x1={head[0][0]} y1={head[0][1]} x2={tip[0]} y2={tip[1]}>
          <stop offset={0} stopColor={ms.logo.a} stopOpacity={0} />
          <stop offset={1} stopColor={ms.logo.a} stopOpacity={0.95} />
        </linearGradient>
        <clipPath id={`${uid}-clip`}>
          <rect x={PLOT.x0 - 2} y={-4} width={Math.max(0, tip[0] - PLOT.x0 + 2)} height={CHART.h + 4} />
        </clipPath>
      </defs>
      {/* the grid and the y axis, as the product draws them */}
      {g.ticks.map((t, i) => {
        const y = g.yOf(t);
        return (
          <g key={t}>
            <line x1={PLOT.x0} x2={PLOT.x1} y1={y} y2={y} stroke={i === 0 ? HAIRLINE : GRID} strokeWidth={1.5} />
            <text x={PLOT.x0 - 16} y={y} dominantBaseline="central" textAnchor="end" fontSize={34} fontWeight={500} letterSpacing="-0.01em" fill={ms.grey}>
              {formatCount(t)}
            </text>
          </g>
        );
      })}
      {g.pts.map(([x], i) => (
        <line key={i} x1={x} x2={x} y1={axisY} y2={axisY + CHART.tickH} stroke={HAIRLINE} strokeWidth={1.5} />
      ))}
      {days
        ? days.slice(0, g.pts.length).map((d, i) => (
            <text key={i} x={g.pts[i][0]} y={axisY + CHART.tickH + 30} textAnchor="middle" fontSize={32} fontWeight={500} fill={ms.grey}>
              {d}
            </text>
          ))
        : null}
      {/* the area under the line, revealed with the head */}
      {drawn > 0 ? <path d={`${polyline(g.line)} L${last[0].toFixed(1)},${axisY} L${g.line[0][0].toFixed(1)},${axisY} Z`} fill={BLUE} fillOpacity={0.08} clipPath={`url(#${uid}-clip)`} /> : null}
      {drawn > 0 ? <path d={polyline(shown)} fill="none" stroke={BLUE} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /> : null}
      {drawn > 0 && drawn < 1 ? (
        <>
          <path d={polyline(head)} fill="none" stroke={`url(#${uid}-head)`} strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={tip[0]} cy={tip[1]} r={20} fill={ms.logo.a} fillOpacity={0.22} />
          <circle cx={tip[0]} cy={tip[1]} r={7} fill={ms.logo.a} />
        </>
      ) : null}
      {end > 0 ? <circle cx={tip[0]} cy={tip[1]} r={9 * Math.min(1.25, end)} fill={BLUE} stroke={ms.white} strokeWidth={4} /> : null}
      {ring > 0 && ring < 1 ? <circle cx={tip[0]} cy={tip[1]} r={12 + 54 * outC(ring)} fill="none" stroke={BLUE} strokeWidth={4 - 3 * ring} opacity={0.8 * Math.pow(1 - ring, 1.3)} /> : null}
    </svg>
  );
};

/* -------------------------------------------------------------- the signals */

type SignalItem = { value: string; label: string };

/** The SignalRow: the soft divider drawing, then each signal popping in: the figure over the product's label. */
const Signals: React.FC<{ items: readonly [SignalItem, SignalItem] }> = ({ items }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rule = f < EXTEND + 2 ? 0 : spring({ frame: f - EXTEND - 2, fps, config: springs.settle, durationInFrames: 12 });
  return (
    <>
      <div style={{ position: 'absolute', left: CARD.pad, width: INNER, top: DIVIDER, height: 2, background: DIVIDER_SOFT, scale: `${rule} 1`, transformOrigin: '0% 50%' }} />
      {items.map((s, i) => {
        const at = SIGNALS[i];
        const k = f < at ? 0 : spring({ frame: f - at, fps, config: springs.pop, durationInFrames: 18 });
        return (
          <div
            key={s.label}
            style={{
              position: 'absolute',
              left: CARD.pad + i * (COL_W + SIGNAL.gap),
              top: SIGNAL.top,
              width: COL_W,
              opacity: Math.min(1, k * 1.6),
              translate: `0 ${((1 - Math.min(1, k)) * 26).toFixed(2)}px`,
              scale: String(0.9 + 0.1 * k),
              transformOrigin: '0% 0%',
            }}
          >
            <div style={{ fontSize: SIGNAL.valueSize, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1, color: ms.ink, fontVariantNumeric: 'tabular-nums' }}>{s.value}</div>
            <div style={{ marginTop: 8, fontSize: SIGNAL.labelSize, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.2, color: ms.ink2 }}>{s.label}</div>
          </div>
        );
      })}
    </>
  );
};

/* ------------------------------------------------------------------ the card */

type AnalyticsProps = {
  /** The headline ("\n" sets the line break; otherwise two balanced lines). */
  text?: string;
  /** The window chips, the one clicked, and the one the pill leaves. */
  windows?: readonly string[];
  active?: string;
  from?: string;
  /** The clicks total (the figure the reels land on) and its label. */
  totalText?: string;
  clicksLabel?: string;
  /** One value per day, left to right; optional day labels under the axis (none by default: data.ts has no dates). */
  series?: readonly number[];
  days?: readonly string[];
  /** The two signals: the figure and the product's label. */
  inAppShareText?: string;
  inAppLabel?: string;
  appOpenRateText?: string;
  appOpenLabel?: string;
};

/** The Section: the card that holds the dashboard, extending for the signals; the sweep crosses it as the line completes. */
const Panel: React.FC<Required<Omit<AnalyticsProps, 'days' | 'text'>> & { days?: readonly string[] }> = ({ windows, active, from, totalText, clicksLabel, series, days, inAppShareText, inAppLabel, appOpenRateText, appOpenLabel }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const activeIdx = Math.max(0, windows.indexOf(active));
  const fromIdx = Math.max(0, windows.indexOf(from));
  const grow = f < EXTEND ? 0 : spring({ frame: f - EXTEND, fps, config: springs.settle, durationInFrames: 14 });
  const height = lerp(CARD_H_SHORT, CARD_H_FULL, grow);
  const sweep = interpolate(f, [SWEEP, SWEEP + 20], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  return (
    <div style={{ ...card, position: 'absolute', left: CARD.left, top: CARD.top, width: CARD.width, height, borderRadius: CARD.radius, overflow: 'hidden' }}>
      <Chips windows={windows} from={fromIdx} active={activeIdx} />
      <Total text={totalText} label={clicksLabel} />
      <Chart series={series} days={days} />
      <Signals items={[{ value: inAppShareText, label: inAppLabel }, { value: appOpenRateText, label: appOpenLabel }]} />
      <LightSweep p={sweep} angle={18} width={0.42} opacity={0.3} />
    </div>
  );
};

/** The back layer: a soft bloom behind the card, and a flare behind the line's last point as it lands. */
const Light: React.FC<{ series: readonly number[] }> = ({ series }) => {
  const f = useCurrentFrame();
  const g = chartGeom(series);
  const tip = g.pts[g.pts.length - 1];
  const x = BOX.left + CARD.left + CARD.pad + tip[0];
  const y = BOX.top + CARD.top + CHART.top + tip[1];
  const base = keys(f, [[0, 0.16], [LEN - 1, 0.24]]);
  const flare = keys(f, [[LINE[1] - 8, 0], [LINE[1] + 2, 0.9], [LINE[1] + 40, 0.3]]);
  return (
    <AbsoluteFill>
      <Bloom x={540} y={BOX.top + CARD.top + 430} r={760} o={base} />
      {flare > 0 ? <Bloom x={x} y={y} r={420} o={flare} /> : null}
    </AbsoluteFill>
  );
};

/** The camera: a slow push on the dashboard while it works, eased back out as the card extends, then a breath of push through the hold. */
const SHOTS = [
  { f: 0, s: 1 },
  { f: LINE[1], s: 1.045 },
  { f: LINE[1] + 22, s: 1 },
  { f: LEN - 1, s: 1.015 },
];

/* ------------------------------------------------------------------- scene */

export const Analytics: React.FC<AnalyticsProps> = ({
  text = WORDS.tracked,
  windows = UI.app.windows,
  active = ANALYTICS.window,
  from = UI.app.windows[1],
  totalText = ANALYTICS.totalText,
  clicksLabel = UI.app.clicksLabel,
  series = ANALYTICS.series,
  days,
  inAppShareText = ANALYTICS.inAppShareText,
  inAppLabel = UI.app.fromInAppBrowsers,
  appOpenRateText = ANALYTICS.appOpenRateText,
  appOpenLabel = UI.app.openedTheApp,
}) => {
  const activeIdx = Math.max(0, windows.indexOf(active));
  return (
    <Stage
      blur={0}
      back={<Light series={series} />}
      sfx={
        <>
          <Sfx src={asmr.tap(1)} at={CLICK} volume={0.34} />
          {/* ticks on the count, thinning as the reels slow */}
          {ticksFor(0, ROLL[1]).map((t, k) => (
            <Sfx key={`t${k}`} src={asmr.tick(k)} at={t} volume={0.16 + 0.012 * k} />
          ))}
          <Sfx src={asmr.tick(3)} at={ROLL[1]} volume={0.4} />
          {/* a rise under the line: 2.2 s, swelling into the last day */}
          <Sfx src={asmr.rise} at={Math.max(0, LINE[1] - 60)} volume={0.36} />
          <Sfx src={asmr.swishSoft} at={SWEEP} volume={0.22} />
          <Sfx src={asmr.pop(3)} at={SIGNALS[0] + 4} volume={0.4} />
          <Sfx src={asmr.pop(4)} at={SIGNALS[1] + 4} volume={0.42} />
        </>
      }
    >
      <Camera shots={SHOTS} origin={`${BOX.width / 2}px ${CARD.top}px`}>
        <Panel
          windows={windows}
          active={active}
          from={from}
          totalText={totalText}
          clicksLabel={clicksLabel}
          series={series}
          days={days}
          inAppShareText={inAppShareText}
          inAppLabel={inAppLabel}
          appOpenRateText={appOpenRateText}
          appOpenLabel={appOpenLabel}
        />
        <Pointer windows={windows} active={activeIdx} />
      </Camera>
      <Headline text={text} />
    </Stage>
  );
};
