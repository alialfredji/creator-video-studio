import React from 'react';
import { AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { Check } from '../../../lib/icons';
import { Dot } from '../../../lib/Logo';
import { readFrames } from '../../../lib/read';
import { ms } from '../../../theme';
import { Ring } from '../Panel';
import { BOX, Flash, LightSweep, LinkPill, Stage, clamp, shake, springs } from './common';
import { kit } from '../../../films/talk/media-kit/data';

/**
 * Send: "Copy. Send. Go get the deal." Beat 10 of the media-kit film, before the end card.
 * Tactile and fast, then big.
 *
 * - COPY (0–26). The camera swings in around his link pill (steep 3D angle to nearly
 *   flat) as a fingertip's shadow closes in. It presses: the pill gives and lifts toward
 *   the lens, a ripple and a splash of the mark's light ring out from the tap, a light
 *   sweep crosses the pill, and the product's toast "✓ Link copied" (connect-web and mobile wording) pops under it.
 * - SEND (26–50). The pill gathers into a blue message bubble (the DM scene's reply
 *   bubble), dips and whips up the frame (streaks, motion blur) as the camera pulls back
 *   flat; it lands leaning right like an outgoing message and a delivered tick pops onto
 *   its corner (a glyph, no word: the DM scene owns "Delivered"/"Seen"). The toast leaves.
 * - STILL (50–58). Nothing happens; a riser builds under it.
 * - PAYOFF (58–105). The sent message flies off the top and "Go get / the deal." slams
 *   down from the lens in one hit (motion blur, a flash, a shake); the full stop pops
 *   with a ring, a bloom of the mark's light opens behind the line and the camera pushes
 *   in. It holds longest: sharp from the hit for 39 frames (70% of readFrames is 32).
 * - HANDOFF (105–115). Focus racks off the words (they blur and dim) as the full stop
 *   lifts off and is tossed to the canvas point where the end card's three dots open
 *   (its frame-0 centroid, about 530, 806), so the hard cut reads as the full stop
 *   splitting into the mark's three dots.
 *
 * Every moving part is a component that reads its own frame, so the Stage's camera
 * motion blur (on only for the whip and the slam) samples it. No brand reply, deal or
 * fee is shown, and no mark: the end card follows.
 */

const PAYOFF = 'Go get\nthe deal.';

/** The beat sheet, in scene frames. */
const T = {
  hover: 3, // the fingertip's shadow arrives
  tap: 9, // press
  toast: 11, // "Link copied"
  form: 26, // the pill gathers into a bubble
  launch: 32, // whip up
  tick: 41, // the delivered tick (the toast leaves on the same frame)
  clear: 58, // the sent message flies off
  slam: 60, // the payoff starts its fall
  hit: 66, // impact
  hand: 105, // the handoff: the words rack out of focus, the full stop lifts off …
  handed: 112, // … and lands where the end card's three dots open
} as const;

/** Hit to cut is a full readFrames of the payoff plus 4 (49 frames): the words stay sharp for the first 39 (70% of readFrames is 32), the longest hold in the scene, then hand off. */
export const LEN = T.hit + readFrames(PAYOFF.replace(/\n/g, ' ')) + 4;
/** Its moments, for fitting it to a voice-over (lib/Warp). */
export const SYNC = T;

/* ------------------------------------------------------------------ layout (safe-box px, BOX 940 × 1190) */

const W = BOX.width;
const PILL = 52; // the url's type size
/** The pill at PILL: BR Sonoma SemiBold measures the url at 12.98 em (fontTools), plus icon, gap, padding and border. */
const PILL_W = Math.round(PILL * 16.03);
const PILL_H = Math.round(PILL * 2.21 + 3);
const PAD = 18; // the bubble around the pill
const BUBBLE_W = PILL_W + 2 * PAD;
const PILL_Y = 512; // the pill's centre while it is copied
const TOAST_Y = 696;
const BUBBLE_Y = 236; // where the sent bubble lands
const LAND_S = 0.92; // it lands a little smaller, back in the thread …
const LAND_X = W - 34 - (BUBBLE_W * LAND_S) / 2 - W / 2; // … leaning right, an outgoing message
const TAP = { x: 612, y: PILL_Y + 12 };
const CAM = { x: 560, y: PILL_Y }; // the macro camera's pivot and the centre of its lens
const LENS = 1200; // the copy shot's own perspective: shorter than the Stage's, so the swing reads as depth
const BADGE = 84; // the delivered tick
const TYPE = 198; // the payoff
const PAYOFF_Y = 600;
/**
 * The payoff's full stop, measured rather than guessed so the handoff lands where it
 * should: BR Sonoma Bold (fontTools) advances "the deal" at 3.999 em (kerning +0.003),
 * ascent 0.974 em and descent 0.234 em (hhea = typo = win). Only for the default line.
 */
const TRACK = -0.05;
const STOP_D = 0.2; // em
const STOP_GAP = 0.07; // em
const LH = Math.round(TYPE * 1.04);
const LINE2_W = (3.999 + 0.003 + 8 * TRACK) * TYPE;
/** The full stop's centre at rest, relative to the payoff's transform origin (box W/2, PAYOFF_Y). */
const STOP_REST = {
  x: (LINE2_W + STOP_GAP * TYPE + STOP_D * TYPE) / 2 - (STOP_D * TYPE) / 2,
  y: (LH - (0.974 + 0.234) * TYPE) / 2 + 0.974 * TYPE - (STOP_D * TYPE) / 2,
};
/** Where the end card's three dots open: their centroid on its first frame, canvas px (Close.tsx). */
const HANDOFF = { x: 530, y: 806 };
const STOP_GROW = 1.55; // ≈ 66 px on screen when it lands, between the end card's 50–96 px dots

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const LAUNCH = { damping: 15, mass: 0.6, stiffness: 190 } as const;

/** The pill/bubble at frame f: a dip, the whip up into the thread, and later the flight off the top. */
const flight = (f: number, fps: number) => {
  const dip = interpolate(f, [T.form, T.launch], [0, 12], { ...clamp, easing: Easing.out(Easing.quad) });
  const l = spring({ frame: f - T.launch, fps, config: LAUNCH });
  const away = interpolate(f, [T.clear, T.clear + 8], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  return { l, away, x: LAND_X * l, y: PILL_Y + dip * (1 - l) + (BUBBLE_Y - PILL_Y) * l - 860 * away, s: lerp(1, LAND_S, l) };
};

const STREAKS = Array.from({ length: 11 }, (_, k) => ({
  x: 0.06 + random(`send-streak-x-${k}`) * 0.88,
  len: 0.35 + random(`send-streak-l-${k}`) * 0.65,
  w: 4 + random(`send-streak-w-${k}`) * 4,
  lag: random(`send-streak-d-${k}`),
}));

/* ------------------------------------------------------------------ copy and send */

/** COPY and SEND: the pill, the fingertip, the toast, the bubble and its tick, under a macro camera. */
const CopySend: React.FC<{ url: string; copied: string }> = ({ url, copied }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame > T.clear + 9) return null;

  // Camera: swings in around the pill (looking along it, its far end receding, to nearly
  // flat) and lands on the tap, keeps easing in while the copy registers, then goes flat
  // and back as the bubble whips up.
  const swing = interpolate(frame, [0, T.tap], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const near = interpolate(frame, [T.tap, T.form], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const back = interpolate(frame, [T.form + 2, T.launch + 10], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const shot = (from: number, atTap: number, settled: number) => lerp(lerp(lerp(from, atTap, swing), settled, near), 0, back);
  const cs = 1 + shot(-0.03, 0.03, 0.06);
  const crx = shot(7, 4, 2.5);
  const cry = shot(-30, -9, -3.5);
  const crz = shot(0, -0.4, -0.2);
  // The stillness still breathes a little.
  const settle = interpolate(frame, [T.tick, T.clear], [0, 1], clamp);
  const camera = `translateY(${-6 * settle}px) rotateX(${crx}deg) rotateY(${cry}deg) rotateZ(${crz}deg) scale(${cs + 0.008 * settle})`;

  // The press: the pill gives under the finger, springs back and lifts toward the lens.
  const down = interpolate(frame, [T.tap - 1, T.tap + 1], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const up = spring({ frame: frame - (T.tap + 2), fps, config: { damping: 10, mass: 0.5, stiffness: 220 } });
  const pressed = down * (1 - Math.min(1, up));
  const give = 1 - 0.04 * down * (1 - up);
  const lifted = spring({ frame: frame - (T.tap + 2), fps, config: springs.settle, durationInFrames: 12 });

  // The fingertip: a soft shadow closing in, a contact disc, then gone.
  const hov = interpolate(frame, [T.hover, T.tap], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const off = interpolate(frame, [T.tap + 2, T.tap + 9], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const shadowR = lerp(96, 54, hov);
  const shadowOff = lerp(38, 6, hov);
  const discR = 54 * lerp(1.1, 0.9, down) * (1 + 0.3 * off);
  const ripple = (start: number, len: number, to: number, a: number, w: number) => {
    const p = interpolate(frame, [start, start + len], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    if (p <= 0 || p >= 1) return null;
    const r = lerp(40, to, p);
    return <div style={{ position: 'absolute', left: TAP.x - r, top: TAP.y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: `${lerp(w, 2, p)}px solid rgba(61,155,249,${a * (1 - p)})`, transform: 'translateZ(48px)' }} />;
  };
  const splash = interpolate(frame, [T.tap, T.tap + 11], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });

  // The copy registers: a light sweep across the pill.
  const sweep = interpolate(frame, [T.tap + 1, T.tap + 16], [0, 1], clamp);

  // The toast.
  const tIn = spring({ frame: frame - T.toast, fps, config: springs.pop, durationInFrames: 20 });
  const tOut = interpolate(frame, [T.tick, T.tick + 6], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const toastO = interpolate(tIn, [0, 0.35], [0, 1], clamp) * (1 - tOut);

  // The bubble: gathers around the pill, dips, whips up, lands; later flies off the top.
  const form = interpolate(frame, [T.form, T.launch], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const now = flight(frame, fps);
  const v = now.y - flight(frame - 1, fps).y;
  const speed = Math.min(1, Math.abs(v) / 55);
  const pad = PAD * form;
  const r = PILL_H / 2 + pad;
  const gone = interpolate(now.away, [0.45, 1], [1, 0], clamp);
  const z = 34 * lifted * (1 - now.l);
  const half = (PILL_H / 2 + PAD) * now.s; // the landed bubble's half height

  // The delivered tick: a badge that pops onto the bubble's corner.
  const dIn = spring({ frame: frame - T.tick, fps, config: springs.pop, durationInFrames: 20 });
  const tick = interpolate(frame, [T.tick + 1, T.tick + 20], [0, 1], clamp);
  const corner = { x: W / 2 + now.x + (BUBBLE_W * now.s) / 2 - 40, y: now.y + half + 4 };

  return (
    <div style={{ position: 'absolute', inset: 0, perspective: LENS, perspectiveOrigin: `${CAM.x}px ${CAM.y}px` }}>
      <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: `${CAM.x}px ${CAM.y}px`, transform: camera }}>
        {/* the toast, under the pill */}
        {toastO > 0 ? (
          <div style={{ position: 'absolute', left: 0, width: W, top: TOAST_Y + (1 - Math.min(1, tIn)) * 48 + tOut * 34, height: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', transform: `translateZ(40px) scale(${(0.84 + 0.16 * tIn) * (1 - 0.05 * tOut)})` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '22px 42px 22px 26px', borderRadius: 999, background: ms.ink, color: ms.white, fontSize: 56, fontWeight: 600, letterSpacing: '-0.01em', whiteSpace: 'nowrap', boxShadow: '0 26px 60px rgba(29,29,31,0.26), 0 6px 16px rgba(29,29,31,0.12)', opacity: toastO }}>
              <Check size={58} />
              {copied}
            </div>
          </div>
        ) : null}

        {/* streaks under the whip */}
        {frame < T.clear && speed > 0.06
          ? STREAKS.map((s, k) => (
              <div
                key={k}
                style={{
                  position: 'absolute',
                  left: W / 2 + now.x + (s.x - 0.5) * BUBBLE_W * now.s,
                  top: now.y + half + 10 + s.lag * 34,
                  width: s.w,
                  height: (50 + 300 * s.len) * speed,
                  borderRadius: s.w,
                  background: `linear-gradient(180deg, rgba(37,110,255,${0.34 * speed}) 0%, rgba(37,110,255,0) 100%)`,
                }}
              />
            ))
          : null}

        {/* the pill, then the bubble */}
        <div style={{ position: 'absolute', left: 0, width: W, top: now.y, height: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', transform: `translateX(${now.x}px) translateZ(${z}px) scale(${now.s * give * (1 - 0.035 * speed)}, ${now.s * give * (1 + 0.08 * speed)})`, opacity: gone }}>
          <div style={{ padding: pad, borderRadius: r, borderBottomRightRadius: lerp(r, 12, form), background: `rgba(37,110,255,${form})`, boxShadow: `0 ${26 * form}px ${64 * form}px rgba(37,110,255,${0.3 * form})` }}>
            <div style={{ position: 'relative' }}>
              <LinkPill
                url={url}
                size={PILL}
                style={{
                  boxShadow: `0 ${lerp(22, 10, pressed) + 18 * lifted}px ${lerp(54, 26, pressed) + 30 * lifted}px rgba(37,110,255,${(0.14 + 0.06 * lifted) * (1 - form)}), 0 4px 12px rgba(29,29,31,${0.07 * (1 - form)})`,
                  border: `1.5px solid rgba(229,229,234,${1 - form})`,
                }}
              />
              <div style={{ position: 'absolute', inset: 0, borderRadius: 999, overflow: 'hidden', pointerEvents: 'none' }}>
                <LightSweep p={sweep} opacity={0.5} width={0.35} />
              </div>
            </div>
          </div>
        </div>

        {/* the delivered tick, on the bubble's corner (in front of it in depth: preserve-3d sorts by z, not DOM order) */}
        {dIn > 0 ? (
          <div style={{ position: 'absolute', left: corner.x, top: corner.y, width: 0, height: 0, transform: 'translateZ(20px)', opacity: interpolate(dIn, [0, 0.25], [0, 1], clamp) * gone }}>
            <Ring p={tick} radius={52} color={ms.green} width={3} />
            <div style={{ position: 'absolute', left: -BADGE / 2, top: -BADGE / 2, width: BADGE, height: BADGE, borderRadius: '50%', background: ms.white, boxShadow: '0 10px 26px rgba(29,29,31,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', scale: String(Math.max(0, dIn)) }}>
              <Check size={BADGE - 14} />
            </div>
          </div>
        ) : null}

        {/* the fingertip, above the glass */}
        {hov > 0 && off < 1 ? (
          <>
            <div style={{ position: 'absolute', left: TAP.x - shadowR + shadowOff, top: TAP.y - shadowR + shadowOff * 1.25, width: 2 * shadowR, height: 2 * shadowR, borderRadius: '50%', background: 'radial-gradient(circle, rgba(29,29,31,0.42) 0%, rgba(29,29,31,0.16) 45%, rgba(29,29,31,0) 72%)', opacity: hov * (1 - 0.5 * down) * (1 - off), filter: `blur(${lerp(16, 5, hov)}px)`, transform: 'translateZ(50px)' }} />
            <div style={{ position: 'absolute', left: TAP.x - discR, top: TAP.y - discR, width: 2 * discR, height: 2 * discR, borderRadius: '50%', background: 'rgba(29,29,31,0.26)', border: '3px solid rgba(255,255,255,0.9)', boxShadow: '0 6px 18px rgba(29,29,31,0.2), inset 0 0 0 1px rgba(29,29,31,0.1)', opacity: down * (1 - off), transform: 'translateZ(60px)' }} />
          </>
        ) : null}
        {splash > 0 && splash < 1 ? (
          <div style={{ position: 'absolute', left: TAP.x - 150, top: TAP.y - 150, width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(86,204,242,0.45) 0%, rgba(61,155,249,0.18) 40%, rgba(37,110,255,0) 70%)', opacity: 1 - splash, transform: `translateZ(46px) scale(${0.35 + 0.75 * splash})` }} />
        ) : null}
        {ripple(T.tap + 1, 14, 190, 0.9, 8)}
        {ripple(T.tap + 4, 16, 250, 0.45, 4)}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ payoff */

/** The handoff: focus racks off the words (0 sharp → 1 off) … */
const rack = (f: number) => interpolate(f, [T.hand, LEN - 1], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
/** … while the full stop is tossed (0 at rest → 1 landed). */
const toss = (f: number) => interpolate(f, [T.hand, T.handed], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });

/** PAYOFF: the line slams down from the lens, lands, its full stop pops; a slow push while it holds; then the handoff. */
const Payoff: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < T.slam) return null;
  const lines = text.split('\n');
  const fall = interpolate(frame, [T.slam, T.hit], [0, 1], { ...clamp, easing: Easing.in(Easing.poly(1.8)) });
  const k = frame - T.hit;
  // It gives on impact and recovers (a damped dip under 1).
  const give = k > 0 ? 0.032 * Math.exp(-k / 2.6) * Math.sin(k * 1.05) : 0;
  const push = interpolate(frame, [T.hit, LEN], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const s = lerp(2.35, 1, fall) * (1 - give) * (1 + 0.065 * push);
  const rx = lerp(18, 0, fall) - 1.4 * push;
  const ry = lerp(-1.4, 1.4, push);
  const o = interpolate(frame, [T.slam, T.slam + 3], [0, 1], clamp);
  const sh = shake(frame, T.hit, 11, 10, 'send-slam');
  const dot = spring({ frame: frame - (T.hit + 1), fps, config: springs.dot, durationInFrames: 16 });
  const ring = interpolate(frame, [T.hit + 1, T.hit + 24], [0, 1], clamp);
  const d = TYPE * STOP_D;

  // The handoff (default line only: the full stop's rest is measured for it).
  const handoff = text === PAYOFF;
  const off = handoff ? rack(frame) : 0;
  const words: React.CSSProperties | undefined = off > 0 ? { filter: `blur(${(9 * off).toFixed(2)}px)`, opacity: 1 - 0.68 * off } : undefined;
  // The landing point in the payoff's own (scaled) space; its small tilt is ignored.
  const to = { x: (HANDOFF.x - BOX.left - W / 2) / s - STOP_REST.x, y: (HANDOFF.y - BOX.top - PAYOFF_Y) / s - STOP_REST.y };
  const at = (f: number) => {
    const p = handoff ? toss(f) : 0;
    return { x: to.x * p, y: to.y * p - 70 * Math.sin(Math.PI * p), g: lerp(1, STOP_GROW, p) };
  };
  const now = at(frame);
  const was = at(frame - 1);
  const zip = Math.min(1, Math.hypot(now.x - was.x, now.y - was.y) / 24);

  return (
    <div style={{ position: 'absolute', left: 0, width: W, top: PAYOFF_Y, height: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', transform: `translate(${sh.x}px, ${sh.y}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${s})` }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: o }}>
        {lines.map((line, i) => {
          const stop = i === lines.length - 1 && line.endsWith('.');
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'baseline', height: LH, fontSize: TYPE, fontWeight: 700, letterSpacing: `${TRACK}em`, lineHeight: `${LH}px`, whiteSpace: 'pre', color: ms.ink }}>
              <span style={words}>{stop ? line.slice(0, -1) : line}</span>
              {stop ? (
                <div style={{ position: 'relative', width: d, height: d, marginLeft: TYPE * STOP_GAP }}>
                  <Ring p={ring} radius={d * 1.4} width={4} />
                  {zip > 0.05
                    ? [1, 2, 3, 4].map((j) => {
                        const g = at(frame - j * 0.45);
                        return <Dot key={j} size={d} style={{ position: 'absolute', left: 0, top: 0, translate: `${g.x}px ${g.y}px`, scale: String(dot * g.g * (1 - 0.07 * j)), opacity: 0.34 * (1 - j / 5) * zip }} />;
                      })
                    : null}
                  <Dot size={d} style={{ position: 'absolute', left: 0, top: 0, translate: `${now.x}px ${now.y}px`, scale: String(dot * now.g) }} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Behind the payoff: a bloom of the mark's light that bursts on the hit and then breathes.
 * Wider than tall like the line, with a long soft falloff so it reads as light, not a disc.
 */
const Back: React.FC<{ handoff: boolean }> = ({ handoff }) => {
  const frame = useCurrentFrame();
  if (frame < T.hit - 1) return null;
  const k = frame - T.hit;
  const burst = interpolate(frame, [T.hit - 1, T.hit + 3], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const grow = interpolate(frame, [T.hit - 1, T.hit + 26], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const o = burst * interpolate(frame, [T.hit + 2, T.hit + 20], [1.45, 1], clamp) * (1 + 0.07 * Math.sin(k / 8));
  const r = (280 + 420 * grow) * (1 + 0.025 * Math.sin(k / 11));
  const sh = shake(frame, T.hit, 11, 10, 'send-slam');
  // On the handoff it follows the full stop, gathers around it and dims toward the end card's faint opening halo.
  const p = handoff ? toss(frame) : 0;
  const off = handoff ? rack(frame) : 0;
  const g = 1 - 0.38 * off;
  const lit = o * (1 - 0.45 * off);
  const x = lerp(BOX.left + W / 2, HANDOFF.x, p) + sh.x;
  const y = lerp(BOX.top + PAYOFF_Y, HANDOFF.y, p) + sh.y;
  const rr = r * g;
  return (
    <AbsoluteFill
      style={{
        background: [
          `radial-gradient(ellipse ${rr * lerp(0.62, 0.5, p)}px ${rr * lerp(0.42, 0.5, p)}px at ${x}px ${y}px, rgba(86,204,242,${0.3 * lit}) 0%, rgba(86,204,242,${0.12 * lit}) 55%, rgba(86,204,242,0) 100%)`,
          `radial-gradient(ellipse ${rr * lerp(1.25, 1.05, p)}px ${rr * lerp(0.95, 1.05, p)}px at ${x}px ${y}px, rgba(61,155,249,${0.16 * lit}) 0%, rgba(61,155,249,${0.09 * lit}) 30%, rgba(37,110,255,${0.035 * lit}) 62%, rgba(37,110,255,0) 100%)`,
        ].join(', '),
        pointerEvents: 'none',
      }}
    />
  );
};

/** In front: the impact flash. */
const Front: React.FC = () => {
  const frame = useCurrentFrame();
  return <Flash o={interpolate(frame, [T.hit - 0.5, T.hit, T.hit + 4], [0, 0.32, 0], clamp)} />;
};

export const Send: React.FC<{ url?: string; copied?: string; payoff?: string }> = ({
  url = kit.url,
  copied = 'Link copied',
  payoff = PAYOFF,
}) => {
  const frame = useCurrentFrame();
  // Motion blur only for the big fast moves: the whip up, and the flight off plus the slam.
  const blur = (frame >= T.launch && frame <= T.tick) || (frame >= T.clear - 1 && frame <= T.hit + 10) ? 6 : 0;
  return (
    <Stage
      drift={false}
      blur={blur}
      back={<Back handoff={payoff === PAYOFF} />}
      front={<Front />}
      sfx={
        <>
          <Sfx src={asmr.tap(1)} at={T.tap} volume={0.42} />
          <Sfx src={asmr.pop(3)} at={T.toast + 1} volume={0.3} />
          <Sfx src={asmr.pop(1)} at={T.form + 2} volume={0.24} />
          <Sfx src={asmr.swish} at={T.launch - 1} volume={0.36} />
          <Sfx src={asmr.tick(2)} at={T.tick + 1} volume={0.34} />
          <Sfx src={whoosh.fast.src} at={T.hit - Math.round(whoosh.fast.peak * 30)} peak={Math.round(whoosh.fast.peak * 30)} volume={0.42} />
          <Sfx src={asmr.thump} at={T.hit} volume={0.5} />
          <Sfx src={asmr.pop(5)} at={T.hit + 2} volume={0.34} />
          {payoff === PAYOFF ? <Sfx src={asmr.swishSoft} at={T.hand} volume={0.22} /> : null}
        </>
      }
    >
      <CopySend url={url} copied={copied} />
      <Payoff text={payoff} />
    </Stage>
  );
};
