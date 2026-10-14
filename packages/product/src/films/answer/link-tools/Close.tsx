import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { LogoSting } from '../../../lib/sting';
import { Dot, LOGO_DOTS, LOGO_DOT_D } from '../../../lib/Logo';
import { ArrowUpRight } from '../../../lib/icons';
import { readFrames } from '../../../lib/read';
import { ms } from '../../../theme';
import { BOX, LightSweep, Stage, clamp, springs } from '../../../kit/talk/mk/common';
import { WORDS } from './data';

/**
 * Close (cut 3): the outcome line at its full reading budget, then the cinematic
 * ending from the media-kit film (mk/Close, its technique copied here), with the
 * value line as the last thing on screen.
 *
 *   0–56   "Your link / opens the app." is already rising on the cut (the rows
 *          started 3 and 1 frames before it, so frame 0 lands on motion); both
 *          rows have arrived by 7, the gradient full stop pops with a tick, and
 *          the line is fully legible from 8 to 56: its whole readFrames (48).
 *          The camera creeps in. From 35, deep behind the line, soft and at a
 *          fifth of their light, three dots climb a helix out of the depth (the
 *          lens is on the line: they are bokeh above and below it, never on
 *          the words).
 *   56–60  The camera pushes through the line: it scales past the lens, blurs
 *          and fades on a long swish, and focus racks to the dots, which arrive
 *          in a loose triangle (59, 61, 63), draw a breath, snap together and
 *          lock dead centre of the safe area at 72 on the house choir sting
 *          (LogoSting). Light floods out, a ring leaves the mark, a glint
 *          crosses it.
 *   77–105 The camera pulls back to the end card: "Mysocial" rises letter by
 *          letter (81), the page pill opens out of a dark dot (86, the
 *          bell-warm), then the value line rises on two rows: "Free." with its
 *          gradient full stop (91) and "Unlimited when you sign in." under it
 *          (93). Everything has landed by 105 and the finished card holds for
 *          the last 45 frames (the value line, 33 characters, gets 45 of its
 *          62-frame budget: craft.md's ~70% for a one-liner).
 *
 * Words: WORDS.close, "Mysocial", WORDS.page, WORDS.value (data.ts). Sound: the
 * choir sting on the lock, the bell-warm on the pill; before the lock only a
 * soft swish on the rise, a tick on the full stop and a swish on the push.
 * Nothing else under the end card.
 *
 * Everything that moves is computed inside child components (each calls
 * useCurrentFrame itself), so Stage's motion blur samples it per sub-frame.
 */

/* ------------------------------------------------------------------ timing (frames) */

/** The line's rows rise out of their masks in RISE frames; they start before the cut, so frame 0 is mid-rise. */
const RISE = 8;
const ROW_AT = [-3, -1] as const;
/** The full stop pops from here (springs.dot: at full size about 5 frames later, a small bounce after). */
const STOP_AT = 3;
/** Both rows and the stop are there: the line is fully legible from here … */
const LEGIBLE_FROM = Math.max(ROW_AT[1] + RISE, STOP_AT + 5);
/** … for its whole reading budget (48 frames for the 24 characters of WORDS.close) … */
const READ = readFrames(WORDS.close);
/** … then the camera pushes through it: it grows past the lens for LEAVE_LEN frames and is faded out by LEAVE + 4. */
const LEAVE = LEGIBLE_FROM + READ;
const LEAVE_LEN = 6;
/** Each dot's flight out of the depth (it starts behind the line, as bokeh). */
const FLY = 24;
/** Arrival by LOGO_DOTS index (0 bottom-left, 1 top, 2 bottom-right): top first, then left, then right, as the line goes. */
const ARRIVE = [LEAVE + 5, LEAVE + 3, LEAVE + 7] as const;
/** All three hang in a loose triangle and draw a breath … */
const BREATH = ARRIVE[2] + 1;
/** … then snap together. */
const SNAP = BREATH + 4;
/** The dots meet: the sting's landing. */
const LOCK = SNAP + 4;
const CAM_AT = LOCK + 5;
/** The end card's rhythm (mk/Close's 12/19/26, tightened: the house 5-frame sibling stagger from the name on). */
const NAME_AT = LOCK + 9;
const PILL_AT = NAME_AT + 5;
const VALUE_AT = PILL_AT + 5;
/** The value line's second row follows the first by VALUE_STAGGER; each row settles in VALUE_RISE frames. */
const VALUE_STAGGER = 2;
const VALUE_RISE = 12;
/** The value line's second row is the last thing to settle. */
const LANDED = VALUE_AT + VALUE_STAGGER + VALUE_RISE;
/** The brief's length; the finished card holds from LANDED to the end (45 frames). */
export const LEN = 150;
/** Its moments, for fitting it to a voice-over (lib/Warp). */
export const SYNC = { legible: LEGIBLE_FROM, leave: LEAVE, lock: LOCK, name: NAME_AT, pill: PILL_AT, value: VALUE_AT, landed: LANDED } as const;
if (LEAVE - LEGIBLE_FROM < READ) throw new Error(`Close: the outcome line is legible for ${LEAVE - LEGIBLE_FROM} frames, under its reading time (${READ})`);
if (LEN - LANDED < 45) throw new Error(`Close: the end card holds ${LEN - LANDED} frames, under the brief's 45`);

/* ------------------------------------------------------------------ layout (box px, the settled end card) */

/** The mark on the end card; the camera's zoom at the lock (the mark locks ~430 px, dead centre of the safe area). */
const S = 320;
const Z0 = 1.35;
const M = { x: BOX.width / 2, y: 296 };
const NAME = 'Mysocial';
const NAME_SIZE = 180;
const NAME_TOP = 462;
const PILL_TOP = 748;
const PILL_SIZE = 60;
const PILL_H = 136;
/** The value line: "Free." is the punch (big, ink, the gradient full stop); the qualifier sits under it in the secondary ink. */
const VALUE_TOP = 908;
const VALUE_SIZE = 92;
const VALUE_SUB_SIZE = 60;
const VALUE_GAP = 2;

/* ------------------------------------------------------------------ the outcome line */

/** BR Sonoma 700 at −0.045em measures about 0.45 em a character (answer/HANDOFF, CHAR). */
const CHAR = 0.45;
/** The biggest size (on screen, at the lock zoom) that keeps the longest row inside 82% of the safe width, the full stop included. */
const lineSize = (rows: string[]) => Math.min(118, (0.82 * BOX.width) / (Math.max(...rows.map((r) => r.length)) * CHAR + 0.3));

/** The line on two balanced rows (or the rows given with "\n"); the full stop stays on the last. */
const splitLine = (text: string): string[] => {
  if (text.includes('\n')) return text.split('\n');
  const words = text.split(' ');
  if (words.length < 3) return [text];
  let best = [text];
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

/** The value line's rows: its sentences ("Free." / "Unlimited when you sign in."), each keeping its full stop. */
const splitValue = (text: string): string[] => {
  if (text.includes('\n')) return text.split('\n');
  const parts = text.split('. ');
  return parts.map((p, i) => (i < parts.length - 1 ? `${p}.` : p)).filter((p) => p.length > 0);
};

/* ------------------------------------------------------------------ the flight */

const D = S * LOGO_DOT_D;
/** The dots' centroid in the mark's box: they sit on a circle around it, a third of a turn apart. */
const CU = (LOGO_DOTS[0].u + LOGO_DOTS[1].u + LOGO_DOTS[2].u) / 3;
const CV = (LOGO_DOTS[0].v + LOGO_DOTS[1].v + LOGO_DOTS[2].v) / 3;
/** Perspective: a dot DEPTH px behind the card, through a LENS px lens, shows at LENS / (LENS + depth) of its size. */
const LENS = 1000;
const DEPTH = 4200;
/** Turns of the helix each dot unwinds on its way in, and how much wider the helix is in the distance. */
const TWIST = 0.85 * 2 * Math.PI;
const FAR = 1.4;
const eDepth = Easing.bezier(0.3, 0, 0.18, 1);
const eTwist = Easing.bezier(0.2, 0.15, 0.25, 1);
const eWide = Easing.bezier(0.2, 0, 0.3, 1);
const eSnap = Easing.in(Easing.cubic);
const eBreath = Easing.inOut(Easing.sin);

/** The triangle's radius (× the mark's own): loose while they gather, a breath out, then the snap. */
const spread = (t: number) =>
  t < SNAP ? interpolate(t, [BREATH, SNAP], [1.7, 1.84], { ...clamp, easing: eBreath }) : interpolate(t, [SNAP, LOCK], [1.84, 1], { ...clamp, easing: eSnap });
/** The triangle's turn (rad): a slow clockwise drift, then the twist home on the snap. */
const spin = (t: number) =>
  ((t < SNAP ? interpolate(t, [SNAP - 36, SNAP], [-34, -11], clamp) : interpolate(t, [SNAP, LOCK], [-11, 0], { ...clamp, easing: eSnap })) * Math.PI) / 180;
/** On the breath the dots lean toward the lens a touch, and settle back as they snap. */
const lean = (t: number) =>
  t < SNAP ? interpolate(t, [BREATH, SNAP], [1, 1.05], { ...clamp, easing: eBreath }) : interpolate(t, [SNAP, LOCK], [1.05, 1], { ...clamp, easing: eSnap });
/** The lock: a quick swell and a small recoil, settled in about 15 frames. */
const pulse = (t: number) => (t <= LOCK ? 1 : 1 + 0.11 * Math.exp(-(t - LOCK) / 4) * Math.sin((Math.PI * (t - LOCK)) / 6));

/**
 * Dot k at (fractional) frame t, in the mark's own box (0…S). From LOCK on it
 * is exactly LOGO_DOTS[k] (spread 1, turn 0, scale 1): the real mark.
 */
const dotAt = (k: number, t: number) => {
  const p = interpolate(t, [ARRIVE[k] - FLY, ARRIVE[k]], [0, 1], clamp);
  const s = LENS / (LENS + DEPTH * (1 - eDepth(p)));
  const th = spin(t) - TWIST * (1 - eTwist(p));
  const ox = (LOGO_DOTS[k].u - CU) * S;
  const oy = (LOGO_DOTS[k].v - CV) * S;
  const f = spread(t) * (1 + FAR * (1 - eWide(p))) * s;
  return {
    x: CU * S + (ox * Math.cos(th) - oy * Math.sin(th)) * f,
    y: CV * S + (ox * Math.sin(th) + oy * Math.cos(th)) * f,
    d: D * s * lean(t),
    s,
  };
};

const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** Far dots are paler (air between them and us) … */
const haze = (s: number) => 0.3 + 0.7 * smooth(0.5, 0.96, s);
/** … and soft: they only come into focus as they arrive. */
const defocus = (s: number) => 6 * (1 - smooth(0.45, 0.95, s));
/** Rack focus: the lens is on the line until the camera pushes through it; then the dots come up to full light and focus. */
const rack = (t: number) => interpolate(t, [LEAVE - 1, LEAVE + 5], [1, 0], { ...clamp, easing: Easing.inOut(Easing.sin) });
/** Under the line the dots are a hint at most (a fifth of their light): the line is the thing. */
const dotLight = (s: number, t: number) => haze(s) * (1 - 0.8 * rack(t));
/** A dot is nothing until its flight starts, then comes up out of the depth over 8 frames. */
const dawn = (k: number, t: number) => interpolate(t, [ARRIVE[k] - FLY, ARRIVE[k] - FLY + 8], [0, 1], clamp);
const dotBlur = (s: number, t: number) => defocus(s) + 4 * rack(t);
const blurOf = (px: number) => (px > 0.05 ? `blur(${px.toFixed(2)}px)` : undefined);

/** The camera: creeping in through the line, the flight and the breath, still on the lock, then pulling back to the end card. */
const useCam = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const creep = interpolate(frame, [0, LOCK], [0.94, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const cam = spring({ frame: frame - CAM_AT, fps, config: { damping: 200, mass: 0.9 }, durationInFrames: 26 });
  return { k: (Z0 + (1 - Z0) * cam) * creep, y: interpolate(cam, [0, 1], [BOX.height / 2, M.y]) };
};

/* ------------------------------------------------------------------ pieces */

/**
 * The outcome line, centred on the lock point (so the camera's creep and the
 * drift carry it): two rows rising out of masks, the gradient full stop popping
 * on the last; then the camera pushes through it, it grows past the lens, blurs
 * and fades. In the card's world coordinates, so sized for the lock zoom.
 */
const Outcome: React.FC<{ rows: string[] }> = ({ rows }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (t >= LEAVE + LEAVE_LEN) return null;
  const size = lineSize(rows) / Z0;
  const lh = size * 1.12;
  const u = interpolate(t, [LEAVE, LEAVE + LEAVE_LEN], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const grow = 1 + 2.2 * u;
  const blur = 18 * u;
  const fade = 1 - interpolate(t, [LEAVE + 1, LEAVE + 4], [0, 1], clamp);
  const stop = spring({ frame: t - STOP_AT, fps, config: springs.dot, durationInFrames: 16 });
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: M.y - (rows.length * lh) / 2,
        transformOrigin: `${M.x}px ${(rows.length * lh) / 2}px`,
        transform: `scale(${grow.toFixed(4)})`,
        opacity: fade,
        filter: blurOf(blur),
      }}
    >
      {rows.map((row, i) => {
        const p = spring({ frame: t - (ROW_AT[i] ?? ROW_AT[1] + (i - 1) * 2), fps, config: { damping: 200, mass: 0.55, stiffness: 190 }, durationInFrames: RISE });
        const last = i === rows.length - 1 && row.endsWith('.');
        return (
          <div key={i} style={{ height: lh, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                translate: `0px ${((1 - p) * lh).toFixed(2)}px`,
                fontSize: size,
                fontWeight: 700,
                letterSpacing: '-0.045em',
                lineHeight: 1.12,
                whiteSpace: 'pre',
                color: ms.ink,
              }}
            >
              {last ? row.slice(0, -1) : row}
              {last ? <Dot size={size * 0.2} style={{ marginLeft: size * 0.06, scale: String(Math.max(0, stop)), opacity: Math.min(1, stop * 1.5) }} /> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const GHOSTS = 7;
const GHOST_GAP = 0.75;

/** The three dots, their light trails, the lock pulse and the glint. In the mark's own box. */
const Mark: React.FC = () => {
  const t = useCurrentFrame();
  const dots = [0, 1, 2].map((k) => ({ k, ...dotAt(k, t) }));
  const trails = dots.flatMap(({ k, x, y }) => {
    const before = dotAt(k, t - 1);
    const gate = t < LOCK ? interpolate(Math.hypot(x - before.x, y - before.y) * Z0, [3, 16], [0, 1], clamp) : 0;
    if (gate <= 0) return [];
    return Array.from({ length: GHOSTS }, (_, j) => {
      const g = dotAt(k, t - (j + 1) * GHOST_GAP);
      const d = g.d * (1 - 0.035 * (j + 1));
      const o = gate * 0.3 * (1 - (j + 1) / (GHOSTS + 1)) * dotLight(g.s, t) * dawn(k, t);
      return <Dot key={`${k}-${j}`} size={d} style={{ position: 'absolute', left: g.x - d / 2, top: g.y - d / 2, opacity: o, filter: blurOf(dotBlur(g.s, t) + j * 0.5) }} />;
    });
  });
  const glint = interpolate(t, [LOCK + 6, LOCK + 18], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const mask = LOGO_DOTS.map(({ u, v }) => `radial-gradient(circle ${D / 2}px at ${u * S}px ${v * S}px, #000 ${D / 2 - 0.75}px, transparent ${D / 2}px)`).join(', ');
  return (
    <div style={{ position: 'absolute', left: M.x - S / 2, top: M.y - S / 2, width: S, height: S, scale: String(pulse(t)) }}>
      {trails}
      {[...dots]
        .sort((a, b) => a.s - b.s)
        .map(({ k, x, y, d, s }) => (
          <Dot key={k} size={d} style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, opacity: dotLight(s, t) * dawn(k, t), filter: blurOf(dotBlur(s, t)) }} />
        ))}
      {glint > 0 && glint < 1 ? (
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', WebkitMaskImage: mask, maskImage: mask }}>
          <LightSweep p={glint} angle={24} width={0.36} color="255,255,255" opacity={0.6} />
        </div>
      ) : null}
    </div>
  );
};

/** On the lock a ring in the mark's gradient leaves it, a thin echo behind it; both are gone before the name. */
const Rings: React.FC = () => {
  const t = useCurrentFrame();
  const out = Easing.out(Easing.cubic);
  const ring = (at: number, len: number, reach: number, w0: number, w1: number, o: number, id: string) => {
    const a = interpolate(t, [at, at + len], [0, 1], clamp);
    if (a <= 0 || a >= 1) return null;
    const r = S * (0.56 + reach * out(a));
    const w = w0 + (w1 - w0) * a;
    return (
      <svg key={id} width={2 * (r + w)} height={2 * (r + w)} style={{ position: 'absolute', left: M.x - r - w, top: M.y - r - w, overflow: 'visible', opacity: o * Math.pow(1 - a, 1.6) }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={ms.logo.a} />
            <stop offset="0.52" stopColor={ms.logo.b} />
            <stop offset="1" stopColor={ms.logo.c} />
          </linearGradient>
        </defs>
        <circle cx={r + w} cy={r + w} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={w} />
      </svg>
    );
  };
  return (
    <>
      {ring(LOCK + 3, 16, 0.95, 3, 1, 0.4, 'al-close-echo')}
      {ring(LOCK, 18, 1.2, 8, 2.5, 0.9, 'al-close-ring')}
    </>
  );
};

/** "Mysocial" rises letter by letter out of a line under the mark. */
const Name: React.FC<{ text: string }> = ({ text }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: NAME_TOP, height: NAME_SIZE * 1.3, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
      <div style={{ fontSize: NAME_SIZE, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.3, color: ms.ink, whiteSpace: 'pre' }}>
        {[...text].map((ch, i) => {
          const p = spring({ frame: t - NAME_AT - i * 1.3, fps, config: { damping: 200, mass: 0.5, stiffness: 180 }, durationInFrames: 14 });
          return (
            <span key={i} style={{ display: 'inline-block', translate: `0px ${(1 - p) * 1.05}em`, opacity: interpolate(p, [0, 0.35], [0, 1], clamp) }}>
              {ch}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/** The way in: a dark dot pops, opens into the page pill, the words arrive. */
const Pill: React.FC<{ url: string }> = ({ url }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (t < PILL_AT) return null;
  const pop = spring({ frame: t - PILL_AT, fps, config: { damping: 13, mass: 0.5, stiffness: 210 }, durationInFrames: 14 });
  const open = spring({ frame: t - PILL_AT - 4, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const words = interpolate(open, [0.35, 0.95], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: PILL_TOP, display: 'flex', justifyContent: 'center' }}>
      <div style={{ scale: String(pop), filter: `drop-shadow(0px 18px 32px rgba(29,29,31,${(0.2 * open).toFixed(3)}))` }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            height: PILL_H,
            boxSizing: 'border-box',
            padding: '0 50px 0 58px',
            borderRadius: 999,
            background: ms.ink,
            color: ms.white,
            fontSize: PILL_SIZE,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            whiteSpace: 'nowrap',
            clipPath: `inset(0px calc((50% - ${PILL_H / 2}px) * ${(1 - open).toFixed(4)}) round ${PILL_H / 2}px)`,
          }}
        >
          <span style={{ opacity: words, translate: `0px ${(1 - words) * 14}px` }}>{url}</span>
          <span style={{ display: 'flex', opacity: words, translate: `${(1 - words) * -10}px ${(1 - words) * 10}px` }}>
            <ArrowUpRight size={52} color={ms.white} />
          </span>
        </div>
      </div>
    </div>
  );
};

/**
 * The value line, the last thing on screen: "Free." rises out of a line under
 * the pill, big, its full stop the gradient dot; "Unlimited when you sign in."
 * follows two frames later on a smaller row in the secondary ink. Each row has
 * its own mask, so the two rise as kinetic type, not a paragraph fading in.
 */
const Value: React.FC<{ rows: string[] }> = ({ rows }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: VALUE_TOP }}>
      {rows.map((row, i) => {
        const hero = i === 0;
        const size = hero ? VALUE_SIZE : VALUE_SUB_SIZE;
        const lineHeight = hero ? 1.2 : 1.3;
        const lh = size * lineHeight;
        const p = spring({ frame: t - VALUE_AT - i * VALUE_STAGGER, fps, config: { damping: 200, mass: 0.55 }, durationInFrames: VALUE_RISE });
        const stop = hero && row.endsWith('.');
        return (
          <div key={i} style={{ height: lh, overflow: 'hidden', display: 'flex', justifyContent: 'center', marginTop: i === 0 ? 0 : VALUE_GAP }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                fontSize: size,
                fontWeight: hero ? 700 : 600,
                letterSpacing: hero ? '-0.04em' : '-0.02em',
                lineHeight,
                color: hero ? ms.ink : ms.ink2,
                whiteSpace: 'pre',
                translate: `0px ${((1 - p) * lh).toFixed(2)}px`,
                opacity: interpolate(p, [0, 0.4], [0, 1], clamp),
              }}
            >
              {stop ? row.slice(0, -1) : row}
              {stop ? <Dot size={size * 0.2} style={{ marginLeft: size * 0.06 }} /> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** The end card in its own coordinates, under the camera (zoomed about the mark, then the pull-back). */
const Card: React.FC<{ rows: string[]; name: string; url: string; value: string[] }> = ({ rows, name, url, value }) => {
  const { k, y } = useCam();
  return (
    <div style={{ position: 'absolute', inset: 0, transformOrigin: `${M.x}px ${M.y}px`, transform: `translateY(${y - M.y}px) scale(${k})` }}>
      <Rings />
      <Mark />
      <Outcome rows={rows} />
      <Name text={name} />
      <Pill url={url} />
      <Value rows={value} />
    </div>
  );
};

/**
 * The light, full canvas: a white pool and a soft glow in the mark's colours
 * (a Gaussian falloff, so no disc edge). Barely there under the line, gathering
 * as the camera pushes through it, flooding out on the lock, settling to a soft
 * halo on the card that keeps breathing under the hold (every frame moves).
 */
const Light: React.FC = () => {
  const t = useCurrentFrame();
  const { k, y } = useCam();
  const x = BOX.left + BOX.width / 2;
  const cy = BOX.top + y;
  const a = interpolate(t, [0, LEAVE, BREATH, SNAP, LOCK, LOCK + 2, LOCK + 24], [0.08, 0.12, 0.2, 0.28, 0.36, 0.44, 0.18], clamp);
  const breath = t > LOCK + 24 ? 1 + 0.05 * Math.sin((2 * Math.PI * (t - LOCK - 24)) / 80) : 1;
  const r = interpolate(t, [0, LOCK, LOCK + 3, LOCK + 24], [1.5, 1.7, 3, 2.1], clamp) * S * k * breath;
  const pool = interpolate(t, [LEAVE, LOCK, LOCK + 3, LOCK + 24], [0, 0.6, 1, 0.85], clamp);
  const glow = (m: number, c: string) => `rgba(${c},${(a * m).toFixed(4)})`;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: pool,
          background: `radial-gradient(circle ${(S * 1.3 * k * breath).toFixed(1)}px at ${x}px ${cy.toFixed(1)}px, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.5) 40%, rgba(255,255,255,0) 100%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle ${r.toFixed(1)}px at ${x}px ${cy.toFixed(1)}px, ${glow(1, '86,204,242')} 0%, ${glow(0.8, '78,190,245')} 20%, ${glow(0.4, '61,155,249')} 40%, ${glow(0.13, '50,135,252')} 60%, ${glow(0.027, '37,110,255')} 80%, rgba(37,110,255,0) 100%)`,
        }}
      />
    </>
  );
};

export const Close: React.FC<{ line?: string; name?: string; url?: string; value?: string }> = ({ line = WORDS.close, name = NAME, url = WORDS.page, value = WORDS.value }) => {
  const rows = splitLine(line);
  const valueRows = splitValue(value);
  return (
    <Stage
      blur={6}
      back={<Light />}
      sfx={
        <>
          {/* the rows rise, the full stop lands */}
          <Sfx src={asmr.swishSoft} at={0} volume={0.22} />
          <Sfx src={asmr.tick(2)} at={STOP_AT + 5} volume={0.3} />
          {/* the camera pushes through the line */}
          <Sfx src={asmr.swishLong} at={LEAVE - 1} volume={0.26} />
          {/* the house logo reveal (choir, Mustafa's pick): it swells under the line's last second and lands on the lock */}
          <LogoSting at={LOCK} />
          {/* the bell-warm on the pill; nothing else under the end card */}
          <Sfx src={asmr.chimeLow} at={PILL_AT + 2} volume={0.3} />
        </>
      }
    >
      <Card rows={rows} name={name} url={url} value={valueRows} />
    </Stage>
  );
};
