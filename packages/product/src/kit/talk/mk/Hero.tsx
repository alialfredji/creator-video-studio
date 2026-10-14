import React from 'react';
import { AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { Dot } from '../../../lib/Logo';
import { readFrames } from '../../../lib/read';
import { ms } from '../../../theme';
import { brandFigures as hero } from '../../../films/talk/media-kit/data';
import chart from '../../../films/talk/media-kit/hero-chart.json';
import { BOX, Bloom, CANVAS, LightSweep, Odometer, Stage, clamp, headlineSize, springs } from './common';

/**
 * "Your numbers back you up." The three figures a brand manager reads, as supers, then the strip.
 *
 * 2026-10-11 (director): was the kit's four hero figures (followers, 30-day total
 * views and interactions, interaction rate). Mustafa: brand managers look for the
 * views they're likely to get, "average or median", so it's now Followers 61K
 * (+5.2%), Avg. views 27K and Engagement rate 11.33% (data.ts `brandFigures`):
 * two tabs on the top row, the wide rate centred across the bottom row.
 *
 * One world, one camera. The world is the kit's hero strip re-laid for a phone
 * (2×2 tabs: Followers, Total views / Total interactions, Interaction rate) with
 * the line above it, drawn at the solo scale M so no type is ever scaled up. The
 * camera tours it tab by tab, each figure ~300 px rolling in on the house
 * Odometer with its label under it, and whip-pans between tabs (motion blur, a
 * 3D swing, speed lines). The rows are held apart, so only one figure is ever in
 * frame. Then it pulls back: the rows close, the white card forms around them,
 * and the line comes down into place above them with its gradient full stop.
 * The kit's real 29-day follower line runs behind as a light trail and settles
 * under the strip.
 *
 * Motion blur: the world reads the frame inside its own component, under a
 * CameraMotionBlur that holds only transparent layers, so the film's ground
 * stays exact (Stage blur paints an opaque ground into each sample, and the
 * additive average lifts it from #f5f5f7 to about #f9f9f9). Sample counts are
 * 15, 5 or 1, whose 8-bit opacities sum back to exactly 100%. One sample when
 * nothing moves fast, because each sample quantizes soft low-alpha gradients
 * (bloom, shadow) into visible bands; the light (bloom, trail, speed lines)
 * stays outside the blur for the same reason.
 *
 * Truth: figures and labels are data.ts `hero`, verbatim. Only rising deltas are
 * drawn (Followers +5.1%); the page's three falling deltas are left out, never
 * restyled. The trail is hero-chart.json's 30 line points, as the page drew them.
 */

const TITLE = 'Your numbers back you up.';

/* ---------------------------------------------------------------- timeline */

/** Per figure: when the camera lands, when its reels start, when they lock, when the camera leaves. Speed-ramped: each beat shorter than the last. */
const BEATS = [
  { arrive: 0, roll: -3, lock: 13, leave: 30 },
  { arrive: 36, roll: 32, lock: 42, leave: 55 },
  { arrive: 62, roll: 58, lock: 68, leave: 80 },
] as const;
/** The pull-back to the strip; the line rides down into place with it. */
const PULL = { from: 80, to: 100 } as const;
/** The line is in place and readable from here (it settles by ~113). */
const TITLE_READY = PULL.to - 6;
/** The payoff holds 70% of the line's reading time (craft.md: one-liners) once it is readable. */
export const LEN = TITLE_READY + Math.ceil(0.7 * readFrames(TITLE));
/** Its moments, for fitting it to a voice-over (lib/Warp). */
export const SYNC = { arrives: BEATS.map((b) => b.arrive), locks: BEATS.map((b) => b.lock), leaves: BEATS.map((b) => b.leave), pull: PULL.from, pulled: PULL.to, titleReady: TITLE_READY } as const;
const CHIP_AT = BEATS[0].lock + 3;
const STOP_AT = PULL.to - 3;

/* ------------------------------------------------------------------ layout */

/** The world is drawn at the solo scale; the payoff sees it at 1/M. */
const M = 2.3;
/** The payoff strip, canvas px: one tab, the figure, its label, the delta chip. */
const TAB = { w: 470, h: 266 };
const NUM = 132;
const LABEL = 44;
const CHIP = 38;
const GAP = 10;
const RADIUS = 32;
/** Extra space between the rows (payoff px) while the camera tours them: the other row stays out of frame. */
const SPREAD = 180;
/** Where each solo figure sits: the centre of the safe box. */
const ANCHOR = { x: 540, y: BOX.top + BOX.height / 2 };
/** Each solo's zoom (×M px): the wide "11.33%" gets the least, so it stays inside the safe width. */
const SOLO_S = [1, 1, 0.8];
const PUSH = 0.03;
const DIP = 0.14;
const TITLE_SIZE = 108;
const TITLE_GAP = 54;
/** The payoff group sits a little above the safe box's centre, leaving room for the trail under the card. */
const LIFT = 46;
const BRAND = '#2772ff';
const POS = '#16a34a';

const W = { tabW: TAB.w * M, tabH: TAB.h * M, num: NUM * M, label: LABEL * M, chip: CHIP * M, gap: GAP * M, radius: RADIUS * M };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const WHIP = Easing.bezier(0.62, 0, 0.32, 1);
const PULL_EASE = Easing.bezier(0.45, 0, 0.12, 1);
/** A quick rise to 1 over `up` frames, then a fall over `down`: lock flares, punches. */
const bump = (x: number, up = 2, down = 12) => (x <= 0 ? 0 : x < up ? x / up : Math.max(0, 1 - (x - up) / down) ** 2);

/** Breaks a long line into two balanced lines (a payoff goes onto two big lines, never shrinks to one). */
const twoLines = (t: string) => {
  if (t.includes('\n') || t.length <= 16) return t;
  const words = t.split(' ');
  let best = t;
  let diff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    if (Math.abs(a.length - b.length) < diff) {
      diff = Math.abs(a.length - b.length);
      best = `${a}\n${b}`;
    }
  }
  return best;
};

/** The payoff layout on the canvas for a title: where the line, the card and the trail go. */
const layoutFor = (title: string) => {
  const text = twoLines(title);
  const size = headlineSize(text, TITLE_SIZE);
  const titleH = text.split('\n').length * size * 1.18;
  const groupTop = ANCHOR.y - (titleH + TITLE_GAP + 2 * TAB.h) / 2 - LIFT;
  const cardTop = groupTop + titleH + TITLE_GAP;
  return { text, size, titleH, cardCY: cardTop + TAB.h, cardBottom: cardTop + 2 * TAB.h };
};
type Layout = ReturnType<typeof layoutFor>;

/** Row gap while touring, closing during the pull-back. */
const spreadAt = (f: number) => SPREAD * (1 - interpolate(f, [PULL.from + 2, PULL.to - 1], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) }));

/** A tab's box in world px (origin = the card's centre at the payoff). Two tabs on the top row; a third spans the bottom row. */
const tabBox = (i: number, spread: number) => {
  const wide = hero.length === 3 && i === 2;
  const col = i % 2;
  const row = Math.floor(i / 2);
  const w = wide ? 2 * W.tabW : W.tabW;
  const x = wide ? -W.tabW : (col - 1) * W.tabW;
  const y = row === 0 ? -W.tabH - spread * M : spread * M;
  return { x, y, w, cx: x + w / 2, cy: y + W.tabH / 2 };
};

/* ------------------------------------------------------------------ camera */

/** focus (world px) at the anchor (canvas px), scale, rotations. */
type Cam = { fx: number; fy: number; s: number; ax: number; ay: number; rx: number; ry: number; rz: number };

const soloCam = (i: number, f: number): Cam => {
  const b = BEATS[i];
  const push = 1 + PUSH * interpolate(f, [b.arrive, b.leave], [0, 1], clamp);
  const slam = i === 0 ? interpolate(f, [0, 10], [1.12, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) : 1;
  const t = tabBox(i, SPREAD);
  return { fx: t.cx, fy: t.cy, s: SOLO_S[i] * push * slam, ax: ANCHOR.x, ay: ANCHOR.y, rx: 0, ry: 0, rz: 0 };
};

/** A whip pan from figure i to i + 1: fast in-out, a dip in zoom, a swing that peaks mid-move. */
const whipCam = (i: number, f: number): Cam => {
  const from = BEATS[i].leave;
  const to = BEATS[i + 1].arrive;
  const a = soloCam(i, from);
  const b = soloCam(i + 1, to);
  const u = interpolate(f, [from, to], [0, 1], clamp);
  const e = WHIP(u);
  const bell = Math.sin(Math.PI * u);
  const dx = Math.sign(b.fx - a.fx);
  const dy = Math.sign(b.fy - a.fy);
  return {
    fx: lerp(a.fx, b.fx, e),
    fy: lerp(a.fy, b.fy, e),
    s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), e)) * (1 - DIP * bell),
    ax: ANCHOR.x,
    ay: ANCHOR.y,
    rx: -dy * 6 * bell,
    ry: dx * 8 * bell,
    rz: dx * 1.8 * bell,
  };
};

/** The pull-back to the strip, then a slow push while it holds. */
const pullCam = (f: number, cardCY: number): Cam => {
  const a = soloCam(BEATS.length - 1, PULL.from);
  const e = PULL_EASE(interpolate(f, [PULL.from, PULL.to], [0, 1], clamp));
  const bell = Math.sin(Math.PI * e);
  const hold = 1 + 0.02 * interpolate(f, [PULL.to, LEN], [0, 1], clamp);
  return {
    fx: lerp(a.fx, 0, e),
    fy: lerp(a.fy, 0, e),
    s: Math.exp(lerp(Math.log(a.s), Math.log(1 / M), e)) * hold,
    ax: ANCHOR.x,
    ay: lerp(ANCHOR.y, cardCY, e),
    rx: 6 * bell,
    ry: -3.5 * bell,
    rz: 0,
  };
};

const cameraAt = (f: number, cardCY: number): Cam => {
  if (f >= PULL.from) return pullCam(f, cardCY);
  for (let i = 0; i < BEATS.length; i++) {
    if (f < BEATS[i].leave) return i > 0 && f < BEATS[i].arrive ? whipCam(i - 1, f) : soloCam(i, f);
  }
  return soloCam(BEATS.length - 1, f);
};

/** 0 → 1 → 0 across each whip; 0 elsewhere. */
const whipBell = (f: number) => {
  for (let i = 0; i < BEATS.length - 1; i++) {
    const from = BEATS[i].leave;
    const to = BEATS[i + 1].arrive;
    if (f > from && f < to) return Math.sin((Math.PI * (f - from)) / (to - from));
  }
  return 0;
};

/** Where the world's origin lands on screen: its motion is the camera's motion. */
const originOf = (c: Cam) => ({ x: c.ax - c.s * c.fx, y: c.ay - c.s * c.fy });

/** How fast things move at a frame: whips and spinning reels get the most blur, settles a little, holds none. */
const motionAt = (f: number): 'whip' | 'fast' | 'soft' | 'calm' => {
  if (whipBell(f) > 0 || whipBell(f + 1) > 0) return 'whip';
  if (f >= PULL.from - 1 && f <= PULL.to - 6) return 'fast';
  if (BEATS.some((b) => f >= b.roll - 1 && f <= b.lock - 3)) return 'fast';
  if (BEATS.some((b) => f > b.lock - 3 && f <= b.lock + 7)) return 'soft';
  if (f >= CHIP_AT - 1 && f <= CHIP_AT + 9) return 'soft';
  return 'calm';
};
const SAMPLES = { whip: 15, fast: 15, soft: 5, calm: 1 } as const;
const SHUTTER = { whip: 260, fast: 200, soft: 180, calm: 180 } as const;

/**
 * Motion blur over transparent layers only (the film paints the ground under the
 * scene), so the additive average never lifts the ground. One sample when calm:
 * exact, and soft gradients don't band.
 */
const Blur: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const m = motionAt(frame);
  return (
    <CameraMotionBlur samples={SAMPLES[m]} shutterAngle={SHUTTER[m]}>
      {children}
    </CameraMotionBlur>
  );
};

/* ------------------------------------------------------------------- trail */

/** The kit's real 29-day follower line (30 points, as the page drew it). */
const SERIES = chart.points as [number, number][];
const [VBW, VBH] = chart.viewBox as [number, number];

type Box = { x: number; y: number; w: number; h: number };
const lerpBox = (a: Box, b: Box, t: number): Box => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });
/** Behind the solo figures: a gentle rise across the figure's band, clear of its label. */
const TRAIL_SOLO: Box = { x: -80, y: 547, w: 1240, h: 390 };

const polyline = (pts: Array<[number, number]>) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** The kit's follower line as a light trail: drawn on to `drawn` (0 → 1 of its length), a glowing head, a faint fill; `end` 0 → 1 turns the head into the kit's end dot. */
const Trail: React.FC<{ box: Box; drawn: number; o: number; stroke: number; end: number; uid: string }> = ({ box, drawn, o, stroke, end, uid }) => {
  const pts = SERIES.map(([px, py]) => [box.x + (px / VBW) * box.w, box.y + (py / VBH) * box.h] as [number, number]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1];
  const at = (len: number): [number, number] => {
    const L = Math.max(0, Math.min(total, len));
    let i = 1;
    while (i < pts.length - 1 && cum[i] < L) i++;
    const t = (L - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
    return [lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)];
  };
  const span = (l0: number, l1: number) => [at(l0), ...pts.filter((_, i) => cum[i] > l0 && cum[i] < l1), at(l1)];
  const tipLen = Math.max(1, total * drawn);
  const line = span(0, tipLen);
  const tip = line[line.length - 1];
  const head = span(Math.max(0, tipLen - 170), tipLen);
  const d = polyline(line);
  const bottom = box.y + box.h;
  return (
    <svg width={CANVAS.width} height={CANVAS.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <defs>
        <linearGradient id={`hero-fill-${uid}`} x1={0} y1={box.y} x2={0} y2={bottom} gradientUnits="userSpaceOnUse">
          <stop offset={0} stopColor={BRAND} stopOpacity={0.1} />
          <stop offset={1} stopColor={BRAND} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`hero-head-${uid}`} x1={head[0][0]} y1={head[0][1]} x2={tip[0]} y2={tip[1]} gradientUnits="userSpaceOnUse">
          <stop offset={0} stopColor={ms.logo.a} stopOpacity={0} />
          <stop offset={1} stopColor={ms.logo.a} stopOpacity={0.95} />
        </linearGradient>
      </defs>
      <path d={`${d} L${tip[0].toFixed(1)},${bottom} L${line[0][0].toFixed(1)},${bottom} Z`} fill={`url(#hero-fill-${uid})`} opacity={o} />
      <path d={d} fill="none" stroke={BRAND} strokeWidth={stroke * 3.4} strokeOpacity={0.1 * o} strokeLinecap="round" strokeLinejoin="round" style={{ filter: `blur(${stroke}px)` }} />
      <path d={d} fill="none" stroke={BRAND} strokeWidth={stroke} strokeOpacity={0.42 * o} strokeLinecap="round" strokeLinejoin="round" />
      <path d={polyline(head)} fill="none" stroke={`url(#hero-head-${uid})`} strokeWidth={stroke * 1.6} strokeLinecap="round" strokeLinejoin="round" opacity={o * (1 - end)} />
      <circle cx={tip[0]} cy={tip[1]} r={stroke * 3.6} fill={ms.logo.a} fillOpacity={0.2 * o * (1 - end)} />
      <circle cx={tip[0]} cy={tip[1]} r={stroke * lerp(1, 1.4, end)} fill={BRAND} stroke={ms.white} strokeWidth={stroke * 0.5 * end} opacity={o} />
    </svg>
  );
};

/* ------------------------------------------------------------ speed lines */

const STREAKS = Array.from({ length: 18 }, (_, k) => ({
  x: random(`hero-st-x-${k}`),
  y: random(`hero-st-y-${k}`),
  w: 2 + random(`hero-st-w-${k}`) * 4,
  depth: 0.3 + random(`hero-st-d-${k}`) * 0.7,
}));

/** Thin lines streaking along the camera's motion, only while it whips. */
const Streaks: React.FC<{ origin: { x: number; y: number }; v: { x: number; y: number }; k: number }> = ({ origin, v, k }) => {
  const speed = Math.hypot(v.x, v.y);
  if (k <= 0.01 || speed < 30) return null;
  const ux = v.x / speed;
  const uy = v.y / speed;
  const spanX = CANVAS.width + 600;
  const spanY = CANVAS.height + 600;
  const wrap = (n: number, m: number) => ((n % m) + m) % m;
  return (
    <svg width={CANVAS.width} height={CANVAS.height} style={{ position: 'absolute', inset: 0 }}>
      {STREAKS.map((s, i) => {
        const cx = wrap(s.x * spanX + origin.x * s.depth * 0.6, spanX) - 300;
        const cy = wrap(s.y * spanY + origin.y * s.depth * 0.6, spanY) - 300;
        const len = Math.min(900, speed * (0.5 + s.depth));
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={cx - ux * len}
            y2={cy - uy * len}
            stroke={ms.ink}
            strokeWidth={s.w}
            strokeLinecap="round"
            strokeOpacity={k * Math.min(1, speed / 380) * (0.04 + 0.08 * s.depth)}
          />
        );
      })}
    </svg>
  );
};

/* ------------------------------------------------------------------ pieces */

/** Approximate advances (em) of the chip's SemiBold tabular characters, measured from BR Sonoma. */
const CHIP_ADV: Record<string, number> = { '+': 0.61, '.': 0.27, ',': 0.27, '%': 0.85, K: 0.68, M: 0.92, ' ': 0.25 };
const chipWidth = (text: string) => [...text].reduce((w, c) => w + (/\d/.test(c) ? 0.61 : CHIP_ADV[c] ?? 0.6) - 0.01, 0) * W.chip + 2 * 0.42 * W.chip;

/** The kit's delta pill (tinted green, as the page draws a rise); its slot grows as it pops, so the label re-centres. */
const Chip: React.FC<{ text: string; grow: number; pop: number }> = ({ text, grow, pop }) => {
  const w = chipWidth(text);
  const gap = 14 * M;
  return (
    <div style={{ position: 'relative', width: (gap + w) * Math.max(0, grow), height: W.chip * 1.5, flexShrink: 0 }}>
      <span
        style={{
          position: 'absolute',
          left: gap,
          top: 0,
          display: 'inline-flex',
          alignItems: 'center',
          padding: `${0.1 * W.chip}px ${0.42 * W.chip}px`,
          borderRadius: 999,
          background: 'rgba(22,163,74,0.12)',
          color: POS,
          fontSize: W.chip,
          fontWeight: 600,
          letterSpacing: '-0.01em',
          lineHeight: 1.3,
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
          transformOrigin: '0% 50%',
          scale: String(Math.max(0, pop)),
          opacity: Math.min(1, Math.max(0, pop) * 1.6),
        }}
      >
        {text}
      </span>
    </div>
  );
};

/** The line above the strip, in the world: two lines, the gradient full stop popping in as the strip lands. */
const Title: React.FC<{ layout: Layout; top: number; o: number; stop: number }> = ({ layout, top, o, stop }) => {
  const lines = layout.text.split('\n');
  const size = layout.size * M;
  const lh = size * 1.18;
  return (
    <div style={{ position: 'absolute', left: -W.tabW, width: 2 * W.tabW, top, opacity: o }}>
      {lines.map((line, i) => {
        const last = i === lines.length - 1 && line.endsWith('.');
        return (
          <div key={i} style={{ height: lh, display: 'flex', justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', fontSize: size, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.18, whiteSpace: 'pre', color: ms.ink }}>
              {last ? line.slice(0, -1) : line}
              {last ? <Dot size={size * 0.2} style={{ marginLeft: size * 0.06, scale: String(Math.max(0, stop)) }} /> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Digits in a figure, for the Odometer's lock point (its last reel settles at p = 0.6 + 0.1 per extra digit). */
const lockP = (text: string) => Math.min(1, 0.6 + ([...text].filter((c) => /\d/.test(c)).length - 1) * 0.1);
/** The reel window: digits in transit fade at its top and bottom; settled glyphs (0.17–0.87 em) are untouched. */
const REEL_MASK = 'linear-gradient(to bottom, transparent 0%, #000 15%, #000 89%, transparent 100%)';

/** Ticks while the reels spin, thinning out as they slow. */
const ticksFor = (roll: number, lock: number, n = 6) => {
  const out: number[] = [];
  for (let k = 0; k < n; k++) {
    const t = Math.round(roll + Math.pow(k / n, 1.6) * (lock - 1 - roll));
    if (t >= 0 && !out.includes(t)) out.push(t);
  }
  return out;
};

/* ------------------------------------------------------------------ layers */

/** The world under the camera: the card, the tabs, the line. Reads the frame itself, so the blur samples move. */
const World: React.FC<{ layout: Layout }> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cam = cameraAt(frame, layout.cardCY);
  const spread = spreadAt(frame);

  // the lock: a punch on the figure and a small jolt of the camera
  const jolt = BEATS.reduce(
    (acc, b) => {
      const k = frame >= b.lock ? interpolate(frame - b.lock, [0, 7], [1, 0], clamp) : 0;
      return { x: acc.x + 5 * k * Math.sin((frame - b.lock) * 2.6), y: acc.y + 4 * k * Math.cos((frame - b.lock) * 3.3) };
    },
    { x: 0, y: 0 },
  );
  const chipGrow = spring({ frame: frame - CHIP_AT, fps, config: springs.settle, durationInFrames: 12 });
  const chipPop = spring({ frame: frame - CHIP_AT, fps, config: springs.pop, durationInFrames: 18 });

  // the strip forming, the line arriving with it
  const cardIn = interpolate(frame, [PULL.from + 6, PULL.to - 3], [0, 1], clamp);
  const rules = interpolate(frame, [PULL.to - 8, PULL.to + 2], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const sweep = interpolate(frame, [PULL.to - 2, PULL.to + 20], [0, 1], clamp);
  const titleO = interpolate(frame, [PULL.from - 1, PULL.from], [0, 1], clamp);
  const stop = spring({ frame: frame - STOP_AT, fps, config: springs.dot, durationInFrames: 16 });
  const rowTop = -W.tabH - spread * M;

  return (
    <div style={{ position: 'absolute', left: -BOX.left, top: -BOX.top, width: CANVAS.width, height: CANVAS.height, perspective: 2400, perspectiveOrigin: `${cam.ax}px ${cam.ay}px` }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 0,
          height: 0,
          transformOrigin: '0 0',
          transform: `translate(${cam.ax + jolt.x}px, ${cam.ay + jolt.y}px) rotateX(${cam.rx}deg) rotateY(${cam.ry}deg) rotateZ(${cam.rz}deg) scale(${cam.s}) translate(${-cam.fx}px, ${-cam.fy}px)`,
        }}
      >
        {/* the card the strip sits in: forms during the pull-back */}
        <div
          style={{
            position: 'absolute',
            left: -W.tabW,
            top: rowTop,
            width: 2 * W.tabW,
            height: 2 * W.tabH + 2 * spread * M,
            boxSizing: 'border-box',
            background: ms.white,
            borderRadius: W.radius,
            border: `${M}px solid ${ms.line}`,
            boxShadow: `0 ${30 * M}px ${70 * M}px rgba(29,29,31,0.10), 0 ${6 * M}px ${16 * M}px rgba(29,29,31,0.05)`,
            overflow: 'hidden',
            opacity: cardIn,
          }}
        >
          <LightSweep p={sweep} angle={18} width={0.4} opacity={0.26} />
          <div style={{ position: 'absolute', left: '50%', top: 0, bottom: hero.length === 3 ? '50%' : 0, width: M, marginLeft: -M / 2, background: ms.line, scale: `1 ${rules}`, transformOrigin: '50% 0%' }} />
          <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: M, marginTop: -M / 2, background: ms.line, scale: `${rules} 1` }} />
        </div>

        {hero.map((t, i) => {
          const b = BEATS[i];
          const box = tabBox(i, spread);
          const shown = i === 0 ? 1 : interpolate(frame, [b.roll - 4, b.roll - 1], [0, 1], clamp);
          const lab = i === 0 ? 1 : interpolate(frame, [b.roll + 1, b.roll + 9], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
          const p = interpolate(frame, [b.roll, b.lock], [0, lockP(t.text)], clamp);
          const punch = 1 + 0.05 * bump(frame - b.lock, 2, 10);
          // the cut-in: the first figure racks into focus while it spins (the blur can't sample frame 0)
          const focus = i === 0 ? interpolate(frame, [0, 5], [9, 0], { ...clamp, easing: Easing.out(Easing.quad) }) : 0;
          return (
            <div
              key={t.key}
              style={{
                position: 'absolute',
                left: box.x,
                top: box.y,
                width: box.w,
                height: W.tabH,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: shown,
              }}
            >
              <div style={{ scale: String(punch), WebkitMaskImage: REEL_MASK, maskImage: REEL_MASK, filter: focus > 0.05 ? `blur(${focus.toFixed(2)}px)` : undefined }}>
                <Odometer text={t.text} p={p} style={{ fontSize: W.num, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1, color: ms.ink }} />
              </div>
              <div style={{ marginTop: W.gap, display: 'flex', alignItems: 'center', opacity: lab, translate: `0 ${(1 - lab) * 24 * M}px` }}>
                <span style={{ fontSize: W.label, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.2, color: ms.ink2, whiteSpace: 'nowrap' }}>{t.label}</span>
                {t.up ? <Chip text={t.delta} grow={chipGrow} pop={chipPop} /> : null}
              </div>
            </div>
          );
        })}

        <Title layout={layout} top={rowTop - (TITLE_GAP + layout.titleH) * M} o={titleO} stop={stop} />
      </div>
    </div>
  );
};

/** Light behind the world: a bloom on each figure, the follower trail, speed lines in the whips. */
const Light: React.FC<{ layout: Layout }> = ({ layout }) => {
  const frame = useCurrentFrame();
  const cam = cameraAt(frame, layout.cardCY);
  const origin = originOf(cam);
  const prev = originOf(cameraAt(frame - 1, layout.cardCY));
  const v = { x: origin.x - prev.x, y: origin.y - prev.y };
  const pullE = PULL_EASE(interpolate(frame, [PULL.from, PULL.to], [0, 1], clamp));
  const whip = whipBell(frame);

  // a bloom behind the figure that flares on each lock and dims in a whip, then moves behind the strip
  const lockHit = BEATS.reduce((acc, b) => acc + bump(frame - b.lock, 2, 12), 0);
  const bloomSolo = (0.6 + 0.5 * lockHit) * (1 - 0.6 * whip);
  const bloomPay = 0.5 + 0.45 * bump(frame - (PULL.to - 3), 3, 18);

  // the trail: parallax against the camera while touring, then under the strip
  const drawn = interpolate(frame, [-2, PULL.to - 2], [0.2, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const par = { x: -0.16 * cam.s * cam.fx, y: -0.05 * cam.s * cam.fy };
  // under the strip, ending on screen so the kit's end dot (today) shows
  const trailPay: Box = { x: -40, y: layout.cardBottom + 42, w: 1053, h: 178 };
  const box = lerpBox({ ...TRAIL_SOLO, x: TRAIL_SOLO.x + par.x, y: TRAIL_SOLO.y + par.y }, trailPay, pullE);
  const end = interpolate(frame, [PULL.to - 4, PULL.to + 4], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <Bloom x={540} y={lerp(ANCHOR.y - 72, layout.cardCY, pullE)} r={lerp(540, 720, pullE)} o={lerp(bloomSolo, bloomPay, pullE)} />
      <Trail box={box} drawn={drawn} o={lerp(1, 0.85, pullE)} stroke={lerp(7, 5, pullE)} end={end} uid={String(Math.round(frame * 1000))} />
      <Streaks origin={origin} v={v} k={whip} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------- scene */

export const Hero: React.FC<{ title?: string }> = ({ title = TITLE }) => {
  const layout = layoutFor(title);
  const sfx = (
    <>
      {BEATS.map((b, i) => (
        <React.Fragment key={i}>
          {ticksFor(b.roll, b.lock).map((t, k) => (
            <Sfx key={k} src={asmr.tick(i + k)} at={t} volume={0.18 + 0.01 * k} />
          ))}
          <Sfx src={asmr.pop(i + 1)} at={b.lock - 1} volume={0.42} />
        </React.Fragment>
      ))}
      <Sfx src={asmr.pop(5)} at={CHIP_AT + 1} volume={0.22} />
      {BEATS.slice(0, -1).map((b, i) => (
        <Sfx key={`w${i}`} src={asmr.swish} at={b.leave - 1} volume={0.3} />
      ))}
      <Sfx src={asmr.swishLong} at={PULL.from - 1} volume={0.24} />
      <Sfx src={asmr.chimeLow} at={STOP_AT - 3} volume={0.3} />
      <Sfx src={asmr.tap(1)} at={PULL.to - 1} volume={0.28} />
    </>
  );
  return (
    <Stage
      drift={false}
      sfx={sfx}
      back={<Light layout={layout} />}
    >
      <Blur>
        <World layout={layout} />
      </Blur>
    </Stage>
  );
};
