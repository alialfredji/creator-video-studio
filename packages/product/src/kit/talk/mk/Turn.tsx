import React, { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, Easing, interpolate, random, spring, useCurrentFrame } from 'remotion';
import { Backdrop } from '../../../Backdrop';
import { loadMySocialFonts } from '../../../fonts';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { font, logoGradient } from '../../../theme';
import { kitTheme } from '../../theme';
import { BOX, CANVAS, Stage, clamp, springs } from './common';

/**
 * Turn — "Not even / the best part." The film's turn, two-thirds in, and its
 * one dark beat (the launch film's power-up is the only other time the ground
 * goes to night).
 *
 * Hard cut to night. "Not even" slams down from the lens and the camera takes
 * the hit; "the best part." slams under it. The two lines are one justified
 * lockup, both exactly the same width. The full stop lights up last, a point
 * of the mark's light in the dark. A still read while the camera leans toward
 * it; the full stop beats twice (lub, dub), each beat rippling across the
 * grid; the camera draws back a breath, then punches through the full stop:
 * the letters tear past the lens, the grid streaks, and the dot opens like an
 * iris onto daylight. The last frame is the house's light ground, so the cut
 * into the next (light) scene lands on the same ground.
 *
 * The full stop's position is measured, not guessed: the line is measured in
 * BR Sonoma (canvas measureText, behind delayRender until the face is in), so
 * the camera aims exactly at the dot at any zoom.
 *
 * Sound: a soft thump on each slam, a small pop as the full stop lights, a
 * near-silent read (two faint heartbeat thumps), then a cinematic whoosh that
 * swells under the heartbeat and peaks on the cut.
 */
export const LEN = 50;

/* ------------------------------------------------------------- timeline */

/** Each line leaves the lens at FLY, lands at HIT, from SLAM× its size. */
const FLY = [-0.5, 3];
const HIT = [3, 7];
const SLAM = [2.0, 1.7];
/** In-flight fade: share of the flight a line takes to reach full opacity. */
const FADE = [0.2, 0.4];
/** The full stop lights up. */
const LIGHT = 9;
/** Its heartbeat: lub, dub. */
const BEATS = [28, 33];
const BEAT_AMP = [0.4, 0.62];
/** The camera draws back a breath before the punch. */
const INHALE = 36;
/** The camera punches through the full stop from here, and is through it on the last frame (END). */
const PUNCH = 40;
/**
 * The punch completes on the scene's last frame, not on the cut: Remotion
 * clamps time to a composition's last frame, so a scene rendered on its own
 * never sees LEN − 1 + ε, and with motion blur off the last frame is exactly
 * LEN − 1. Either way the last frame is all daylight.
 */
const END = LEN - 1;
/** Camera scale on the last frame: the full stop is far bigger than the frame. */
const ZOOM = 200;
const FPS = 30;
/** Its moments, for fitting it to a voice-over (lib/Warp). */
export const SYNC = { hits: HIT, light: LIGHT, beats: BEATS, inhale: INHALE, punch: PUNCH } as const;

/* ----------------------------------------------------------------- type */

const night = kitTheme('night');
const CX = CANVAS.width / 2;
/** The lockup sits on the middle of the safe box. */
const CY = BOX.top + BOX.height / 2;
/** Where the punch carries the full stop: the middle of the frame, so it covers every corner soonest. */
const AIM = { x: CANVAS.width / 2, y: CANVAS.height / 2 };

const TRACK = -0.045;
/** Tracking in flight: the line tightens as it lands. */
const TRACK_FLY = -0.012;
/** The full stop's diameter and the gap before it, in em of its line (the font's own period is ~0.19 em, ~0.06 em off the t). */
const STOP = 0.2;
const STOP_GAP = 0.03;
/** The lockup's width, inside BOX.width (940). */
const WIDTH = 860;
const MAX_SIZE = 224;
/** Gap from a baseline to the next line's ascenders, in the next line's em. */
const LEADING = 0.24;

type Line = { text: string; size: number; adv: number; n: number; baseline: number; tail: number };
type Layout = { lines: Line[]; stop: boolean; dot: { x: number; y: number; d: number }; asc: number; desc: number };

/* ---------------------------------------------------- measuring the type */

let typeReady = false;
const whenTypeReady = loadMySocialFonts()
  .then(() => {
    typeReady = true;
  })
  .catch(() => {
    typeReady = true;
  });

/** Holds the frame until BR Sonoma is in, so the line is measured in its own face (once, outside the motion blur). */
const useTypeReady = () => {
  const [ready, setReady] = useState(typeReady);
  const [handle] = useState(() => (typeReady ? null : delayRender('Turn: measuring the line in BR Sonoma')));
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

/**
 * The lockup: every line set to the same width (the last one including its
 * full stop), stacked on tight leading and centred on the safe box. Fallbacks
 * are BR Sonoma Bold's own metrics (upm 1000: ascent 974, descent 234, cap
 * 700, ascender 730) for the one render before the face is in.
 */
const layOut = (text: string, ready: boolean): Layout => {
  const rows = text.split('\n');
  const last = rows.length - 1;
  const stop = rows[last].endsWith('.');
  const words = rows.map((l, i) => (i === last && stop ? l.slice(0, -1) : l));
  const m = (s: string) => (ready ? measure(s) : null);
  const H = m('H');
  const h = m('h');
  const asc = H && H.fontBoundingBoxAscent ? H.fontBoundingBoxAscent / PX : 0.974;
  const desc = H && H.fontBoundingBoxDescent ? H.fontBoundingBoxDescent / PX : 0.234;
  const cap = H && H.actualBoundingBoxAscent ? H.actualBoundingBoxAscent / PX : 0.7;
  const ascender = h && h.actualBoundingBoxAscent ? h.actualBoundingBoxAscent / PX : 0.73;
  const advs = words.map((w) => {
    const r = m(w);
    return r ? r.width / PX : w.length * 0.55;
  });
  const ns = words.map((w) => [...w].length);
  const tails = words.map((_, i) => (i === last ? STOP_GAP + STOP : 0));
  const unit = words.map((_, i) => Math.max(0.5, advs[i] + Math.max(0, ns[i] - 1) * TRACK + tails[i]));
  const W = Math.min(WIDTH, ...unit.map((u) => u * MAX_SIZE));
  const sizes = unit.map((u) => W / u);
  const base: number[] = [];
  sizes.forEach((s, i) => base.push(i === 0 ? cap * s : base[i - 1] + (LEADING + ascender) * s));
  const top = CY - base[last] / 2;
  const lines = words.map((w, i) => ({ text: w, size: sizes[i], adv: advs[i], n: ns[i], baseline: top + base[i], tail: tails[i] }));
  const d = STOP * sizes[last];
  return { lines, stop, dot: { x: CX + W / 2 - d / 2, y: lines[last].baseline - d / 2, d }, asc, desc };
};

/* -------------------------------------------------------------- motion */

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A heartbeat: up in `rise` frames, down with time constant `fall`. */
const bump = (x: number, rise = 2, fall = 3.2) => (x <= 0 ? 0 : x < rise ? Math.sin((x / rise) * (Math.PI / 2)) : Math.exp(-(x - rise) / fall));

/** Smooth noise in [-1, 1]: random at whole steps, eased between, so motion-blur sub-frames agree. */
const wobble = (seed: string, t: number) => {
  const i = Math.floor(t);
  const a = random(`${seed}-${i}`) * 2 - 1;
  const b = random(`${seed}-${i + 1}`) * 2 - 1;
  return a + (b - a) * ((1 - Math.cos((t - i) * Math.PI)) / 2);
};

/** One line's slam: scale from the lens, fade in, tracking tightening, the squash and "heat" after it lands. */
const slam = (f: number, i: number) => {
  const at = FLY[i];
  const hit = HIT[i];
  if (f <= at) return { s: SLAM[i], o: 0, heat: 0, track: TRACK_FLY };
  if (f < hit) {
    const k = (f - at) / (hit - at);
    const e = Math.pow(k, 1.6);
    return { s: Math.pow(SLAM[i], 1 - e), o: Math.min(1, k / FADE[i]), heat: 0, track: TRACK_FLY + (TRACK - TRACK_FLY) * e };
  }
  const x = f - hit;
  return { s: 1 - 0.035 * Math.exp(-x / 3) * Math.sin(x * 1.15), o: 1, heat: Math.exp(-x / 4.5), track: TRACK };
};

/** The camera takes each hit: a shake that decays in a few frames. */
const quake = (f: number) => {
  const env = (hit: number, amp: number) => (f < hit ? 0 : amp * Math.exp(-(f - hit) / 3.2));
  const a = env(HIT[0], 18) + env(HIT[1], 10);
  if (a < 0.05) return { x: 0, y: 0 };
  return { x: a * wobble('turn-qx', f * 1.8), y: a * wobble('turn-qy', f * 1.8) };
};

type Cam = { s: number; tx: number; ty: number; u: number };

/**
 * The camera, as one transform about the full stop's resting centre O:
 * p → O + (tx, ty) + s·(p − O). A slow lean in while the line is read, a
 * breath back, then the punch: an accelerating zoom (×ZOOM by the cut) that
 * also carries the full stop to the middle of the frame.
 */
const camera = (f: number, L: Layout): Cam => {
  const q = quake(f);
  const lean = interpolate(f, [HIT[1], PUNCH], [1, 1.03], clamp);
  const breath = 1 - 0.022 * interpolate(f, [INHALE, PUNCH], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const u = interpolate(f, [PUNCH, END], [0, 1], clamp);
  const zoom = Math.pow(ZOOM, Math.pow(u, 1.9));
  const carry = interpolate(u, [0, 0.78], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return { s: lean * breath * zoom, tx: q.x + (AIM.x - L.dot.x) * carry, ty: q.y + (AIM.y - L.dot.y) * carry, u };
};

/** Where a resting world point is on the canvas under the camera. */
const view = (cam: Cam, L: Layout, x: number, y: number) => ({ x: L.dot.x + cam.tx + cam.s * (x - L.dot.x), y: L.dot.y + cam.ty + cam.s * (y - L.dot.y) });

/** The full stop: lights with an overshoot, beats twice, contracts on the breath, glows. */
const stopState = (f: number) => {
  const lit = Math.max(0, spring({ frame: f - LIGHT, fps: FPS, config: springs.dot, durationInFrames: 16 }));
  const beat = BEATS.reduce((n, at, k) => n + BEAT_AMP[k] * bump(f - at), 0);
  const inhale = interpolate(f, [INHALE, PUNCH - 1, PUNCH + 2], [0, 1, 0], clamp);
  const flare = f < LIGHT ? 0 : Math.exp(-(f - LIGHT) / 5);
  return {
    lit,
    beat,
    inhale,
    flare,
    scale: lit * (1 + beat) * (1 - 0.22 * inhale),
    glow: Math.min(1, lit) * (1 + 1.8 * flare + 1.6 * beat) * (1 - 0.45 * inhale),
  };
};

/** Rings across the grid: the two hits from their lines, the light and the beats from the full stop. */
const wavesOf = (L: Layout) => {
  const mid = (i: number) => L.lines[Math.min(i, L.lines.length - 1)].baseline - 0.35 * L.lines[Math.min(i, L.lines.length - 1)].size;
  return [
    { at: HIT[0], x: CX, y: mid(0), amp: 1, v: 95 },
    { at: HIT[1], x: CX, y: mid(1), amp: 0.6, v: 85 },
    { at: LIGHT, x: L.dot.x, y: L.dot.y, amp: 0.3, v: 60 },
    { at: BEATS[0], x: L.dot.x, y: L.dot.y, amp: 0.45, v: 70 },
    { at: BEATS[1], x: L.dot.x, y: L.dot.y, amp: 0.7, v: 70 },
  ];
};

/* -------------------------------------------------------------- layers */

const GRID = 96;
const ARM = 7;
/** The night grid as single crosses (the kit's crosshair pattern, same pitch and phase), with spares right of the frame for the punch's carry. */
const CROSSES = (() => {
  const out: Array<{ x: number; y: number; k: string }> = [];
  for (let i = -1; i <= 17; i++) for (let j = -1; j <= 20; j++) out.push({ x: GRID / 2 + i * GRID, y: GRID / 2 + j * GRID, k: `${i}:${j}` });
  return out;
})();

const n1 = (v: number) => v.toFixed(1);

/** The night: ground, the grid (rippling on each hit and beat, streaking on the punch), the full stop's light behind the type. */
const Night: React.FC<{ L: Layout }> = ({ L }) => {
  const f = useCurrentFrame();
  const cam = camera(f, L);
  const prev = camera(f - 0.7, L);
  const st = stopState(f);
  const waves = wavesOf(L);
  const speed = smooth(0, 0.25, cam.u);
  const arm = ARM * Math.min(2.2, Math.sqrt(cam.s));

  const crosses: React.ReactNode[] = [];
  for (const p of CROSSES) {
    let I = 0;
    let dx = 0;
    let dy = 0;
    for (const w of waves) {
      const t = f - w.at;
      if (t < 0 || t > 30) continue;
      const vx = p.x - w.x;
      const vy = p.y - w.y;
      const d = Math.hypot(vx, vy) || 1;
      const k = w.amp * Math.exp(-((d - w.v * t) ** 2) / (2 * 55 * 55)) * Math.exp(-t / 12);
      I += k;
      dx += (vx / d) * 9 * k;
      dy += (vy / d) * 9 * k;
    }
    const at = view(cam, L, p.x + dx, p.y + dy);
    const from = cam.u > 0 ? view(prev, L, p.x + dx, p.y + dy) : at;
    const minX = Math.min(at.x, from.x);
    const maxX = Math.max(at.x, from.x);
    const minY = Math.min(at.y, from.y);
    const maxY = Math.max(at.y, from.y);
    if (maxX < -40 || minX > CANVAS.width + 40 || maxY < -40 || minY > CANVAS.height + 40) continue;
    const a = Math.min(0.55, 0.05 + 0.32 * Math.min(1, I) + 0.22 * speed);
    const streak = cam.u > 0 ? ` M ${n1(from.x)} ${n1(from.y)} L ${n1(at.x)} ${n1(at.y)}` : '';
    crosses.push(
      <path
        key={p.k}
        d={`M ${n1(at.x - arm)} ${n1(at.y)} H ${n1(at.x + arm)} M ${n1(at.x)} ${n1(at.y - arm)} V ${n1(at.y + arm)}${streak}`}
        stroke={`rgba(255,255,255,${a.toFixed(3)})`}
        strokeWidth={1.25 + 1.5 * speed}
        strokeLinecap="round"
        fill="none"
      />,
    );
  }

  const C = view(cam, L, L.dot.x, L.dot.y);
  const r = (L.dot.d / 2) * cam.s;
  const glow = L.stop ? st.glow : 0;
  // Each line's landing throws a cool light on the ground behind it.
  const impacts = L.lines.slice(0, 2).map((line, i) => {
    const heat = slam(f, i).heat;
    if (heat < 0.02) return null;
    const c = view(cam, L, CX, line.baseline - 0.35 * line.size);
    return (
      <AbsoluteFill
        key={`hit${i}`}
        style={{ background: `radial-gradient(ellipse ${n1(WIDTH * 0.62 * cam.s)}px ${n1(line.size * 0.95 * cam.s)}px at ${n1(c.x)}px ${n1(c.y)}px, rgba(150,195,255,${(0.17 * heat).toFixed(3)}) 0%, rgba(150,195,255,0) 100%)` }}
      />
    );
  });
  const pings = [
    { at: LIGHT, grow: 60, a: 0.35 },
    { at: BEATS[0], grow: 110, a: 0.5 },
    { at: BEATS[1], grow: 160, a: 0.65 },
  ];
  const flareA = L.stop ? Math.min(1, st.lit) * (0.6 * st.flare + 0.75 * st.beat) * (1 - st.inhale) : 0;

  return (
    <AbsoluteFill style={{ background: `${night.ground}, ${night.base}` }}>
      <svg width={CANVAS.width} height={CANVAS.height} style={{ position: 'absolute', inset: 0 }}>
        {crosses}
      </svg>
      {impacts}
      {glow > 0.01 ? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle ${n1(170 + 70 * glow + 2 * r)}px at ${n1(C.x)}px ${n1(C.y)}px, rgba(61,155,249,${Math.min(0.5, 0.26 * glow).toFixed(3)}) 0%, rgba(37,110,255,${Math.min(0.2, 0.1 * glow).toFixed(3)}) 40%, rgba(37,110,255,0) 72%)`,
          }}
        />
      ) : null}
      {L.stop ? (
        <svg width={CANVAS.width} height={CANVAS.height} style={{ position: 'absolute', inset: 0 }}>
          {pings.map((p) => {
            const x = f - p.at;
            if (x < 0 || x > 18) return null;
            const k = x / 18;
            return (
              <circle
                key={p.at}
                cx={C.x}
                cy={C.y}
                r={r + p.grow * (1 - Math.pow(1 - k, 3))}
                fill="none"
                stroke={`rgba(86,204,242,${(p.a * Math.pow(1 - k, 1.6)).toFixed(3)})`}
                strokeWidth={2.5}
              />
            );
          })}
        </svg>
      ) : null}
      {flareA > 0.01 ? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse ${n1(230 + 260 * (st.flare + st.beat))}px 3.5px at ${n1(C.x)}px ${n1(C.y)}px, rgba(210,238,255,${Math.min(0.85, flareA).toFixed(3)}) 0%, rgba(86,204,242,${Math.min(0.5, 0.5 * flareA).toFixed(3)}) 35%, rgba(86,204,242,0) 100%)`,
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

/** The lockup, in canvas coordinates (the wrapper undoes the safe box's offset), under the camera. */
const Type: React.FC<{ L: Layout }> = ({ L }) => {
  const f = useCurrentFrame();
  const cam = camera(f, L);
  if (cam.s > 40) return null;
  const fade = interpolate(cam.u, [0.45, 0.7], [1, 0], clamp);
  // Speed blur on the punch (screen px, undone by the zoom), so the blur samples read as one smear, not six copies.
  const smear = (22 * smooth(0.03, 0.35, cam.u)) / cam.s;
  const bft = (size: number) => (size * (1 + L.asc - L.desc)) / 2;
  return (
    <div
      style={{
        position: 'absolute',
        left: -BOX.left,
        top: -BOX.top,
        width: CANVAS.width,
        height: CANVAS.height,
        transformOrigin: `${L.dot.x}px ${L.dot.y}px`,
        transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})`,
        opacity: fade,
        filter: smear > 0.05 ? `blur(${smear.toFixed(2)}px)` : undefined,
      }}
    >
      {L.lines.map((line, i) => {
        const sl = slam(f, Math.min(i, FLY.length - 1));
        if (sl.o <= 0) return null;
        const w = line.size * (line.adv + Math.max(0, line.n - 1) * sl.track + line.tail);
        const left = CX - w / 2;
        const top = line.baseline - bft(line.size);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left,
              top,
              height: line.size,
              fontFamily: font.sans,
              fontSize: line.size,
              lineHeight: `${line.size}px`,
              fontWeight: 700,
              letterSpacing: `${sl.track}em`,
              fontKerning: 'normal',
              whiteSpace: 'pre',
              color: night.ink,
              opacity: sl.o,
              transformOrigin: `${w / 2}px ${bft(line.size) - 0.35 * line.size}px`,
              transform: `scale(${sl.s})`,
              textShadow: sl.heat > 0.02 ? `0 0 ${n1(0.28 * line.size)}px rgba(200,228,255,${(0.5 * sl.heat).toFixed(3)})` : undefined,
            }}
          >
            {line.text}
          </div>
        );
      })}
    </div>
  );
};

/**
 * The full stop and the punch through it: the dot (the mark's gradient,
 * glowing), the light it throws on the dark as the camera closes in, and the
 * iris of daylight that opens inside it: the house's light ground, which
 * fills the frame on the last frame. The disc's and the iris's edges are
 * feathered by masks while they race outward, so the motion-blur samples
 * blend into one soft edge instead of banding.
 */
const Light: React.FC<{ L: Layout }> = ({ L }) => {
  const f = useCurrentFrame();
  const cam = camera(f, L);
  const st = stopState(f);
  const u = cam.u;
  const scale = L.stop ? st.scale : smooth(0, 0.3, u);
  const r = (L.dot.d / 2) * scale * cam.s;
  if (r < 0.3) return null;
  const C = view(cam, L, L.dot.x, L.dot.y);
  const at = `${n1(C.x)}px ${n1(C.y)}px`;
  const g = L.stop ? Math.max(st.glow, 1 + 2 * u) : 1 + 2 * u;
  const D = Math.min(2 * r, 150);
  // Light on the dark: white-cyan at the disc's edge, the mark's blue beyond, the corners stay night until the disc is near.
  const bloom = interpolate(u, [0.1, 0.8], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  // The iris: daylight opens inside the disc, leaving a ring of the mark's gradient that sweeps out past the frame.
  const open = 0.86 * interpolate(u, [0.48, 0.9], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) }) + 0.14 * smooth(0.9, 1, u);
  const rin = r * open;
  const world = interpolate(u, [0.5, 1], [1.35, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const rim = 1 - smooth(0.84, 0.97, u);
  const flash = interpolate(u, [0.8, 0.93, 1], [0, 0.55, 0.08], clamp);
  const streak = bloom * (1 - smooth(0.6, 0.85, u));
  const feather = u > 0 ? 3 + 9 * smooth(0.3, 0.8, u) : 0;
  // While the dot is small and racing to the middle, a little blur so the blur samples merge into one smear.
  const smear = 7 * smooth(0.12, 0.35, u) * (1 - smooth(0.55, 0.75, u));
  const mask = (img: string): React.CSSProperties => ({ maskImage: img, WebkitMaskImage: img });

  return (
    <AbsoluteFill>
      {bloom > 0.005 ? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at ${at}, rgba(225,244,255,${(0.85 * bloom).toFixed(3)}) ${n1(r)}px, rgba(86,204,242,${(0.5 * bloom).toFixed(3)}) ${n1(r * 1.12 + 12)}px, rgba(37,110,255,${(0.28 * bloom).toFixed(3)}) ${n1(r * 1.6 + 70)}px, rgba(37,110,255,0) ${n1(r * 2.4 + 220)}px)`,
          }}
        />
      ) : null}
      {streak > 0.01 ? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse ${n1(360 + 3 * r)}px ${n1(4 + 0.05 * r)}px at ${at}, rgba(230,246,255,${(0.75 * streak).toFixed(3)}) 0%, rgba(86,204,242,${(0.4 * streak).toFixed(3)}) 40%, rgba(86,204,242,0) 100%)`,
          }}
        />
      ) : null}
      {/* The glow (the night theme's, brighter on flares and beats) and the disc are separate: a mask would clip the glow. */}
      <div
        style={{
          position: 'absolute',
          left: C.x - r,
          top: C.y - r,
          width: 2 * r,
          height: 2 * r,
          borderRadius: '50%',
          boxShadow: `0 0 ${n1(0.5 * D * g)}px ${n1(0.08 * D * g)}px rgba(61,155,249,${Math.min(0.9, 0.55 * g).toFixed(3)}), 0 0 ${n1(1.4 * D * g)}px rgba(37,110,255,${Math.min(0.7, 0.35 * g).toFixed(3)})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: C.x - r,
          top: C.y - r,
          width: 2 * r,
          height: 2 * r,
          borderRadius: '50%',
          background: logoGradient,
          filter: smear > 0.1 ? `blur(${smear.toFixed(2)}px)` : undefined,
          ...(feather > 0 ? mask(`radial-gradient(circle closest-side at 50% 50%, #000 ${100 - feather}%, transparent 100%)`) : {}),
        }}
      />
      {rin > 0.5 ? (
        <AbsoluteFill style={mask(`radial-gradient(circle ${n1(rin)}px at ${at}, #000 ${open >= 0.999 ? 100 : 80}%, transparent 100%)`)}>
          <AbsoluteFill style={{ transformOrigin: at, transform: `scale(${world.toFixed(4)})` }}>
            <Backdrop />
          </AbsoluteFill>
          {rim > 0.01 ? (
            <AbsoluteFill
              style={{
                background: `radial-gradient(circle ${n1(rin)}px at ${at}, rgba(255,255,255,0) 35%, rgba(255,255,255,${(0.85 * rim).toFixed(3)}) 92%)`,
              }}
            />
          ) : null}
        </AbsoluteFill>
      ) : null}
      {flash > 0.005 ? (
        <AbsoluteFill style={{ background: `radial-gradient(circle at ${at}, rgba(255,255,255,${flash.toFixed(3)}) 0%, rgba(255,255,255,${(flash * 0.45).toFixed(3)}) 75%)` }} />
      ) : null}
    </AbsoluteFill>
  );
};

/* --------------------------------------------------------------- scene */

export const Turn: React.FC<{ text?: string }> = ({ text = 'Not even\nthe best part.' }) => {
  const ready = useTypeReady();
  const L = useMemo(() => layOut(text, ready), [text, ready]);
  const frame = useCurrentFrame();
  // Motion blur through the slam and the punch, off for the light flood (the last 3 frames): multi-sample blur
  // quantises soft gradients into visible rings, and the flood is one big soft gradient. Stage now rounds blur to 5
  // samples, whose 8-bit opacities sum exactly, so switching it off no longer steps the brightness (director, 2026-10-11).
  const blur = frame < END - 2 ? 6 : 0;
  return (
    <Stage
      drift={false}
      blur={blur}
      back={<Night L={L} />}
      front={<Light L={L} />}
      sfx={
        <>
          <Sfx src={asmr.thump} at={HIT[0]} volume={0.45} />
          <Sfx src={asmr.thump} at={HIT[1]} volume={0.26} />
          <Sfx src={asmr.pop(4)} at={LIGHT} volume={0.2} />
          <Sfx src={asmr.thump} at={BEATS[0]} volume={0.1} />
          <Sfx src={asmr.thump} at={BEATS[1]} volume={0.14} />
          <Sfx src={whoosh.cinematic.src} at={LEN - Math.round(whoosh.cinematic.peak * FPS)} peak={Math.round(whoosh.cinematic.peak * FPS)} volume={0.5} />
        </>
      }
    >
      <Type L={L} />
    </Stage>
  );
};
