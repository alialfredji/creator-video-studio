import React from 'react';
import { Easing, Img, interpolate, interpolateColors, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { font, logoGradient, ms } from '../../../theme';
import { Odometer, shake, springs } from '../mk/common';
import { PANEL, Panel, Ring, clamp } from '../Panel';
import { MOTIF, topPost } from './data';
import { OVERVIEW, RING, STATIONS } from './Grind';

/**
 * Again: "and tomorrow you start all over again." The film's emotional low.
 *
 * Concepts weighed (2026-10-11):
 *   A. The loop rewinds into a zero: the grind's ring keeps running, a day tears
 *      off a pad in its middle, the light stops and whirs backwards like a VHS
 *      rewind while every station plays its own moment backwards and drains,
 *      every count drops to 0, and the ring itself closes into the big 0.
 *      (Built: it picks up the grind's last frame, and the 0 is made of the loop.)
 *   B. A desk calendar flipping day after day, the same five tasks reappearing
 *      unticked on every page. (Reads, but drops the ring, so the cut doesn't rhyme.)
 *   C. A night-to-morning sky sweeping behind the ring, each sunrise resetting
 *      the stations. (Pretty, but the "reset" is slow to read in 2.7 s.)
 *
 * Frame 0 is the grind's end state (Grind.tsx, 2026-10-11): the same rig (RING,
 * STATIONS, OVERVIEW imported; the projection and the station art copied from
 * it), the camera at its overview, all five cards lit and finished, the runner
 * lapping clockwise at 30°/frame with a 165° trail. The runner's phase at the
 * cut depends on the grind's own word timings, which this beat can't see, so
 * only its speed and look carry over.
 *
 * What lands where (all on his words, so the take can re-time it):
 *   frame 0     the loop running at full speed, as the grind left it.
 *   "tomorrow"  a tear-off pad lands in the middle of the ring; its "Today" page
 *               rips off and flies at the lens: "Tomorrow". The runner brakes to
 *               a stop, then whirs backwards (VHS rewind: the ◀◀ mark, scanlines,
 *               a tracking band, colour fringes) and the lit lap un-lights. Each
 *               card plays its grind moment backwards, numbers first and the idea
 *               last: the views roll down, the bars sink, the bubbles un-pop, the
 *               new post lifts back off the grid and the grid empties, the
 *               viewfinder opens and goes dark, the bulb flickers off. All grey.
 *   "start"     the rewind clunks to a stop: a 0 drops onto every card, the views
 *               read 0, and the idea card (12 o'clock, where the loop begins)
 *               lights its rim and pulses: the start, again.
 *   "all"       the cards sink into their pads, the day falls away, and the track
 *               thickens and closes into the 0 of BR Sonoma Bold (the outline is
 *               interpolated point by point from the projected track to the
 *               font's own glyph contours, extracted with fontTools).
 *   "again"     the 0 slams down and holds, still, to the cut (the next beat
 *               pushes in on his face).
 *
 * The final 0 (for the close, which brings it back on "zero"):
 *   BR Sonoma 700, 720 px, ms.ink, letter-spacing -0.04em, drawn as SVG text
 *   with its ink centred on the panel centre: panel-local ink box
 *   x 273.8–666.2, y 77.2–592.8 (392 × 516 px), centre (470, 335); on the
 *   1080×1920 canvas ink box x 343.8–736.2, y 327.2–842.8, centre (540, 585),
 *   baseline y 837, text origin x 312.8. (Glyph metrics, upm 1000: ink
 *   x 43–588, y −8–708, advance 632.) In CSS with line-height 1 the box top
 *   is the baseline − 0.870 × size: canvas top 210.6, left 312.8.
 *
 * Truth: the cards carry the grind's real assets (his TikTok cover, his posts,
 * his top post's views: topPost.views 2,164,673 shown truncated as "2.1M").
 * Illustrative, not data: the views rolling down to 0 (the counter of tomorrow's
 * post starting again, not a claim about his numbers); the "Today" page
 * ("Tomorrow" is his word); "REC" is a camera's label; the 0s dropped on the
 * cards; the bubbles carry no words and the bars no figures.
 *
 * Sound (ASMR kit, quiet: this is the low): ticks as the runner laps, a swish
 * and a tap for the tear, a long swish and accelerating ticks for the rewind,
 * a thump on "start", a soft swish as the cards sink, a thump as the 0 lands.
 */

/* ------------------------------------------------------------- the rig (copied from Grind.tsx) */

type V3 = { x: number; y: number; z: number };
type Cam = typeof OVERVIEW;
type Projected = { x: number; y: number; s: number; z: number };

const W = PANEL.width; // 940
const H = PANEL.height; // 670
const CX = W / 2;
const CY = H / 2;
const rad = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const stationAngle = (i: number) => i * 72;
const onRing = (deg: number, y = 0): V3 => ({ x: RING.r * Math.sin(rad(deg)), y, z: RING.r * Math.cos(rad(deg)) });

const projector = (c: Cam) => {
  const ca = Math.cos(rad(c.pitch));
  const sa = Math.sin(rad(c.pitch));
  const cb = Math.cos(rad(c.yaw));
  const sb = Math.sin(rad(c.yaw));
  const pos = { x: c.t.x - c.d * sb * ca, y: c.t.y + c.d * sa, z: c.t.z - c.d * cb * ca };
  const f = { x: sb * ca, y: -sa, z: cb * ca };
  const rl = Math.hypot(f.z, f.x);
  const r = { x: f.z / rl, y: 0, z: -f.x / rl };
  const u = { x: f.y * r.z - f.z * r.y, y: f.z * r.x - f.x * r.z, z: f.x * r.y - f.y * r.x };
  return (p: V3): Projected => {
    const dx = p.x - pos.x;
    const dy = p.y - pos.y;
    const dz = p.z - pos.z;
    const X = dx * r.x + dy * r.y + dz * r.z;
    const Y = dx * u.x + dy * u.y + dz * u.z;
    const Z = dx * f.x + dy * f.y + dz * f.z;
    const s = RING.focal / Math.max(Z, 1);
    return { x: W / 2 + X * s, y: H / 2 - Y * s, s, z: Z };
  };
};
/** The grind's resting camera: this beat never moves it (its 2D push and shakes sit on top). */
const proj = projector(OVERVIEW);

const TRACK = '#dcdde2';
const DIAL = '#b8b9c0';
const BASE = RING.card; // a card is laid out at 170 px and scaled by the projection
const RADIUS = 34;
const fill: React.CSSProperties = { position: 'absolute', inset: 0 };

/* ------------------------------------------------------------- the 0 */

/** The final 0: BR Sonoma 700 at 720 px, its ink centred on the panel centre. */
export const ZERO = { size: 720, cx: CX, cy: CY } as const;
const ZS = ZERO.size / 1000;
/** Glyph origin (x) and baseline (y), panel-local, from the glyph's ink centre (315.5, 350) in font units. */
const ZX = ZERO.cx - 315.5 * ZS;
const ZY = ZERO.cy + 350 * ZS;

type Pt = [number, number];
/** BR Sonoma Bold "zero" (BRSonoma-Bold.otf, upm 1000, y up): outer and inner contours, 4 cubics each. */
const OUTER: Pt[] = [[316, -8], [478, -8], [588, 120], [588, 350], [588, 580], [478, 708], [316, 708], [154, 708], [43, 580], [43, 350], [43, 120], [154, -8], [316, -8]];
const INNER: Pt[] = [[316, 127], [243, 127], [194, 193], [194, 350], [194, 507], [243, 573], [316, 573], [389, 573], [438, 507], [438, 350], [438, 193], [389, 127], [316, 127]];
const toPanel = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [ZX + x * ZS, ZY - y * ZS]);
const ZERO_OUTER = toPanel(OUTER);
const ZERO_INNER = toPanel(INNER);

/** An axis-aligned ellipse as 4 cubics in the glyph's point order (outer: bottom → right → top → left; inner: bottom → left → top → right). */
const KAPPA = 0.5523;
const ellipse = (cx: number, cy: number, rx: number, ry: number, dir: 1 | -1): Pt[] => {
  const kx = KAPPA * rx;
  const ky = KAPPA * ry;
  const s = dir;
  return [
    [cx, cy + ry], [cx + s * kx, cy + ry], [cx + s * rx, cy + ky], [cx + s * rx, cy],
    [cx + s * rx, cy - ky], [cx + s * kx, cy - ry], [cx, cy - ry],
    [cx - s * kx, cy - ry], [cx - s * rx, cy - ky], [cx - s * rx, cy],
    [cx - s * rx, cy + ky], [cx - s * kx, cy + ry], [cx, cy + ry],
  ];
};

/**
 * The grind's track at the overview, as two ellipses: a floor circle seen in
 * perspective projects to an ellipse (symmetric about the panel's centre line,
 * yaw 0), and the track is drawn RING.track × depth-scale wide, so each edge
 * is fitted through its far, near and side extremes.
 */
const TRACK_EDGES = (() => {
  const far = proj(onRing(0));
  const near = proj(onRing(180));
  let side = proj(onRing(90));
  for (let a = 60; a <= 120; a += 0.25) {
    const p = proj(onRing(a));
    if (p.x > side.x) side = p;
  }
  const half = (p: Projected) => (RING.track * p.s) / 2;
  const rx = side.x - CX;
  const fit = (top: number, bottom: number, sideR: number, dir: 1 | -1) => ellipse(CX, (top + bottom) / 2, sideR, (bottom - top) / 2, dir);
  return {
    outer: fit(far.y - half(far), near.y + half(near), rx + half(side), 1),
    inner: fit(far.y + half(far), near.y - half(near), rx - half(side), -1),
  };
})();

const lerpPts = (a: Pt[], b: Pt[], m: number): Pt[] => a.map(([x, y], i) => [x + (b[i][0] - x) * m, y + (b[i][1] - y) * m]);
const contour = (p: Pt[]) => {
  const f = (q: Pt) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`;
  return `M${f(p[0])}C${f(p[1])} ${f(p[2])} ${f(p[3])}C${f(p[4])} ${f(p[5])} ${f(p[6])}C${f(p[7])} ${f(p[8])} ${f(p[9])}C${f(p[10])} ${f(p[11])} ${f(p[12])}Z`;
};
/** The grind's track at m = 0, the 0's outline at m = 1. */
const ringToZero = (m: number) => contour(lerpPts(TRACK_EDGES.outer, ZERO_OUTER, m)) + contour(lerpPts(TRACK_EDGES.inner, ZERO_INNER, m));

/* ------------------------------------------------------------- timing */

const prog = (f: number, a: number, b: number, ease: (t: number) => number = (t) => t) => ease(Math.min(1, Math.max(0, (f - a) / Math.max(1e-6, b - a))));
const inOut = Easing.inOut(Easing.cubic);

type Times = { T: number; R0: number; S: number; A: number; M0: number; M1: number; L: number };

/** Every landing from his words; the gaps stretch or squeeze with his pace, and nothing is placed by frame. */
const timesFrom = (at: GraphicProps['at']): Times => {
  const T = at('tomorrow');
  // His take (2026-10-11): "and tomorrow you have to do the same thing again." The counts hit 0 on "same", the ring collapses on "thing".
  const S = Math.max(T + 10, at('same'));
  /** The runner brakes from "tomorrow" to R0, then rewinds until "start". */
  const R0 = T + Math.min(7, Math.round((S - T) * 0.3));
  const A = Math.max(S + 6, at('thing'));
  const G = at('again');
  const M0 = A + 3;
  const M1 = Math.max(A + 11, G - 1);
  /** The 0 lands on "again" (or as soon as it is formed, if he says it fast). */
  const L = Math.max(G, M1 + 1);
  return { T, R0, S, A, M0, M1, L };
};

/** The runner's angular speed (deg/frame, + = clockwise): the grind's full speed, a brake, the rewind, stopped. */
const PLAY = 30;
const REW = -40;
const omega = (i: number, t: Times) => {
  if (i < t.T) return PLAY;
  if (i < t.R0) {
    const p = (i - t.T) / Math.max(1, t.R0 - t.T);
    return PLAY * (1 - p) * (1 - p);
  }
  if (i < t.S) return REW * Math.min(1, Math.pow((i - t.R0 + 1) / 7, 2));
  return 0;
};
/** Where the runner is on frame 0 (degrees clockwise from 12 o'clock): one frame on from where the grind's runner sits on its last frame with the stand-in timings (345°). With a real take its phase at the cut follows the grind's own words, which this beat can't see. */
const PHI0 = 15;
const phiAt = (f: number, t: Times) => {
  let a = PHI0;
  for (let i = 0; i < f; i++) a += omega(i, t);
  return a;
};

/** Frames (before `until`) on which the clockwise runner passes station k. */
const passFrames = (k: number, until: number, t: Times) => {
  const out: number[] = [];
  let a = PHI0;
  for (let i = 0; i < until; i++) {
    const b = a + omega(i, t);
    const s = stationAngle(k);
    if (b > a && Math.floor((b - s) / 360) > Math.floor((a - s) / 360)) out.push(i + 1);
    a = b;
  }
  return out;
};

/**
 * Each card's own clock, in the grind's terms (frames since its word fired).
 * Until its rewind starts it is long settled; then it runs backwards from the
 * moment its animation finished (`settled`) to just before it fired, numbers
 * first and the idea last, faster as the tape spins up.
 */
const SETTLED = [10, 18, 20, 42, 26]; // idea, film, post, reply, numbers
const cardClock = (i: number, f: number, t: Times) => {
  const span = Math.max(8, t.S - 1 - t.R0);
  const gap = span * 0.12;
  const dur = span - 4 * gap;
  const rs = t.R0 + (STATIONS.length - 1 - i) * gap;
  const re = rs + dur;
  const back = prog(f, rs, re, Easing.in(Easing.quad));
  const local = f < rs ? 120 + f : SETTLED[i] - (SETTLED[i] + 3) * back;
  // A continuous clock for slow drifts (the film's push-in), so the jump to `settled` never shows.
  const long = f < rs ? 120 + f : (120 + rs) * (1 - back);
  // After its rewind, what is left drains away (grid tiles, bar stubs, the screen) until "start".
  const drain = prog(f, re - 1, t.S - 1, Easing.inOut(Easing.quad));
  return { local, long, drain, rs, re };
};

/* ------------------------------------------------------------- the cards (art copied from Grind.tsx, run on a clock that can go backwards) */

const CardFace: React.FC<{ lit: number; start: number; children: React.ReactNode; clip?: boolean }> = ({ lit, start, children, clip }) => (
  <>
    <div
      style={{
        ...fill,
        borderRadius: RADIUS,
        background: ms.white,
        border: start > 0 ? `${1.5 + 3.5 * Math.min(1, start)}px solid ${ms.logo.b}` : `1.5px solid ${lit > 0.5 ? 'rgba(61,155,249,0.35)' : ms.line}`,
        boxShadow: '0 22px 46px rgba(29,29,31,0.13), 0 5px 12px rgba(29,29,31,0.06)',
      }}
    />
    <div style={{ ...fill, borderRadius: RADIUS, overflow: clip ? 'hidden' : 'visible', filter: `grayscale(${1 - lit})`, opacity: 0.5 + 0.5 * lit }}>{children}</div>
  </>
);

/** idea: the bulb; backwards, it flickers off and its rays retract. */
const IdeaArt: React.FC<{ t: number; frame: number; pulse: number }> = ({ t, frame, pulse }) => {
  const on = interpolate(t, [0, 7], [0, 1], clamp);
  const flick = on > 0 && on < 1 ? 0.5 + 0.5 * Math.abs(Math.sin(frame * 2.3)) : 1;
  const glow = Math.min(1, on * flick) + pulse * 0.6;
  return (
    <svg width={BASE} height={BASE} viewBox="0 0 170 170" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <defs>
        <radialGradient id="again-bulb" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor={ms.logo.a} />
          <stop offset="55%" stopColor={ms.logo.b} />
          <stop offset="100%" stopColor={ms.logo.c} />
        </radialGradient>
        <radialGradient id="again-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(86,204,242,0.55)" />
          <stop offset="100%" stopColor="rgba(86,204,242,0)" />
        </radialGradient>
      </defs>
      <g transform="translate(85 88) scale(1.18) translate(-60 -62)">
        <circle cx="60" cy="50" r={58} fill="url(#again-halo)" opacity={Math.min(1, glow) * 0.9} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const a = rad(-180 + i * 30);
          const r0 = 44;
          const r1 = 44 + 15 * Math.min(1.3, glow);
          return <line key={i} x1={60 + Math.cos(a) * r0} y1={50 + Math.sin(a) * r0} x2={60 + Math.cos(a) * r1} y2={50 + Math.sin(a) * r1} stroke={ms.logo.b} strokeWidth={4.5} strokeLinecap="round" opacity={Math.min(1, glow)} />;
        })}
        <path
          d="M60 18c-17 0-30 13-30 29 0 10 5 17 11 23 4 4 6 8 6 13h26c0-5 2-9 6-13 6-6 11-13 11-23 0-16-13-29-30-29z"
          fill={on > 0 ? 'url(#again-bulb)' : ms.fill}
          fillOpacity={on > 0 ? 0.25 + 0.75 * Math.min(1, glow) : 1}
          stroke={ms.ink}
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
        <path d="M52 62c3-6 13-6 16 0" stroke={on > 0 ? ms.white : ms.grey} strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.9} />
        <rect x="47" y="87" width="26" height="8" rx="3" fill={ms.ink} />
        <rect x="50" y="98" width="20" height="7" rx="3" fill={ms.ink} />
      </g>
    </svg>
  );
};

/** film: his TikTok cover through a viewfinder; backwards, the brackets open, REC stops and the screen goes dark. */
const FilmArt: React.FC<{ t: number; long: number; drain: number }> = ({ t, long, drain }) => {
  const { fps } = useVideoConfig();
  const on = interpolate(t, [0, 5], [0, 1], clamp);
  const snap = spring({ frame: t - 1, fps, config: { damping: 13, mass: 0.5, stiffness: 220 }, durationInFrames: 14 });
  const inset = lerp(2, 16, snap);
  const arm = 30;
  const rec = t >= 4 && (t - 4) % 22 < 15;
  const focus = spring({ frame: t - 5, fps, config: { damping: 14, mass: 0.5, stiffness: 200 }, durationInFrames: 14 });
  const focusBlink = t > 22 ? 0 : t > 12 ? ((t - 12) % 6 < 3 ? 1 : 0.35) : 1;
  const corner = (x: number, y: number, sx: number, sy: number) => `M${x} ${y + sy * arm}V${y}H${x + sx * arm}`;
  return (
    <div style={{ ...fill, borderRadius: RADIUS, overflow: 'hidden', background: '#0b0d12' }}>
      <Img
        src={staticFile('posts/tt-rightperson-cover.jpg')}
        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '44% 36%', display: 'block', filter: `brightness(${(0.32 + 0.68 * on) * (1 - 0.55 * drain)}) saturate(${0.2 + 0.8 * on})`, scale: String(1.18 - 0.1 * on - 0.0006 * Math.max(0, long)) }}
      />
      <div style={{ ...fill, background: 'radial-gradient(ellipse 75% 75% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.42) 100%)' }} />
      <svg width={BASE} height={BASE} viewBox="0 0 170 170" style={{ position: 'absolute', inset: 0, opacity: on }}>
        <g stroke={ms.white} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={corner(inset, inset, 1, 1)} />
          <path d={corner(170 - inset, inset, -1, 1)} />
          <path d={corner(inset, 170 - inset, 1, -1)} />
          <path d={corner(170 - inset, 170 - inset, -1, -1)} />
        </g>
        <rect
          x={67 - 19 * lerp(1.7, 1, focus)}
          y={79 - 19 * lerp(1.7, 1, focus)}
          width={38 * lerp(1.7, 1, focus)}
          height={38 * lerp(1.7, 1, focus)}
          fill="none"
          stroke="#ffd60a"
          strokeWidth={3}
          opacity={t >= 5 ? focusBlink * (t > 26 ? 0 : 1) : 0}
        />
        <circle cx={inset + 22} cy={inset + 24} r={7.5} fill="#ff3b30" opacity={rec ? 1 : 0.25} />
        <text x={inset + 35} y={inset + 31.5} fill={ms.white} fontSize={21} fontWeight={700} letterSpacing="0.02em" style={{ fontFamily: 'inherit' }}>
          REC
        </text>
      </svg>
    </div>
  );
};

/** post: his posts; backwards, his top post lifts back off the grid and the others slide back, then the grid empties tile by tile. */
const GRID = ['ig-butterflies', 'ig-grocery', 'ig-pattern', 'ig-cold', 'ig-pray', 'ig-deepsleep', 'ig-facecard', 'ig-rude', 'ig-save'];
const NEW_POST = 'ig-effort'; // topPost in data.ts
const TILE = 44;
const GAP = 5;
const GPAD = 14;
const slotXY = (s: number) => ({ x: GPAD + (s % 3) * (TILE + GAP), y: GPAD + Math.floor(s / 3) * (TILE + GAP) });
const tileStyle: React.CSSProperties = { position: 'absolute', width: TILE, height: TILE, borderRadius: 7, overflow: 'hidden', background: ms.fill };
const imgFill: React.CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };

const PostArt: React.FC<{ t: number; drain: number }> = ({ t, drain }) => {
  const { fps } = useVideoConfig();
  const fly = spring({ frame: t, fps, config: { damping: 14, mass: 0.6, stiffness: 170 }, durationInFrames: 18 });
  const s0 = slotXY(0);
  const nx = lerp(s0.x + 120, s0.x, fly);
  const ny = lerp(s0.y - 150, s0.y, fly);
  const nScale = lerp(2.5, 1, fly);
  const nRot = lerp(16, 0, fly);
  // Emptying: the tiles go last-slot first.
  const gone = (slot: number) => prog(drain, (8 - slot) / 11, (8 - slot) / 11 + 0.28, Easing.in(Easing.quad));
  return (
    <>
      <div style={{ ...fill, borderRadius: RADIUS, overflow: 'hidden' }}>
        {Array.from({ length: 9 }, (_, s) => {
          const p = slotXY(s);
          return <div key={`slot${s}`} style={{ ...tileStyle, left: p.x, top: p.y, background: ms.fill, opacity: drain }} />;
        })}
        {GRID.map((key, k) => {
          const sh = spring({ frame: t - 3 - k * 0.7, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 10 });
          const a = slotXY(k);
          const b = slotXY(k + 1);
          const slot = Math.round(lerp(k, k + 1, sh));
          const g = gone(slot);
          return (
            <div key={key} style={{ ...tileStyle, left: lerp(a.x, b.x, sh), top: lerp(a.y, b.y, sh), opacity: (k === GRID.length - 1 ? 1 - sh : 1) * (1 - g), scale: String(1 - 0.5 * g) }}>
              <Img src={staticFile(`posts/${key}.jpg`)} style={imgFill} />
            </div>
          );
        })}
      </div>
      {t >= -1 ? (
        <div
          style={{
            ...tileStyle,
            left: nx,
            top: ny,
            transformOrigin: '0 0',
            transform: `scale(${nScale}) rotate(${nRot}deg)`,
            opacity: interpolate(t, [-1, 2], [0, 1], clamp),
            boxShadow: `0 ${10 * (1 - fly) + 2}px ${24 * (1 - fly) + 4}px rgba(29,29,31,${0.28 * (1 - fly) + 0.08})`,
          }}
        >
          <Img src={staticFile(`posts/${NEW_POST}.jpg`)} style={imgFill} />
        </div>
      ) : null}
    </>
  );
};

/** reply: the grind's bubbles (no words, no third parties); backwards, they un-pop last-in first-out. */
const BUBBLES = 15;
const bubbleAt = (k: number) => 2 + 25 * Math.pow(k / (BUBBLES - 1), 0.55);
const bubbleXY = (k: number) => {
  const r = k === 0 ? 0 : 14 + 76 * Math.sqrt(k / (BUBBLES - 1));
  const a = rad(k * 137.508 + 200);
  return { x: r * Math.cos(a) * 1.05, y: r * Math.sin(a) * 0.74 + 6 };
};
const isMine = (k: number) => k % 5 === 2;

const ReplyArt: React.FC<{ t: number; frame: number; lit: number }> = ({ t, frame, lit }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      <svg width={84} height={84} viewBox="0 0 24 24" style={{ position: 'absolute', left: 43, top: 43, opacity: 0.16 + 0.5 * (1 - lit) }}>
        <path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z" fill={ms.ink} />
      </svg>
      {Array.from({ length: BUBBLES }, (_, k) => {
        const lt = t - bubbleAt(k);
        if (lt < 0) return null;
        const p = spring({ frame: lt, fps, config: { damping: 12, mass: 0.5, stiffness: 190 }, durationInFrames: 16 });
        const { x, y } = bubbleXY(k);
        const mine = isMine(k);
        const side = x < 0 ? -1 : 1;
        const bob = Math.sin(frame * 0.22 + k * 1.7) * 1.6;
        const rot = lerp(side * 14, side * 3, p);
        return (
          <div key={k} style={{ position: 'absolute', left: 85 + x - 29, top: 85 + y - 18 + bob, width: 58, height: 37, transform: `scale(${p}) rotate(${rot}deg)`, zIndex: k }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: 19, background: mine ? logoGradient : '#ececf1', border: mine ? 'none' : `1.5px solid ${ms.white}`, boxShadow: '0 8px 18px rgba(29,29,31,0.16)' }} />
            <div style={{ position: 'absolute', bottom: -4, [side < 0 ? 'right' : 'left']: 8, width: 14, height: 14, borderRadius: 3, background: mine ? ms.logo.c : '#ececf1', transform: 'rotate(45deg)' }} />
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
              {[0, 1, 2].map((d) => (
                <div key={d} style={{ width: 7, height: 7, borderRadius: 4, background: mine ? ms.white : '#8e8e93', opacity: 0.45 + 0.55 * Math.abs(Math.sin((frame + k * 3) * 0.3 - d * 0.9)) }} />
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
};

/** numbers: the views and the bars; backwards, the views roll down to 0 and the bars sink to stubs. */
const BARS = [0.36, 0.58, 0.46, 0.8, 1];
/** 2,164,673 → "2.1M": truncates, never rounds up (as the grind shows it). */
const compact = (n: number) => (n >= 1e6 ? `${Math.floor(n / 1e5) / 10}M` : n >= 1e3 ? `${Math.floor(n / 1e3)}K` : `${Math.floor(n)}`);
const VIEWS = compact(topPost.views);

const NumbersArt: React.FC<{ t: number; drain: number; pulse: number; lit: number }> = ({ t, drain, pulse, lit }) => {
  // The roll ran from 2 to ~24 frames after "check" in the grind; backwards it runs the count down to 0.
  const q = prog(t, 2, 24, Easing.out(Easing.quad));
  const big: React.CSSProperties = { fontSize: 52, fontWeight: 700, letterSpacing: '-0.045em', color: ms.ink, lineHeight: 1 };
  return (
    <>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 14, display: 'flex', justifyContent: 'center' }}>
        {q >= 1 ? <Odometer text={VIEWS} p={1} style={big} /> : <span style={{ ...big, fontVariantNumeric: 'tabular-nums' }}>{q <= 0 ? MOTIF.zero : compact(topPost.views * q)}</span>}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center', fontSize: 20, fontWeight: 600, color: ms.grey, letterSpacing: '-0.01em' }}>views</div>
      <div style={{ position: 'absolute', left: 28, right: 28, top: 148, height: 2, borderRadius: 1, background: ms.line }} />
      {BARS.map((h, i) => {
        const rise = interpolate(t, [-1 + i * 1.6, 9 + i * 1.6], [0.55, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
        const tick = 1 + pulse * (i % 2 ? -0.12 : 0.1);
        const v = Math.max(0.08, h * rise * tick * (1 - 0.86 * drain));
        const last = i === BARS.length - 1;
        return <div key={i} style={{ position: 'absolute', left: 28 + i * 24, width: 17, top: 146 - 50 * v, height: 50 * v, borderRadius: 5, background: lit < 1 ? interpolateColors(lit, [0, 1], ['#8e8e93', '#a9cdfb']) : last ? logoGradient : '#a9cdfb' }} />;
      })}
    </>
  );
};

/** A 0 dropped on a card on "start". */
const Zero: React.FC<{ p: number; x: number; y: number; size: number }> = ({ p, x, y, size }) =>
  p <= 0 ? null : (
    <div
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: size / 2,
        background: ms.grey,
        boxShadow: `0 0 0 4px ${ms.white}, 0 8px 18px rgba(29,29,31,0.16)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: ms.white,
        fontSize: size * 0.66,
        fontWeight: 700,
        letterSpacing: '-0.02em',
        translate: `0 ${(1 - Math.min(1, p)) * -size * 0.8}px`,
        opacity: Math.min(1, p * 2),
        scale: String(0.7 + 0.3 * p),
      }}
    >
      {MOTIF.zero}
    </div>
  );

/* ------------------------------------------------------------- the pad */

const PAD = { cx: 485, cy: 352, w: 230, h: 176, bind: 36 };

/** A perforation tear across the top of the page, as a clip-path. */
const TORN = (() => {
  const pts: string[] = ['0% 100%', '100% 100%'];
  const n = 18;
  for (let i = n; i >= 0; i--) pts.push(`${(i / n) * 100}% ${i % 2 ? 5 : 0}px`);
  return `polygon(${pts.join(', ')})`;
})();

const Page: React.FC<{ word: string; size: number; style?: React.CSSProperties }> = ({ word, size, style }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: PAD.bind,
      width: PAD.w,
      height: PAD.h - PAD.bind,
      background: ms.white,
      borderRadius: '0 0 20px 20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: size,
      fontWeight: 700,
      letterSpacing: '-0.035em',
      color: ms.ink,
      ...style,
    }}
  >
    {word}
  </div>
);

/** The day: a tear-off pad drops into the middle of the ring just before "tomorrow", and its "Today" page rips off. */
const Pad: React.FC<{ f: number; t: Times }> = ({ f, t }) => {
  const { fps } = useVideoConfig();
  const inAt = Math.max(1, t.T - 7);
  const enter = spring({ frame: f - inAt, fps, config: springs.settle, durationInFrames: 7 });
  const away = prog(f, t.A, t.A + 7, Easing.in(Easing.cubic));
  if (f < inAt) return null;
  const u = f - t.T;
  const lift = prog(u, 0, 3, Easing.out(Easing.quad));
  const fly = prog(u, 3, 13, Easing.in(Easing.quad));
  const page: React.CSSProperties = {
    transformOrigin: '50% 0%',
    transform: `translate3d(${fly * 200}px, ${-fly * 150}px, ${fly * 320}px) rotateZ(${fly * 34}deg) rotateX(${-lift * 24 - fly * 40}deg)`,
    opacity: 1 - prog(u, 8, 13),
    clipPath: u >= 3 ? TORN : undefined,
    boxShadow: lift > 0 ? `0 ${20 * lift}px ${40 * lift}px rgba(29,29,31,${0.16 * lift})` : 'none',
  };
  return (
    <div
      style={{
        position: 'absolute',
        left: PAD.cx - PAD.w / 2,
        top: PAD.cy - PAD.h / 2,
        width: PAD.w,
        height: PAD.h,
        perspective: 900,
        transform: `translateY(${(1 - enter) * -60}px) scale(${(0.8 + 0.2 * enter) * (1 - 0.3 * away)})`,
        opacity: Math.min(1, enter * 1.8) * (1 - away),
      }}
    >
      {[9, 4].map((d) => (
        <div key={d} style={{ position: 'absolute', left: 7 + d, right: 7 + d, top: PAD.bind, height: PAD.h - PAD.bind + d, background: ms.white, borderRadius: '0 0 20px 20px', border: `1px solid ${ms.line}`, boxSizing: 'border-box' }} />
      ))}
      <div style={{ position: 'absolute', inset: 0, borderRadius: 20, boxShadow: '0 30px 70px rgba(29,29,31,0.14), 0 6px 16px rgba(29,29,31,0.07)' }} />
      <Page word="Tomorrow" size={40} />
      <div style={{ position: 'absolute', left: 0, top: 0, width: PAD.w, height: PAD.bind + 1, background: ms.ink, borderRadius: '20px 20px 0 0' }}>
        {[0.27, 0.73].map((x) => (
          <div key={x} style={{ position: 'absolute', left: PAD.w * x - 7, top: PAD.bind / 2 - 7, width: 14, height: 14, borderRadius: '50%', background: '#48484a' }} />
        ))}
      </div>
      {fly < 1 ? <Page word="Today" size={48} style={{ ...page, borderTop: `1px solid ${ms.line}` }} /> : null}
    </div>
  );
};

/* ------------------------------------------------------------- the scene */

export const Again: React.FC<GraphicProps> = ({ at }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = timesFrom(at);

  // The runner.
  const phi = phiAt(f, t);
  const w = omega(Math.max(0, f - 1), t);
  const runnerOn = f < t.S;

  // The rewind's VHS layer (from the brake's end to the clunk on "start").
  const vhs = f >= t.R0 && f < t.S ? prog(f, t.R0, t.R0 + 3) : 0;

  // "start": a 0 drops on every card; the idea card's rim lights and a ring pulses off it.
  const zeroP = f < t.S - 1 ? 0 : spring({ frame: f - (t.S - 1), fps, config: { damping: 16, mass: 0.4, stiffness: 300 }, durationInFrames: 6 });
  const startRim = f >= t.S ? spring({ frame: f - t.S - 1, fps, config: springs.pop, durationInFrames: 12 }) : 0;
  const startRing = prog(f, t.S + 2, t.S + 20, Easing.out(Easing.cubic));

  // "all": cards sink into their pads (idea first, clockwise), the dial and pads fade.
  const floorFade = 1 - prog(f, t.A, t.A + 7);

  // The 0.
  const m = prog(f, t.M0, t.M1, inOut);
  const slam = spring({ frame: f - t.L, fps, config: springs.slam, durationInFrames: 12 });
  const zScale = f < t.L ? 1 + 0.07 * m : 1 + 0.07 * (1 - slam);
  const settled = f >= t.L + 12;
  const zColor = interpolateColors(m, [0, 1], [TRACK, ms.ink]);
  const echo = prog(f, t.L, t.L + 16, Easing.out(Easing.cubic));

  // Camera (2D, on top of the grind's fixed overview): a push toward the pad on the tear, a jittery
  // pull-back through the rewind, a hit on "start" and on the landing; identity from the landing on,
  // so the 0 rests exactly where ZERO says.
  const camS = f < t.S ? 1 + 0.04 * prog(f, t.T, t.T + 10, inOut) * (1 - prog(f, t.R0 + 2, t.S - 1, inOut)) : 1;
  const jit = vhs > 0 ? (random(`again-jit-${f}`) - 0.5) * 5 * vhs : 0;
  const hit1 = shake(f, t.S, 9, 9, 'again-start');
  const hit2 = shake(f, t.L, 5, 7, 'again-land');
  const camera = `translate(${jit + hit1.x + hit2.x}px, ${hit1.y + hit2.y}px) scale(${camS})`;

  /* the floor: track, lit lap, dial, pads and shadows, the runner and its trail (drawn as the grind draws them) */
  const STEP = 3;
  const track: React.ReactNode[] = [];
  const lit: React.ReactNode[] = [];
  // The lit lap is full when the grind hands over, and un-lights backwards through the rewind.
  const litTo = f < t.R0 ? 360 : 360 * (1 - prog(f, t.R0, t.S - 1, Easing.inOut(Easing.quad)));
  for (let a = 0; a < 360; a += STEP) {
    const p0 = proj(onRing(a));
    const p1 = proj(onRing(a + STEP));
    const sw = (RING.track * (p0.s + p1.s)) / 2;
    track.push(<line key={a} x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke={TRACK} strokeWidth={sw} strokeLinecap="round" />);
    if (a + STEP / 2 <= litTo && f < t.A) lit.push(<line key={`l${a}`} x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke="rgba(61,155,249,0.16)" strokeWidth={sw * 0.5} strokeLinecap="round" />);
  }
  const dial: React.ReactNode[] = [];
  for (let a = 12; a < 360; a += 12) {
    if (a % 72 === 0) continue;
    const p = proj(onRing(a));
    dial.push(<circle key={a} cx={p.x} cy={p.y} r={2.8 * p.s} fill={DIAL} />);
  }
  const ellipseAt = (c: V3, r: number) => {
    const mid = proj(c);
    const n = proj({ ...c, z: c.z - r });
    const fa = proj({ ...c, z: c.z + r });
    return { cx: mid.x, cy: mid.y, rx: r * mid.s, ry: Math.abs(n.y - fa.y) / 2 };
  };

  const cards = STATIONS.map((name, i) => {
    const clock = cardClock(i, f, t);
    const litP = interpolate(clock.local, [-1, 5], [0, 1], clamp);
    const passes = passFrames(i, Math.min(f, t.T + 2), t);
    const last = passes.length ? passes[passes.length - 1] : -99;
    const pulse = interpolate(f - last, [0, 2, 9], [0, 1, 0], clamp);
    const gather = prog(f, t.A + i, t.A + i + 5, Easing.in(Easing.quad));
    const foot = proj(onRing(stationAngle(i), RING.lift));
    const centre = proj(onRing(stationAngle(i), RING.lift + RING.card / 2));
    const scale = foot.s * (1 + pulse * 0.06) * (1 - gather);
    const size = BASE * foot.s;
    return { name, i, clock, litP, pulse, gather, foot, centre, scale, size };
  });

  const pads = cards.map((c) => {
    const e = ellipseAt(onRing(stationAngle(c.i)), 34);
    const shadow = ellipseAt(onRing(stationAngle(c.i)), 92);
    const on = c.litP > 0.5;
    return (
      <g key={c.i} opacity={floorFade}>
        <ellipse cx={shadow.cx} cy={shadow.cy} rx={shadow.rx} ry={shadow.ry} fill="url(#again-shadow)" opacity={1 - c.gather} />
        <ellipse cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} fill={on ? 'rgba(86,204,242,0.22)' : ms.white} stroke={on ? ms.logo.b : '#c7c7cc'} strokeWidth={2.4 * proj(onRing(stationAngle(c.i))).s} />
      </g>
    );
  });

  // The trail is drawn motion blur, as in the grind: its length follows the speed, behind the runner whichever way it runs.
  const trailDeg = Math.min(250, Math.abs(w) * 5.5);
  const dir = w >= 0 ? 1 : -1;
  const TRAIL_N = 34;
  const trail: React.ReactNode[] = [];
  if (runnerOn && trailDeg > 1.5) {
    for (let k = 0; k < TRAIL_N; k++) {
      const a0 = phi - dir * (trailDeg - (trailDeg * k) / TRAIL_N);
      const a1 = phi - dir * (trailDeg - (trailDeg * (k + 1)) / TRAIL_N);
      const p0 = proj(onRing(a0, 2));
      const p1 = proj(onRing(a1, 2));
      const u = (k + 1) / TRAIL_N;
      const sw = RING.track * ((p0.s + p1.s) / 2) * (0.3 + 0.7 * u);
      const col = interpolateColors(u, [0, 0.6, 1], [ms.logo.a, ms.logo.b, ms.logo.c]);
      trail.push(
        <g key={k}>
          <line x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke={ms.logo.a} strokeOpacity={0.16 * Math.pow(u, 1.2)} strokeWidth={sw * 2.6} strokeLinecap="round" />
          <line x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke={col} strokeOpacity={Math.pow(u, 1.5)} strokeWidth={sw * 1.05} strokeLinecap="round" />
        </g>,
      );
    }
  }
  const head = proj(onRing(phi, 2));

  const cardNodes = cards
    .slice()
    .sort((a, b) => b.centre.z - a.centre.z)
    .map((c) => {
      if (c.scale <= 0.01) return null;
      const { local, long, drain } = c.clock;
      const isIdea = c.i === 0;
      return (
        <div
          key={c.name}
          style={{
            position: 'absolute',
            left: c.foot.x - BASE / 2,
            top: c.foot.y - BASE,
            width: BASE,
            height: BASE,
            transformOrigin: '50% 100%',
            transform: `scale(${c.scale})`,
            opacity: 1 - c.gather * c.gather,
          }}
        >
          {c.pulse > 0 ? <Ring p={0.3 + 0.7 * (1 - c.pulse)} radius={92} width={2.5} color={ms.logo.a} /> : null}
          {isIdea ? <Ring p={startRing} radius={98} /> : null}
          {/* colour fringes while the tape rewinds */}
          {vhs > 0 ? (
            <>
              <div style={{ ...fill, borderRadius: RADIUS, background: 'rgba(8,192,230,0.5)', translate: `${7 * vhs}px 0`, opacity: vhs }} />
              <div style={{ ...fill, borderRadius: RADIUS, background: 'rgba(255,59,90,0.42)', translate: `${-7 * vhs}px 0`, opacity: vhs }} />
            </>
          ) : null}
          <CardFace lit={c.litP} start={isIdea ? startRim : 0} clip={c.name === 'film'}>
            {c.name === 'idea' ? <IdeaArt t={local} frame={f} pulse={c.pulse} /> : null}
            {c.name === 'film' ? <FilmArt t={local} long={long} drain={drain} /> : null}
            {c.name === 'post' ? <PostArt t={local} drain={drain} /> : null}
            {c.name === 'reply' ? <ReplyArt t={local} frame={f} lit={c.litP} /> : null}
            {c.name === 'numbers' ? <NumbersArt t={local} drain={drain} pulse={c.pulse} lit={c.litP} /> : null}
          </CardFace>
        </div>
      );
    });

  // The 0s dropped on "start" sit on each card's top-right corner (the views card shows its own 0).
  const zeros = cards
    .filter((c) => c.name !== 'numbers')
    .map((c) => {
      const s = c.size * (1 - c.gather);
      if (s < 2) return null;
      const x = c.foot.x + s / 2 - 10;
      const y = c.foot.y - s + 10;
      return <Zero key={`z${c.i}`} p={zeroP * (1 - c.gather)} x={x} y={y} size={Math.max(46, Math.min(56, 50 * c.foot.s))} />;
    });

  const content = (
    <div style={{ position: 'absolute', inset: 0 }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <defs>
          <radialGradient id="again-shadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(29,29,31,0.13)" />
            <stop offset="100%" stopColor="rgba(29,29,31,0)" />
          </radialGradient>
          <radialGradient id="again-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(86,204,242,0.6)" />
            <stop offset="45%" stopColor="rgba(61,155,249,0.22)" />
            <stop offset="100%" stopColor="rgba(37,110,255,0)" />
          </radialGradient>
          <radialGradient id="again-dot" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor={ms.logo.a} />
            <stop offset="52%" stopColor={ms.logo.b} />
            <stop offset="100%" stopColor={ms.logo.c} />
          </radialGradient>
        </defs>
        {echo > 0 && echo < 1 ? (
          <g transform={`translate(${CX} ${CY}) scale(${1 + 0.28 * echo}) translate(${-CX} ${-CY})`}>
            <path d={ringToZero(1)} fill="none" stroke={ms.ink} strokeWidth={3} opacity={0.22 * (1 - echo)} />
          </g>
        ) : null}
        {f < t.M0 ? (
          track
        ) : settled ? (
          <text x={ZX} y={ZY} fontFamily={font.sans} fontWeight={700} fontSize={ZERO.size} letterSpacing="-0.04em" fill={ms.ink}>
            {MOTIF.zero}
          </text>
        ) : (
          <g transform={`translate(${CX} ${CY}) scale(${zScale}) translate(${-CX} ${-CY})`}>
            <path d={ringToZero(m)} fill={zColor} fillRule="evenodd" />
          </g>
        )}
        {lit}
        {floorFade > 0 ? <g opacity={floorFade}>{dial}</g> : null}
        {floorFade > 0 ? pads : null}
        {runnerOn ? (
          <g>
            {trail}
            <circle cx={head.x} cy={head.y} r={40 * head.s} fill="url(#again-glow)" />
            <circle cx={head.x} cy={head.y} r={13 * head.s} fill="url(#again-dot)" />
            <circle cx={head.x - 3.5 * head.s} cy={head.y - 3.5 * head.s} r={3.6 * head.s} fill="rgba(255,255,255,0.85)" />
          </g>
        ) : null}
      </svg>
      {cardNodes}
      {zeros}
      <Pad f={f} t={t} />
    </div>
  );

  const shot = (clip?: string, dx = 0, key?: string) => (
    <div key={key} style={{ position: 'absolute', inset: 0, clipPath: clip }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translateX(${dx}px) ${camera}`, transformOrigin: `${PAD.cx}px ${PAD.cy}px` }}>{content}</div>
    </div>
  );

  // The tracking band rolls down the panel while the tape rewinds; inside it the picture slips sideways.
  const bandH = 66;
  const bandY = vhs > 0 ? ((f - t.R0) * 47) % (H + bandH) - bandH / 2 : 0;
  const rect = (y0: number, y1: number) => `polygon(-300px ${y0}px, ${W + 300}px ${y0}px, ${W + 300}px ${y1}px, -300px ${y1}px)`;

  // Everything stays inside the panel with the grind's soft feathered edge.
  const feather = 'linear-gradient(to right, transparent 0px, #000 34px, #000 calc(100% - 34px), transparent 100%)';
  const featherV = 'linear-gradient(to bottom, transparent 0px, #000 26px, #000 calc(100% - 26px), transparent 100%)';

  // Sound.
  const lapTicks = STATIONS.flatMap((_, k) => passFrames(k, t.T + 2, t).map((p) => ({ p, k })));
  const rewTicks: number[] = [];
  for (let x = t.R0 + 2, gap = 4; x < t.S - 1; x += gap, gap = Math.max(1.6, gap * 0.82)) rewTicks.push(Math.round(x));

  return (
    <Panel
      drift={false}
      sfx={
        <>
          {lapTicks.map(({ p, k }, i) => <Sfx key={`lap${i}`} src={asmr.tick(k)} at={p} volume={0.1} />)}
          <Sfx src={asmr.swishSoft} at={Math.max(0, t.T - 7)} volume={0.14} />
          <Sfx src={asmr.swish} at={t.T - 1} volume={0.22} />
          <Sfx src={asmr.tap(1)} at={t.T + 3} volume={0.32} />
          <Sfx src={asmr.swishLong} at={t.R0} volume={0.14} />
          {rewTicks.map((x, i) => <Sfx key={`rew${i}`} src={asmr.tick(i)} at={x} volume={0.08 + 0.08 * (i / Math.max(1, rewTicks.length))} />)}
          <Sfx src={asmr.thump} at={t.S} volume={0.5} />
          <Sfx src={asmr.tick(3)} at={t.S + 2} volume={0.26} />
          <Sfx src={asmr.swishSoft} at={t.A} volume={0.18} />
          <Sfx src={asmr.thump} at={t.L} volume={0.55} />
        </>
      }
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: W,
          height: H,
          overflow: 'hidden',
          WebkitMaskImage: `${feather}, ${featherV}`,
          WebkitMaskComposite: 'source-in',
          maskImage: `${feather}, ${featherV}`,
          maskComposite: 'intersect',
        }}
      >
        {vhs > 0 ? (
          <>
            {shot(rect(-300, bandY), 0, 'above')}
            {shot(rect(bandY, bandY + bandH), 18 * vhs, 'band')}
            {shot(rect(bandY + bandH, H + 300), 0, 'below')}
            {/* scanlines, feathered to the loop */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'repeating-linear-gradient(0deg, rgba(29,29,31,0.07) 0px, rgba(29,29,31,0.07) 2px, rgba(29,29,31,0) 2px, rgba(29,29,31,0) 5px)',
                WebkitMaskImage: 'radial-gradient(ellipse 52% 54% at 50% 55%, #000 55%, transparent 100%)',
                maskImage: 'radial-gradient(ellipse 52% 54% at 50% 55%, #000 55%, transparent 100%)',
                opacity: vhs,
              }}
            />
            {/* the tracking band's noise */}
            {Array.from({ length: 5 }, (_, i) => {
              const y = bandY + random(`again-ny-${f}-${i}`) * bandH;
              const x0 = 60 + random(`again-nx-${f}-${i}`) * (W - 360);
              const len = 120 + random(`again-nl-${f}-${i}`) * 260;
              return y > 0 && y < H ? <div key={i} style={{ position: 'absolute', left: x0, top: y, width: len, height: 2 + (i % 2), background: i % 2 ? 'rgba(29,29,31,0.22)' : 'rgba(255,255,255,0.95)', opacity: vhs }} /> : null;
            })}
          </>
        ) : (
          shot()
        )}
      </div>
      {/* the rewind mark, like a VCR's on-screen display */}
      {vhs > 0 ? (
        <svg width={112} height={60} viewBox="0 0 112 60" style={{ position: 'absolute', left: 40, top: 34, opacity: vhs * (Math.floor((f - t.R0) / 5) % 2 === 0 ? 1 : 0.55) }}>
          <path d="M52 8 L12 30 L52 52 Z" fill={ms.ink} stroke={ms.ink} strokeWidth={6} strokeLinejoin="round" />
          <path d="M100 8 L60 30 L100 52 Z" fill={ms.ink} stroke={ms.ink} strokeWidth={6} strokeLinejoin="round" />
        </svg>
      ) : null}
    </Panel>
  );
};
