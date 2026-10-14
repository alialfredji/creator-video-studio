import React from 'react';
import { Easing, interpolate, interpolateColors, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { full } from '../../../lib/format';
import { font, ms } from '../../../theme';
import { PANEL, Panel, clamp } from '../Panel';
import { LightSweep, shake } from '../mk/common';
import { OutlierCard } from './common';
import { OUTLIERS, PICKED } from './data';

/*
 * "what are people responding to" (No idea what to post, beat `responding`, split, 67 frames).
 *
 * Frame 0 is `ask`'s last frame (Ask.tsx documents it): the picked outlier (OUTLIERS[0] =
 * PICKED, lit, 27×, 230 wide) centred on the panel's middle line at the left, the "1,997
 * comments" pill top right, Panel's default end-of-beat drift, comment bubbles streaming out
 * of the card's right edge. The pill lifts away, the stage eases into this scene's own drift,
 * the card rises and leans toward the open space, and its own progress bar drops out of it and
 * unrolls into the video's whole timeline, 0:00 → 1:46 (PICKED.durationSeconds), with a heat
 * curve over it like a "most replayed" graph. The bubbles (a coloured person dot and a reaction
 * badge: heart, smile, "…"; never words) arc down onto the timeline and each landing nudges
 * the curve.
 *
 *   unroll    frame 0 → ~14   (the pill hands off, the card's bar becomes the big timeline)
 *   converge  "people"        (a target ring opens on one moment; the flow bends toward it)
 *   spike     "responding"    (that moment shoots up into a hot peak, the playhead snaps to it,
 *                              hearts rise off the top, a light sweep crosses the card)
 *
 * Facts (kit/talk/idea/data.ts): the card is OUTLIERS[0] (= PICKED: 1M views, 27×), the
 * timeline's length is PICKED.durationSeconds (1:46).
 *
 * ILLUSTRATIVE (drawn for the film, not data): the heat curve's shape and WHICH MOMENT people
 * respond to (the peak at 64% of the timeline is placed by eye; Mysocial reads the comments,
 * it has no per-second reaction curve for this post), the playhead's run, the bubbles (how
 * many, their colours, reactions and paths) and the hearts. No timestamp is shown for the
 * peak because there is none to show.
 *
 * `questions` continues this exact picture (same card, timeline and stream, all driven by the
 * film's frame so the cut between the two beats is invisible), so the pieces it needs are
 * exported from here.
 */

export const W = PANEL.width; // 940
export const H = PANEL.height; // 670

/* ------------------------------------------------------------- layout */

const CARD_W = 230;
/** The picked card, panel-local: left of the panel, the open space to its right is where the comments fly. Same size and x as `ask` leaves it. */
export const CARD = { left: 40, top: 34, w: CARD_W, h: (CARD_W * 16) / 9, radius: 26 * (CARD_W / 300) } as const;
/** How far below CARD.top `ask` leaves the card (centred on the panel's middle line, Ask.tsx P_WORK). */
export const CARD_FROM_ASK = H / 2 - CARD.h / 2 - CARD.top;
/** The timeline: the track's centre line, its ends, its thickness; the labels sit under it. */
export const STRIP = { x0: 64, x1: 876, y: 568, track: 10, labelTop: 594 } as const;
/** The moment people respond to, as a share of the video (ILLUSTRATIVE, see above). */
export const PEAK_T = 0.64;
const PEAK_S = 0.034;
export const PEAK_H = 350;
export const xOf = (t: number) => STRIP.x0 + t * (STRIP.x1 - STRIP.x0);

const gauss = (t: number, mu: number, s: number) => Math.exp(-((t - mu) * (t - mu)) / (2 * s * s));

/** The quiet curve under everything: a "most replayed"-style hill line, low everywhere, rising a little toward the moment. */
const PH = [0, 1, 2, 3].map((i) => random(`rsp-ambient-${i}`) * Math.PI * 2);
const ambient = (t: number) => {
  const a =
    15 +
    8 * Math.sin(2 * Math.PI * 1.15 * t + PH[0]) +
    6 * Math.sin(2 * Math.PI * 2.9 * t + PH[1]) +
    4.5 * Math.sin(2 * Math.PI * 6.3 * t + PH[2]) +
    3 * Math.sin(2 * Math.PI * 11.7 * t + PH[3]);
  const near = 24 * gauss(t, PEAK_T, 0.07);
  const edge = Math.min(1, t / 0.025, (1 - t) / 0.025);
  return Math.max(5, a + near) * Math.max(0, edge);
};

export type Ripple = { t: number; a: number };

/** Curve height (px above the track) at t. */
export const heightAt = (t: number, grow: number, peakH: number, ripples: Ripple[] = []) => {
  let h = ambient(t) * grow * grow + peakH * gauss(t, PEAK_T, PEAK_S);
  for (const r of ripples) h += r.a * gauss(t, r.t, 0.016);
  return h;
};

/** The peak's slow breathing once it has spiked, on the film's clock so it carries across the cut. */
export const breathe = (g: number) => 7 * Math.sin(g / 5.5);

/** How far the camera has leaned in on the moment when `responding` ends (and `questions` begins). */
export const PUSH_END = 0.045;
/** The point the camera leans toward: the peak's upper body. */
export const PUSH_ORIGIN = { x: STRIP.x0 + PEAK_T * (STRIP.x1 - STRIP.x0), y: STRIP.y - PEAK_H * 0.55 } as const;

/** The whole panel drifts on the film's clock (not per beat), so responding → questions doesn't jump. */
export const driftStyle = (g: number, fromPanelEnd = 0): React.CSSProperties => {
  // fromPanelEnd 1 = exactly where Panel's default drift ends a beat (translateX −10, rotateZ 0.35°, scale 1.025)
  const k = fromPanelEnd;
  const tx = (1 - k) * 7 * Math.sin(g / 47) + k * -10;
  const ty = (1 - k) * 3 * Math.sin(g / 33);
  const rz = (1 - k) * 0.3 * Math.sin(g / 61) + k * 0.35;
  const sc = (1 - k) * (1.004 + 0.008 * Math.sin(g / 71)) + k * 1.025;
  return { transform: `translateX(${tx.toFixed(2)}px) translateY(${ty.toFixed(2)}px) rotateZ(${rz.toFixed(3)}deg) scale(${sc.toFixed(4)})` };
};

const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* ------------------------------------------------------------ timeline */

/**
 * The video's timeline: track, progress, playhead, the heat curve, 0:00 and 1:46.
 * grow 0 → 1 unrolls it out of the card's own progress bar; heat 0 → 1 colours the peak.
 */
export const HeatStrip: React.FC<{
  uid: string;
  grow: number;
  peakH: number;
  heat: number;
  play: number;
  snap: number;
  target?: number;
  targetAge?: number;
  ripples?: Ripple[];
  cardDy?: number;
}> = ({ uid, grow, peakH, heat, play, snap, target = 0, targetAge = 0, ripples = [], cardDy = 0 }) => {
  const left = interpolate(grow, [0, 1], [CARD.left + 16, STRIP.x0]);
  const right = interpolate(grow, [0, 1], [CARD.left + CARD.w - 16, STRIP.x1]);
  const y = interpolate(grow, [0, 1], [CARD.top + cardDy + CARD.h - 6, STRIP.y]);
  const base = y - STRIP.track / 2;
  const at = (t: number) => left + t * (right - left);
  const N = 140;
  const pts: string[] = [];
  for (let k = 0; k < N; k++) {
    const t = k / (N - 1);
    pts.push(`${at(t).toFixed(1)} ${(base - heightAt(t, grow, peakH, ripples) * grow).toFixed(1)}`);
  }
  const area = `M${left.toFixed(1)} ${base.toFixed(1)} L${pts.join(' L')} L${right.toFixed(1)} ${base.toFixed(1)} Z`;
  const line = `M${pts.join(' L')}`;
  const cool = '#c3d1ec';
  const coolLine = '#a7badf';
  const h1 = Math.min(1, Math.max(0, heat));
  const stops = (c: string) => [
    { o: 0, c },
    { o: PEAK_T - 0.15, c },
    { o: PEAK_T - 0.05, c: interpolateColors(h1, [0, 1], [c, ms.logo.a]) },
    { o: PEAK_T, c: interpolateColors(h1, [0, 1], [c, ms.logo.c]) },
    { o: PEAK_T + 0.05, c: interpolateColors(h1, [0, 1], [c, ms.logo.b]) },
    { o: PEAK_T + 0.15, c },
    { o: 1, c },
  ];
  const px = at(PEAK_T);
  const playX = at(play);
  const playTop = base - heightAt(play, grow, peakH, ripples) * grow;
  const labelsIn = interpolate(grow, [0.55, 1], [0, 1], clamp);
  return (
    <>
      {/* the moment's glow, behind everything */}
      {heat > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            left: px - 210,
            top: base - peakH * 0.62 - 210,
            width: 420,
            height: 420,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(86,204,242,0.42) 0%, rgba(61,155,249,0.18) 40%, rgba(37,110,255,0) 70%)',
            opacity: h1,
            transform: `scale(${0.7 + 0.3 * h1})`,
          }}
        />
      ) : null}
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <defs>
          <linearGradient id={`${uid}-fill`} gradientUnits="userSpaceOnUse" x1={left} x2={right} y1={0} y2={0}>
            {stops(cool).map((s, i) => (
              <stop key={i} offset={Math.min(1, Math.max(0, s.o))} stopColor={s.c} />
            ))}
          </linearGradient>
          <linearGradient id={`${uid}-line`} gradientUnits="userSpaceOnUse" x1={left} x2={right} y1={0} y2={0}>
            {stops(coolLine).map((s, i) => (
              <stop key={i} offset={Math.min(1, Math.max(0, s.o))} stopColor={s.c} />
            ))}
          </linearGradient>
          <linearGradient id={`${uid}-fade`} x1={0} x2={0} y1={0} y2={1}>
            <stop offset={0} stopColor="#fff" stopOpacity={1} />
            <stop offset={1} stopColor="#fff" stopOpacity={0.45} />
          </linearGradient>
          <mask id={`${uid}-mask`} maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
            <rect x={0} y={base - peakH - 80} width={W} height={peakH + 80} fill={`url(#${uid}-fade)`} />
          </mask>
        </defs>
        <path d={area} fill={`url(#${uid}-fill)`} opacity={0.62} mask={`url(#${uid}-mask)`} />
        <path d={line} fill="none" stroke={`url(#${uid}-line)`} strokeWidth={3.2} strokeLinejoin="round" />
        {/* the playhead's line up through the curve once it has snapped */}
        {snap > 0.01 ? <line x1={playX} x2={playX} y1={base - 2} y2={playTop + 4} stroke={ms.logo.c} strokeWidth={3} strokeLinecap="round" opacity={0.85 * snap} /> : null}
      </svg>

      {/* the target: where the flow is going, opened on "people" */}
      {target > 0.01
        ? [0, 1].map((k) => {
            const p = ((targetAge / 18 + k * 0.5) % 1 + 1) % 1;
            return (
              <div
                key={k}
                style={{
                  position: 'absolute',
                  left: px - 40,
                  top: y - 40,
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  border: `3px solid ${ms.logo.b}`,
                  opacity: target * (1 - p) * 0.75,
                  transform: `scale(${0.35 + p * 0.9})`,
                }}
              />
            );
          })
        : null}

      {/* the track, the progress up to the playhead, the playhead */}
      <div style={{ position: 'absolute', left, top: y - STRIP.track / 2, width: right - left, height: STRIP.track, borderRadius: STRIP.track / 2, background: '#dcdce2' }} />
      <div
        style={{
          position: 'absolute',
          left,
          top: y - STRIP.track / 2,
          width: Math.max(0, playX - left),
          height: STRIP.track,
          borderRadius: STRIP.track / 2,
          background: `linear-gradient(90deg, ${ms.logo.a} 0%, ${ms.logo.b} 55%, ${ms.logo.c} 100%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: playX - 19,
          top: y - 19,
          width: 38,
          height: 38,
          borderRadius: '50%',
          background: `radial-gradient(circle at 30% 25%, ${ms.logo.a} 0%, ${ms.logo.b} 50%, ${ms.logo.c} 100%)`,
          border: `5px solid ${ms.white}`,
          boxSizing: 'border-box',
          boxShadow: `0 6px 16px rgba(37,110,255,0.35), 0 0 ${24 * snap}px rgba(86,204,242,${0.7 * snap})`,
          opacity: interpolate(grow, [0.4, 0.8], [0, 1], clamp),
        }}
      />
      {/* the video's length, its own words: start and end only */}
      {[
        { text: '0:00', style: { left } as React.CSSProperties },
        { text: fmtTime(PICKED.durationSeconds), style: { left: right - 140, width: 140, textAlign: 'right' } as React.CSSProperties },
      ].map((l) => (
        <div
          key={l.text}
          style={{
            position: 'absolute',
            top: interpolate(grow, [0, 1], [y + 4, STRIP.labelTop]),
            fontSize: 40,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            color: ms.ink2,
            fontVariantNumeric: 'tabular-nums',
            lineHeight: 1,
            opacity: labelsIn,
            ...l.style,
          }}
        >
          {l.text}
        </div>
      ))}
    </>
  );
};

/* ---------------------------------------------------------------- card */

/** The picked outlier, standing a little toward the timeline, with its own progress bar along the bottom edge. */
export const PickedCard: React.FC<{ g: number; play: number; dy?: number; tilt?: number; sweep?: number; kick?: number; opacity?: number }> = ({ g, play, dy = 0, tilt = 1, sweep = 0, kick = 0, opacity = 1 }) => (
  <div style={{ position: 'absolute', left: CARD.left, top: CARD.top + dy, width: CARD.w, height: CARD.h, perspective: 1600, opacity }}>
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transform: `translateY(${(4 * tilt * Math.sin(g / 23)).toFixed(2)}px) rotateY(${(tilt * (9 + 1.5 * Math.sin(g / 41))).toFixed(2)}deg) rotateZ(${(-1 * tilt).toFixed(2)}deg) scale(${1 + 0.035 * kick})`,
        transformOrigin: '50% 50%',
      }}
    >
      <OutlierCard o={OUTLIERS[0]} width={CARD.w} lit={1} seed={0} style={{ boxShadow: '0 30px 70px rgba(29,29,31,0.28)' }} />
      <div style={{ position: 'absolute', inset: 0, borderRadius: CARD.radius, overflow: 'hidden', pointerEvents: 'none' }}>
        <LightSweep p={sweep} color="255,255,255" opacity={0.32} width={0.5} />
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 6, background: 'rgba(255,255,255,0.22)' }} />
        <div style={{ position: 'absolute', left: 0, bottom: 0, height: 6, width: `${(play * 100).toFixed(2)}%`, background: `linear-gradient(90deg, ${ms.logo.a}, ${ms.logo.c})` }} />
      </div>
    </div>
  </div>
);

/* ------------------------------------------------------------- bubbles */

/** Avatar gradients: people, not grey skeletons (the Audience palette). */
export const PALETTE: Array<[string, string]> = [
  ['#FF9A8B', '#FF5E8A'],
  ['#FFC46B', '#FF8A4C'],
  ['#7EE8B5', '#22B59B'],
  ['#B39CFF', '#6E6BFF'],
  ['#FFE07A', '#F5A623'],
  ['#F7A1D0', '#C46BF5'],
  ['#8FD8F7', '#4C8DFF'],
  ['#BDE57E', '#4FBF6A'],
];
export const avatarFill = (pal: number) => `linear-gradient(135deg, ${PALETTE[pal][0]} 0%, ${PALETTE[pal][1]} 100%)`;

export type Reaction = 'heart' | 'dots' | 'smile';
const BADGE: Record<Reaction, string> = { heart: '#FF3B5C', dots: ms.ink, smile: '#FFAA1F' };

export const Glyph: React.FC<{ react: Reaction | 'ask'; size: number; color?: string }> = ({ react, size, color = '#fff' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block' }}>
    {react === 'heart' ? <path d="M12 20.6 4.6 13.4A4.7 4.7 0 0 1 11.2 6.7l.8.8.8-.8a4.7 4.7 0 0 1 6.6 6.7Z" fill={color} /> : null}
    {react === 'dots' ? [6.2, 12, 17.8].map((cx) => <circle key={cx} cx={cx} cy={12.5} r={2.3} fill={color} />) : null}
    {react === 'smile' ? (
      <>
        <circle cx={8.4} cy={9.4} r={1.9} fill={color} />
        <circle cx={15.6} cy={9.4} r={1.9} fill={color} />
        <path d="M6.6 13.4c1.3 2.6 3.2 3.9 5.4 3.9s4.1-1.3 5.4-3.9" stroke={color} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      </>
    ) : null}
    {react === 'ask' ? (
      <text x={12} y={19.2} textAnchor="middle" fontFamily={font.sans} fontSize={21} fontWeight={800} fill={color}>
        ?
      </text>
    ) : null}
  </svg>
);

/** A comment, abstracted (the Audience bubble): a white speech bubble holding a person (a coloured dot) and how they reacted. */
export const ReactionBubble: React.FC<{ h: number; pal: number; react: Reaction; grey?: number }> = ({ h, pal, react, grey = 0 }) => {
  const w = h * 1.62;
  const badge = h * 0.52;
  return (
    <div style={{ position: 'relative', width: w, height: h, filter: grey > 0 ? `grayscale(${grey})` : undefined }}>
      <div
        style={{
          position: 'absolute',
          left: h * 0.34,
          bottom: -h * 0.11,
          width: h * 0.3,
          height: h * 0.3,
          background: ms.white,
          borderRight: `1.5px solid ${ms.line}`,
          borderBottom: `1.5px solid ${ms.line}`,
          transform: 'rotate(45deg)',
          borderBottomRightRadius: 3,
        }}
      />
      <div style={{ position: 'absolute', inset: 0, borderRadius: h / 2, background: ms.white, border: `1.5px solid ${ms.line}`, boxShadow: '0 10px 24px rgba(29,29,31,0.10)' }} />
      <div
        style={{
          position: 'absolute',
          left: h * 0.14,
          top: h * 0.14,
          width: h * 0.72,
          height: h * 0.72,
          borderRadius: '50%',
          background: avatarFill(pal),
          boxShadow: 'inset 0 -3px 6px rgba(0,0,0,0.10), inset 0 3px 6px rgba(255,255,255,0.35)',
        }}
      />
      <div style={{ position: 'absolute', right: h * 0.16, top: (h - badge) / 2, width: badge, height: badge, borderRadius: '50%', background: BADGE[react], display: 'grid', placeItems: 'center' }}>
        <Glyph react={react} size={badge * 0.72} />
      </div>
    </div>
  );
};

/** A tapered streak from `tail` to `head`, `width` wide at the head (the Audience trail). */
export const streak = (tail: { x: number; y: number }, head: { x: number; y: number }, width: number) => {
  const dx = head.x - tail.x;
  const dy = head.y - tail.y;
  const len = Math.hypot(dx, dy);
  if (len < 4) return null;
  const nx = (-dy / len) * (width / 2);
  const ny = (dx / len) * (width / 2);
  return `M${tail.x.toFixed(1)} ${tail.y.toFixed(1)} L${(head.x + nx).toFixed(1)} ${(head.y + ny).toFixed(1)} L${(head.x - nx).toFixed(1)} ${(head.y - ny).toFixed(1)} Z`;
};

/**
 * The stream of comments out of the card, scheduled on the FILM's frame (g) so `questions` can
 * draw the very same bubbles where `responding` left them. Bubble k leaves the card at
 * k × SPACING; before "people" each heads for its own spot on the timeline, after it they bend
 * toward the moment (a few stay free so the flow never looks mechanical).
 */
const SPACING = 1.15;
export type Rx = {
  k: number;
  launch: number;
  dur: number;
  ox: number;
  oy: number;
  t: number;
  tp: number;
  free: boolean;
  lift: number;
  d: number;
  pal: number;
  react: Reaction;
  tilt: number;
};
export const streamBubble = (k: number, seed = 'rsp'): Rx => {
  const r = (s: string) => random(`${seed}-${k}-${s}`);
  const x = r('r');
  return {
    k,
    launch: k * SPACING + (r('j') - 0.5) * 0.8,
    dur: 20 + r('u') * 9,
    // out of the card's right edge, below its 27× pill
    ox: CARD.left + CARD.w * (0.8 + 0.2 * r('x')),
    oy: CARD.top + CARD.h * (0.3 + 0.5 * r('y')),
    t: 0.3 + 0.67 * r('t'),
    tp: PEAK_T + (r('p') - 0.5) * 0.04,
    free: r('f') < 0.14,
    lift: 60 + r('l') * 190,
    d: r('d'),
    pal: Math.floor(r('c') * PALETTE.length),
    react: x < 0.5 ? 'heart' : x < 0.78 ? 'smile' : 'dots',
    tilt: (r('w') - 0.5) * 14,
  };
};
/** Every stream bubble that could be on screen at film frame g. */
export const streamAround = (g: number, seed = 'rsp') => {
  const out: Rx[] = [];
  for (let k = Math.floor((g - 36) / SPACING); k <= Math.ceil(g / SPACING) + 1; k++) {
    const b = streamBubble(k, seed);
    if (b.launch <= g + 0.5 && g - b.launch <= b.dur + 1) out.push(b);
  }
  return out;
};
export const bubbleH = (d: number) => 36 + 26 * d;
/** Depth of field: the farthest and nearest bubbles go soft. */
export const bubbleBlur = (d: number) => (d < 0.15 ? (0.15 - d) * 14 : d > 0.86 ? (d - 0.86) * 12 : 0);

/** Where a bubble is, `s` (0 → 1) along its arc from the card to timeline point tEff. */
export const arcPos = (b: { ox: number; oy: number; lift: number }, s: number, tEff: number, grow: number, peakH: number, oyShift = 0) => {
  const x2 = xOf(tEff);
  const y2 = STRIP.y - STRIP.track / 2 - heightAt(tEff, grow, peakH) * 0.72 - 6;
  const oy = b.oy + oyShift;
  const cx = (b.ox + x2) / 2;
  const cy = Math.min(oy, y2) - b.lift;
  const q = 1 - s;
  return { x: q * q * b.ox + 2 * q * s * cx + s * s * x2, y: q * q * oy + 2 * q * s * cy + s * s * y2 };
};

/** Hearts rising off the peak, on the film's clock; spawned from `since` to `until` (film frames). */
export const Embers: React.FC<{ g: number; since: number; until?: number; peakH: number; opacity?: number }> = ({ g, since, until = Infinity, peakH, opacity = 1 }) => {
  const els: React.ReactNode[] = [];
  const EVERY = 3;
  const LIFE = 34;
  for (let m = Math.floor((g - LIFE) / EVERY); m <= Math.floor(g / EVERY); m++) {
    const born = m * EVERY;
    if (born < since || born > until) continue;
    const age = g - born;
    if (age < 0 || age > LIFE) continue;
    const r = (s: string) => random(`ember-${m}-${s}`);
    // up and fanning out off the tip
    const x = xOf(PEAK_T) + (r('x') - 0.5) * 40 + (r('x') - 0.5) * age * 3.2 + Math.sin(age / 5 + r('p') * 6) * 8;
    const y = STRIP.y - STRIP.track / 2 - peakH - 6 - age * (4.6 + r('v') * 2.4);
    const size = 26 + r('s') * 16;
    const o = Math.min(1, age / 4) * interpolate(age, [LIFE - 12, LIFE], [1, 0], clamp) * opacity;
    els.push(
      <div key={m} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, opacity: o, transform: `scale(${0.6 + 0.4 * Math.min(1, age / 8)}) rotate(${(r('r') - 0.5) * 30}deg)`, filter: 'drop-shadow(0 4px 8px rgba(255,59,92,0.35))' }}>
        <Glyph react="heart" size={size} color="#FF3B5C" />
      </div>,
    );
  }
  return <>{els}</>;
};

/* --------------------------------------------------------------- scene */

export const Responding: React.FC<GraphicProps> = ({ at, start, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = start + frame;

  // His words → frames, kept in order.
  const P = at('people');
  const R = Math.max(at('responding'), P + 8);

  /* the handover from `ask`: its stage drift, its card pose (centred, untilted), its count pill */
  const hand = interpolate(frame, [0, 16], [1, 0], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const rise = spring({ frame: frame - 1, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 15 });
  const cardDyAt = (f: number) => CARD_FROM_ASK * (1 - spring({ frame: f - 1, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 15 }));
  const cardDy = CARD_FROM_ASK * (1 - rise);
  const pillOut = interpolate(frame, [0, 9], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });

  /* the timeline */
  const grow = spring({ frame: frame - 2, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 14 });
  const pre = interpolate(frame, [P + 6, R], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const spike = spring({ frame: frame - R, fps, config: { damping: 11, mass: 0.6, stiffness: 170 }, durationInFrames: 20 });
  const peakH = 46 * pre * (1 - Math.min(1, spike)) + (PEAK_H + breathe(g)) * spike;
  const heat = Math.max(0.22 * pre, spike);
  const snapP = spring({ frame: frame - R - 1, fps, config: { damping: 15, mass: 0.5, stiffness: 230 }, durationInFrames: 10 });
  const playRun = 0.04 + 0.13 * interpolate(frame, [0, R], [0, 1], clamp);
  const play = playRun + (PEAK_T - playRun) * snapP;
  const target = interpolate(frame, [P, P + 4], [0, 1], clamp) * interpolate(frame, [R, R + 6], [1, 0], clamp);
  const sweep = interpolate(frame, [R + 1, R + 17], [0, 1], clamp);
  const kick = interpolate(frame, [R, R + 3, R + 16], [0, 1, 0], clamp);
  const punch = interpolate(frame, [R, R + 3, R + 22], [0, 1, 0], { ...clamp, easing: Easing.out(Easing.quad) });
  const sh = shake(frame, R, 3.5, 9, 'rsp');
  /** After the spike the camera leans in on the moment; `questions` starts from PUSH_END and pulls back out. */
  const push = PUSH_END * interpolate(frame, [R, frames], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });

  /* the stream: before "people" spread along the timeline, after it bent to the moment */
  const convFrom = start + P;
  const conv = (gg: number) => interpolate(gg, [convFrom, convFrom + 9], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const tEff = (b: Rx, gg: number) => (b.free ? b.t : b.t + (b.tp - b.t) * conv(gg));
  const ripples: Ripple[] = [];
  const trails: Array<{ d: string; fill: string; o: number }> = [];
  const bubbles: React.ReactNode[] = [];
  for (const b of streamAround(g).sort((a, z) => a.d - z.d)) {
    const age = g - b.launch;
    const s = Math.min(1, Math.max(0, age / b.dur));
    if (age >= b.dur) {
      const since = age - b.dur;
      if (since <= 12) ripples.push({ t: tEff(b, b.launch + b.dur), a: 9 * (1 - since / 12) });
      continue;
    }
    const te = tEff(b, g);
    const shift = cardDyAt(b.launch - start);
    const pos = arcPos(b, s, te, grow, peakH, shift);
    const back = arcPos(b, Math.max(0, (age - 4) / b.dur), te, grow, peakH, shift);
    const h = bubbleH(b.d);
    const scaleIn = interpolate(age, [0, 6], [0.3, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) });
    const scaleOut = interpolate(s, [0.84, 1], [1, 0.2], clamp);
    const o = Math.min(1, age / 2.5) * interpolate(s, [0.86, 1], [1, 0], clamp);
    const tr = streak(back, pos, h * 0.62);
    if (tr) trails.push({ d: tr, fill: PALETTE[b.pal][0], o: 0.28 * o });
    bubbles.push(
      <div key={b.k} style={{ position: 'absolute', left: pos.x - (h * 1.62) / 2, top: pos.y - h / 2, opacity: o, transform: `scale(${scaleIn * scaleOut}) rotate(${b.tilt}deg)`, filter: bubbleBlur(b.d) > 0 ? `blur(${bubbleBlur(b.d).toFixed(2)}px)` : undefined }}>
        <ReactionBubble h={h} pal={b.pal} react={b.react} />
      </div>,
    );
  }

  /* sound: the unroll, a tick now and then as comments land, the bend, the spike and the snap */
  const landTicks: number[] = [];
  for (let k = Math.ceil(start / SPACING); k * SPACING < start + R - 2; k++) {
    const b = streamBubble(k);
    const land = Math.round(b.launch + b.dur - start);
    if (k % 5 === 0 && land > 3 && land < R - 2) landTicks.push(land);
  }
  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={1} volume={0.22} />
      {landTicks.map((t, i) => (
        <Sfx key={`t${i}`} src={asmr.tick(i)} at={t} volume={0.11 + 0.01 * i} />
      ))}
      <Sfx src={asmr.swishLong} at={P} volume={0.22} />
      <Sfx src={asmr.pop(4)} at={R} volume={0.5} />
      <Sfx src={asmr.thump} at={R} volume={0.3} />
      <Sfx src={asmr.tap(1)} at={R + 5} volume={0.32} />
      <Sfx src={asmr.tick(2)} at={R + 14} volume={0.12} />
      <Sfx src={asmr.tick(3)} at={R + 24} volume={0.1} />
    </>
  );

  return (
    <Panel sfx={sfx} drift={false}>
      <div style={{ position: 'absolute', inset: 0, ...driftStyle(g, hand) }}>
        <div style={{ position: 'absolute', inset: 0, transform: `translate(${sh.x}px, ${sh.y}px) scale(${(1 + 0.028 * punch) * (1 + push)})`, transformOrigin: `${PUSH_ORIGIN.x}px ${PUSH_ORIGIN.y}px` }}>
          <HeatStrip uid="rsp" grow={grow} peakH={peakH} heat={heat} play={play} snap={snapP} target={target} targetAge={frame - P} ripples={ripples} cardDy={cardDy} />
          <PickedCard g={g} play={play} dy={cardDy} tilt={rise} sweep={sweep} kick={kick} />
          {/* ask's count, handed off: it lifts away as the timeline takes over */}
          {pillOut < 1 ? (
            <div style={{ position: 'absolute', left: 305, width: 610, top: 112, display: 'flex', justifyContent: 'center', transform: `translateY(calc(-50% - ${(pillOut * 26).toFixed(1)}px)) scale(${(1 - 0.18 * pillOut).toFixed(3)})`, opacity: 1 - pillOut }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, padding: '12px 36px 14px', borderRadius: 999, background: ms.white, border: `1.5px solid ${ms.line}`, boxShadow: '0 24px 60px rgba(29,29,31,0.12), 0 4px 12px rgba(29,29,31,0.06)', whiteSpace: 'nowrap', fontFamily: font.sans }}>
                <span style={{ fontSize: 84, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1, color: ms.ink, fontVariantNumeric: 'tabular-nums' }}>{full(PICKED.comments)}</span>
                <span style={{ fontSize: 42, fontWeight: 600, letterSpacing: '-0.02em', color: ms.ink2 }}>comments</span>
              </div>
            </div>
          ) : null}
          <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
            {trails.map((t, i) => (
              <path key={i} d={t.d} fill={t.fill} opacity={t.o} />
            ))}
          </svg>
          {bubbles}
          <Embers g={g} since={start + R + 2} peakH={peakH} />
        </div>
      </div>
    </Panel>
  );
};
