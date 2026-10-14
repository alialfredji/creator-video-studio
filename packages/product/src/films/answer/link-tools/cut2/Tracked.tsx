import React from 'react';
import { AbsoluteFill, Easing, interpolate, interpolateColors, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { readFrames } from '../../../lib/read';
import { Dot } from '../../../lib/Logo';
import { ms } from '../../../theme';
import { kitTheme } from '../../../kit/theme';
import { BOX, Bloom, CANVAS, LightSweep, LinkPill, Stage, clamp, keys, shake, springs } from '../../../kit/talk/mk/common';
import { UI, WORDS } from './data';

/**
 * Tracked — "And every click is tracked." The film's one dark beat: the
 * power-up's night as a whole look (the kit's `night` tokens; `Stage` has no
 * look of its own, so the night is painted in its back layer, the way the
 * media-kit film's Turn does it).
 *
 * Frame 0 is already the click: a pointer on the Smart Link pill, a hairline
 * "link" running from the pill down into the web app's analytics card, which
 * is asleep in the dark. The click (frame 1) lights the pill and sends one
 * bead of the mark's light down the wire with a comet trail and a travelling
 * glow (the scan). It hits the card on frame 8: a crystal, a small flash, a
 * ripple across the night grid, the camera takes the hit. The card wakes: one
 * light sweep (the click being scanned in), the window chips (the product's
 * segmented control, "7 days" active), a bar that fills in the gradient, and
 * the product's two signal labels, "came from in-app browsers" then "opened
 * the app", lighting in turn. No figure anywhere: the facts file has none, so
 * the bar is the click being counted, not a share, and the labels carry no
 * values. The headline rises in white as the bead lands; its full stop
 * lights last, a point of the mark's light in the dark.
 *
 * Reading: the line's budget is readFrames = 53 frames, which a 48-frame beat
 * can't give it. The brief says land fast: both lines are up by frame 18 and
 * hold the remaining 30 (57% of the budget, LEGIBLE below).
 *
 * Sound: a tap on the click, the scan under the bead's flight, a soft thump
 * and the crystal on the landing, two ticks as the signals light, a pop as
 * the full stop lights.
 */

/* ------------------------------------------------------------- timeline */

/** The pointer presses the pill. */
const CLICK = 1;
/** The bead leaves the pill's bottom edge. */
const PULSE = 2;
/** It hits the card. */
const LAND = 8;
/** The two headline lines start rising, each over RISE frames. */
const HEAD: readonly [number, number] = [6, 10];
const RISE = 8;
/** The signal labels light: "came from in-app browsers", then "opened the app". */
const SIGNAL: readonly [number, number] = [LAND + 6, LAND + 12];
/** The full stop lights: the last accent. */
const STOP = 24;
/** It draws one breath in the hold (light only, no sound). */
const BREATH = 37;

export const LEN = 48;
/** Frames the whole headline is up and legible before the cut (its budget would be readFrames(WORDS.tracked) = 53). */
export const LEGIBLE = LEN - (HEAD[1] + RISE);
/** The line's full reading budget, for the coordinator's timing notes. */
export const READ_BUDGET = readFrames(WORDS.tracked);
/** Its moments, for a later voice alignment (lib/Warp). */
export const SYNC = { click: CLICK, pulse: PULSE, land: LAND, lines: HEAD, legible: HEAD[1] + RISE, signals: SIGNAL, stop: STOP, breath: BREATH } as const;

/* ------------------------------------------------------------- geometry (safe-box px) */

const night = kitTheme('night');
const HEAD_TOP = 8;
/** The wire: the pill's centre line, straight down into the card. */
const LINE_X = BOX.width / 2;
const PILL = { cy: 362, h: 100, size: 46 };
const PILL_BOTTOM = PILL.cy + PILL.h / 2;
/** The pointer's tip, on the URL. */
const TAP = { x: LINE_X + 26, y: PILL.cy + 12 };
/** The analytics card (the product's Section): bottom on the safe area's floor. */
const CARD = { left: 20, top: 784, width: 900, height: 396, pad: 40, radius: 30 };
/** Inside the card (from its top-left inner edge). */
const BAR = { top: 150, h: 28 };
const DIVIDER = 214;
const ROWS: readonly [number, number] = [236, 300];
const LABEL = 44;
const CHIP = 38;

/* --------------------------------------------------------------- helpers */

/** A heartbeat: up in `rise` frames, down with time constant `fall`. */
const bump = (x: number, rise = 2, fall = 3.2) => (x <= 0 ? 0 : x < rise ? Math.sin((x / rise) * (Math.PI / 2)) : Math.exp(-(x - rise) / fall));

/** The night theme's glow for a dot of size `s`, `k` times stronger. */
const glow = (s: number, k = 1) =>
  `0 0 ${(s * 0.5 * k).toFixed(1)}px ${(s * 0.08 * k).toFixed(1)}px rgba(61,155,249,0.55), 0 0 ${(s * 1.4 * k).toFixed(1)}px rgba(37,110,255,0.35)`;

/** The bead's y at (fractional) frame f: an accelerating drop from the pill to the card. */
const fall = (f: number) => {
  const p = interpolate(f, [PULSE, LAND], [0, 1], clamp);
  return PILL_BOTTOM + (CARD.top - PILL_BOTTOM) * Math.pow(p, 1.7);
};

/** Two balanced lines (or the lines given with "\n"). */
const balance = (text: string): [string, string] => {
  if (text.includes('\n')) {
    const [a, ...rest] = text.split('\n');
    return [a, rest.join(' ')];
  }
  const words = text.split(' ');
  let best: [string, string] = [text, ''];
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

/** Headline size: 100 px, shrunk so the longest line fits the safe width (BR Sonoma 700 at −0.045em ≈ 0.54 em a character). */
const headSize = (lines: string[]) => Math.min(100, BOX.width / (Math.max(...lines.map((l) => l.length)) * 0.54 + 0.5));

const out = Easing.out(Easing.cubic);

/* ----------------------------------------------------------------- night */

const GRID = 96;
const ARM = 7;
/** The night grid as single crosses (the house crosshair pitch and phase), so the landing can ripple them. */
const CROSSES = (() => {
  const list: Array<{ x: number; y: number; k: string }> = [];
  for (let i = -1; i <= 12; i++) for (let j = -1; j <= 21; j++) list.push({ x: GRID / 2 + i * GRID, y: GRID / 2 + j * GRID, k: `${i}:${j}` });
  return list;
})();

const n1 = (v: number) => v.toFixed(1);

/** The back layer: the night ground, the grid (rippling from the landing), the bead's light in flight, the card's light after it. */
const Night: React.FC = () => {
  const f = useCurrentFrame();
  const land = { x: BOX.left + LINE_X, y: BOX.top + CARD.top };
  const t = f - LAND;
  const crosses = CROSSES.map((p) => {
    let k = 0;
    let dx = 0;
    let dy = 0;
    if (t >= 0 && t <= 30) {
      const vx = p.x - land.x;
      const vy = p.y - land.y;
      const d = Math.hypot(vx, vy) || 1;
      k = 0.9 * Math.exp(-((d - 90 * t) ** 2) / (2 * 55 * 55)) * Math.exp(-t / 12);
      dx = (vx / d) * 9 * k;
      dy = (vy / d) * 9 * k;
    }
    const a = Math.min(0.5, 0.05 + 0.4 * Math.min(1, k));
    const x = p.x + dx;
    const y = p.y + dy;
    return (
      <path
        key={p.k}
        d={`M ${n1(x - ARM)} ${n1(y)} H ${n1(x + ARM)} M ${n1(x)} ${n1(y - ARM)} V ${n1(y + ARM)}`}
        stroke={`rgba(255,255,255,${a.toFixed(3)})`}
        strokeWidth={1.25}
        strokeLinecap="round"
        fill="none"
      />
    );
  });
  const flight = f < PULSE ? 0 : f <= LAND ? 1 : interpolate(f, [LAND, LAND + 4], [1, 0], clamp);
  const cardGlow = keys(f, [
    [LAND - 1, 0],
    [LAND + 2, 1],
    [LAND + 22, 0.45],
  ]);
  return (
    <AbsoluteFill style={{ background: `${night.ground}, ${night.base}` }}>
      <svg width={CANVAS.width} height={CANVAS.height} style={{ position: 'absolute', inset: 0 }}>
        {crosses}
      </svg>
      {flight > 0 ? <Bloom x={BOX.left + LINE_X} y={BOX.top + fall(f)} r={260} o={0.9 * flight} /> : null}
      {cardGlow > 0 ? <Bloom x={land.x} y={land.y + 60} r={640} o={cardGlow} /> : null}
    </AbsoluteFill>
  );
};

/** The front layer: the landing's light, local to the impact (a full-frame flash greys the whole night out). */
const Impact: React.FC = () => {
  const f = useCurrentFrame();
  const o = interpolate(f, [LAND - 1, LAND, LAND + 4], [0, 0.42, 0], clamp);
  if (o <= 0) return null;
  const x = BOX.left + LINE_X;
  const y = BOX.top + CARD.top;
  const r = 240 + 260 * interpolate(f, [LAND - 1, LAND + 4], [0, 1], clamp);
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle ${n1(r)}px at ${n1(x)}px ${n1(y)}px, rgba(225,244,255,${o.toFixed(3)}) 0%, rgba(127,231,255,${(0.45 * o).toFixed(3)}) 30%, rgba(37,110,255,0) 100%)`,
        pointerEvents: 'none',
      }}
    />
  );
};

/* -------------------------------------------------------------- headline */

/** The two lines rise out of their line boxes in white; the full stop (the mark's dot) lights last and glows. */
const Headline: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = balance(text);
  const size = headSize(lines);
  const lh = size * 1.18;
  const stop = lines[1].endsWith('.');
  const lit = f < STOP ? 0 : spring({ frame: f - STOP, fps, config: springs.dot, durationInFrames: 16 });
  const breath = 0.5 * bump(f - BREATH, 4, 5);
  const flare = (f < STOP ? 0 : Math.exp(-(f - STOP) / 5)) + breath;
  const d = size * 0.2;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: HEAD_TOP }}>
      {lines.map((line, i) => {
        const at = HEAD[i];
        const p = f < at ? 0 : spring({ frame: f - at, fps, config: springs.settle, durationInFrames: RISE });
        const landed = at + RISE - 2;
        const heat = f < landed ? 0 : Math.exp(-(f - landed) / 4.5);
        const last = i === lines.length - 1;
        const words = last && stop ? line.slice(0, -1) : line;
        return (
          <div key={i} style={{ height: lh, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                translate: `0 ${((1 - p) * lh).toFixed(2)}px`,
                fontSize: size,
                fontWeight: 700,
                letterSpacing: '-0.045em',
                lineHeight: 1.18,
                whiteSpace: 'pre',
                color: night.ink,
                textShadow: heat > 0.02 ? `0 0 ${n1(0.3 * size)}px rgba(200,228,255,${(0.45 * heat).toFixed(3)})` : undefined,
              }}
            >
              {words}
              {last && stop ? (
                <Dot size={d} style={{ marginLeft: size * 0.06, scale: String(Math.max(0, lit) * (1 + 0.18 * breath)), opacity: Math.min(1, lit * 1.5), boxShadow: glow(d, 1 + 2.4 * flare) }} />
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ link */

/** A pointer, tip at its origin. Illustrative: the click is staged, not a recording. */
const Pointer: React.FC = () => (
  <svg width={52} height={76} viewBox="0 0 22 32" style={{ position: 'absolute', left: -3.5, top: -3.5, overflow: 'visible', filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.55))' }}>
    <path d="M1.5 1.5 L1.5 24.6 L7.3 19.4 L11 28.3 L14.7 26.8 L11 18.1 L18.5 18.1 Z" fill={ms.ink} stroke={ms.white} strokeWidth={1.7} strokeLinejoin="round" />
  </svg>
);

/** The Smart Link pill under the pointer: the press, its light on the click, the click's ring. */
const Link: React.FC<{ url: string }> = ({ url }) => {
  const f = useCurrentFrame();
  const dip = 1 - 0.045 * bump(f - CLICK, 2, 3);
  const flare = f < CLICK ? 0 : Math.exp(-(f - CLICK) / 7);
  // the pointer: already on the pill, presses, then gets out of the way
  const u = interpolate(f, [CLICK + 3, CLICK + 12], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const press = interpolate(f, [CLICK - 1, CLICK, CLICK + 4], [1, 0.84, 1], clamp);
  const px = TAP.x + 84 * u;
  const py = TAP.y + 70 * u - Math.sin(Math.PI * u) * 22;
  const po = 1 - u;
  // the click's ring, leaving the tip
  const a = interpolate(f, [CLICK, CLICK + 14], [0, 1], clamp);
  const r = 16 + 112 * out(a);
  const w = 5 - 3.5 * a;
  return (
    <>
      <div style={{ position: 'absolute', left: 0, right: 0, top: PILL.cy - PILL.h / 2, height: PILL.h, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ scale: String(dip), transformOrigin: '50% 50%' }}>
          <LinkPill
            url={url}
            size={PILL.size}
            style={{
              height: PILL.h,
              boxSizing: 'border-box',
              boxShadow: `0 24px 60px rgba(37,110,255,${(0.14 + 0.3 * flare).toFixed(3)}), 0 0 ${(16 + 60 * flare).toFixed(0)}px rgba(86,204,242,${(0.12 + 0.5 * flare).toFixed(3)})`,
            }}
          />
        </div>
      </div>
      {a > 0 && a < 1 ? (
        <svg width={2 * (r + w)} height={2 * (r + w)} style={{ position: 'absolute', left: TAP.x - r - w, top: TAP.y - r - w, overflow: 'visible', opacity: 0.9 * Math.pow(1 - a, 1.4) }}>
          <defs>
            <linearGradient id="tracked-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={ms.logo.a} />
              <stop offset="0.52" stopColor={ms.logo.b} />
              <stop offset="1" stopColor={ms.logo.c} />
            </linearGradient>
          </defs>
          <circle cx={r + w} cy={r + w} r={r} fill="none" stroke="url(#tracked-ring)" strokeWidth={w} />
        </svg>
      ) : null}
      {po > 0 ? (
        <div style={{ position: 'absolute', left: px, top: py, width: 0, height: 0, opacity: po }}>
          <div style={{ position: 'absolute', left: 0, top: 0, scale: String(press), transformOrigin: '0 0' }}>
            <Pointer />
          </div>
        </div>
      ) : null}
    </>
  );
};

/* ------------------------------------------------------------------ wire */

/** The link as a wire: a hairline from the pill into the card, the stretch the bead has lit, the port it enters, the splash on landing. */
const Wire: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const y = Math.min(CARD.top, fall(f));
  const lit = f < PULSE ? 0 : interpolate(f, [LAND, LAND + 12], [1, 0], clamp);
  const tail = Math.max(PILL_BOTTOM, y - 420);
  const splash = interpolate(f, [LAND, LAND + 12], [0, 1], clamp);
  const port = f < LAND ? 0 : spring({ frame: f - LAND, fps, config: springs.pop, durationInFrames: 14 });
  const portD = 12 + 8 * port;
  return (
    <svg width={BOX.width} height={BOX.height} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
      <defs>
        <linearGradient id="tracked-wire" gradientUnits="userSpaceOnUse" x1="0" y1={tail} x2="0" y2={y}>
          <stop offset="0" stopColor="#56CCF2" stopOpacity="0" />
          <stop offset="0.7" stopColor="#56CCF2" stopOpacity="0.8" />
          <stop offset="1" stopColor="#bff0ff" stopOpacity="1" />
        </linearGradient>
      </defs>
      <line x1={LINE_X} y1={PILL_BOTTOM} x2={LINE_X} y2={CARD.top} stroke="rgba(255,255,255,0.14)" strokeWidth={2} />
      {lit > 0 && y > PILL_BOTTOM + 1 ? (
        <>
          <line x1={LINE_X} y1={tail} x2={LINE_X} y2={y} stroke="url(#tracked-wire)" strokeWidth={12} strokeLinecap="round" opacity={0.35 * lit} />
          <line x1={LINE_X} y1={tail} x2={LINE_X} y2={y} stroke="url(#tracked-wire)" strokeWidth={3.5} strokeLinecap="round" opacity={lit} />
        </>
      ) : null}
      <circle cx={LINE_X} cy={CARD.top} r={portD / 2} fill={port > 0 ? '#bff0ff' : 'rgba(255,255,255,0.28)'} opacity={0.6 + 0.4 * Math.min(1, port)} />
      {splash > 0 && splash < 1 ? (
        <ellipse
          cx={LINE_X}
          cy={CARD.top}
          rx={18 + 200 * out(splash)}
          ry={6 + 48 * out(splash)}
          fill="none"
          stroke="rgba(127,231,255,0.9)"
          strokeWidth={4 - 3 * splash}
          opacity={0.9 * Math.pow(1 - splash, 1.4)}
        />
      ) : null}
    </svg>
  );
};

/** The bead: one point of the mark's light with a comet trail behind it. */
const Bead: React.FC = () => {
  const f = useCurrentFrame();
  if (f < PULSE || f > LAND) return null;
  const D = 28;
  const y = fall(f);
  const ghosts: React.ReactNode[] = [];
  for (let k = 1; k <= 10; k++) {
    const g = fall(f - 0.28 * k);
    if (g <= PILL_BOTTOM + 0.5) continue;
    const d = D * (1 - 0.07 * k);
    ghosts.push(
      <div
        key={k}
        style={{ position: 'absolute', left: LINE_X - d / 2, top: g - d / 2, width: d, height: d, borderRadius: '50%', background: ms.logo.a, opacity: 0.42 * (1 - k / 11), filter: `blur(${(0.5 * k).toFixed(1)}px)` }}
      />,
    );
  }
  return (
    <>
      {ghosts}
      <div
        style={{
          position: 'absolute',
          left: LINE_X - D / 2,
          top: y - D / 2,
          width: D,
          height: D,
          borderRadius: '50%',
          background: 'radial-gradient(circle at 50% 45%, #ffffff 0%, #bff0ff 28%, #56CCF2 55%, #256EFF 100%)',
          boxShadow: glow(D, 2.2),
        }}
      />
    </>
  );
};

/* ----------------------------------------------------------------- panel */

/** The product's analytics card, asleep until the bead lands: the window chips, the bar, the two signal labels. */
const Panel: React.FC<{ windows: readonly string[]; active: string; labels: readonly [string, string] }> = ({ windows, active, labels }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const wake = f < LAND ? 0 : spring({ frame: f - LAND, fps, config: springs.settle, durationInFrames: 8 });
  const fill = interpolate(f, [LAND + 1, LAND + 13], [0, 1], { ...clamp, easing: out });
  const sweep = interpolate(f, [LAND + 1, LAND + 17], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const lit = SIGNAL.map((at) => (f < at ? 0 : spring({ frame: f - at, fps, config: springs.settle, durationInFrames: 7 })));
  const edge = 0.16 + 0.16 * wake;
  return (
    <div
      style={{
        position: 'absolute',
        left: CARD.left,
        top: CARD.top,
        width: CARD.width,
        height: CARD.height,
        boxSizing: 'border-box',
        padding: CARD.pad,
        borderRadius: CARD.radius,
        background: night.card,
        border: `1.5px solid rgba(255,255,255,${edge.toFixed(3)})`,
        boxShadow: `0 30px 80px rgba(0,0,0,0.5), 0 0 ${(90 * wake).toFixed(0)}px rgba(37,110,255,${(0.22 * wake).toFixed(3)})`,
        overflow: 'hidden',
        opacity: 0.5 + 0.5 * wake,
      }}
    >
      {/* the window chips: the product's segmented control */}
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: 4, borderRadius: 999, border: `1.5px solid ${night.line}` }}>
        {windows.map((w) => {
          const on = w === active;
          return (
            <div key={w} style={{ padding: '9px 22px', borderRadius: 999, fontSize: CHIP, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.2, whiteSpace: 'nowrap', background: on ? ms.logo.c : 'transparent', color: on ? ms.white : night.ink2 }}>
              {w}
            </div>
          );
        })}
      </div>

      {/* the bar: the click being counted */}
      <div style={{ position: 'absolute', left: CARD.pad, right: CARD.pad, top: BAR.top, height: BAR.h, borderRadius: BAR.h / 2, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
        {fill > 0 ? (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${(fill * 100).toFixed(2)}%`,
              borderRadius: BAR.h / 2,
              background: 'linear-gradient(90deg, #56CCF2 0%, #3D9BF9 55%, #256EFF 100%)',
              boxShadow: fill < 1 ? '0 0 26px rgba(86,204,242,0.7)' : '0 0 14px rgba(86,204,242,0.35)',
            }}
          />
        ) : null}
        {fill > 0 && fill < 1 ? (
          <div style={{ position: 'absolute', top: -BAR.h, bottom: -BAR.h, width: 3 * BAR.h, left: `calc(${(fill * 100).toFixed(2)}% - ${1.5 * BAR.h}px)`, background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.95) 0%, rgba(191,240,255,0.5) 30%, rgba(191,240,255,0) 70%)' }} />
        ) : null}
      </div>

      <div style={{ position: 'absolute', left: CARD.pad, right: CARD.pad, top: DIVIDER, height: 1.5, background: 'rgba(255,255,255,0.1)' }} />

      {/* the two signals, as the product labels them, lighting in turn */}
      {labels.map((label, i) => (
        <div
          key={label}
          style={{
            position: 'absolute',
            left: CARD.pad,
            top: ROWS[i],
            fontSize: LABEL,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            lineHeight: 1.2,
            whiteSpace: 'nowrap',
            color: interpolateColors(lit[i], [0, 1], [night.ink2, night.ink]),
            translate: `0 ${((1 - lit[i]) * 6).toFixed(2)}px`,
          }}
        >
          {label}
        </div>
      ))}

      <LightSweep p={sweep} color="255,255,255" opacity={0.13} width={0.35} />
    </div>
  );
};

/* ------------------------------------------------------------------ scene */

type TrackedProps = {
  /** The headline ("\n" sets the line break; otherwise two balanced lines). */
  text?: string;
  /** The Smart Link on the pill. */
  url?: string;
  /** The analytics window chips and the active one. */
  windows?: readonly string[];
  active?: string;
  /** The product's two signal labels, in the order they light. */
  labels?: readonly [string, string];
};

/** The safe box's contents under the landing's quake. */
const Shot: React.FC<Required<TrackedProps>> = ({ text, url, windows, active, labels }) => {
  const f = useCurrentFrame();
  const q = shake(f, LAND, 6, 9, 'tracked-land');
  return (
    <div style={{ position: 'absolute', inset: 0, translate: `${q.x.toFixed(2)}px ${q.y.toFixed(2)}px` }}>
      <Wire />
      <Panel windows={windows} active={active} labels={labels} />
      <Link url={url} />
      <Bead />
      <Headline text={text} />
    </div>
  );
};

export const Tracked: React.FC<TrackedProps> = ({
  text = WORDS.tracked,
  url = UI.shortLink,
  windows = UI.app.windows,
  active = UI.app.windows[2],
  labels = [UI.app.fromInAppBrowsers, UI.app.openedTheApp],
}) => (
  <Stage
    blur={0}
    back={<Night />}
    front={<Impact />}
    sfx={
      <>
        <Sfx src={asmr.tap(1)} at={CLICK} volume={0.38} />
        {/* the scan: the click travelling the link */}
        <Sfx src={asmr.beam} at={PULSE} volume={0.4} />
        <Sfx src={asmr.thump} at={LAND} volume={0.2} />
        {/* the crystal on the landing */}
        <Sfx src={asmr.sparkle} at={LAND} volume={0.32} />
        <Sfx src={asmr.tick(1)} at={SIGNAL[0]} volume={0.26} />
        <Sfx src={asmr.tick(2)} at={SIGNAL[1]} volume={0.3} />
        <Sfx src={asmr.pop(4)} at={STOP} volume={0.26} />
      </>
    }
  >
    <Shot text={text} url={url} windows={windows} active={active} labels={labels} />
  </Stage>
);
