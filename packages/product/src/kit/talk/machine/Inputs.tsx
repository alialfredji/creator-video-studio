import React from 'react';
import { Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { ms } from '../../../theme';
import { PANEL, Panel, Ring, clamp } from '../Panel';
import { LightSweep, Odometer } from '../mk/common';
import { ClaudeMark } from './common';
import { APP, BRAND, creator } from './data';

/*
 * inputs: "Give it your audience, your product, and your voice." (split, 109 frames, 3.6 s)
 *
 * Cut 2 (2026-10-12). Mustafa on cut 1's turntable: "very hard to really read on mobile … this text is way
 * too small". Now one input owns the panel at a time, flat (nothing spinning or tilted), big type (labels
 * 84–140 px, nothing readable under 56 px), few elements. Claude stays as the thing being fed, quietly: a
 * small tile at the foot of the panel with three arcs round it; each input, once read, is swallowed into it
 * and its arc lights.
 *
 * Concepts weighed for cut 2:
 *   A. Three slides into Claude (BUILT): each input a centred stack (its own visual over its label) that
 *      lands on its word, then shrinks into Claude's tile at the foot. Biggest type, one thing per frame.
 *   B. A flat conveyor: the inputs ride a straight belt left to right into Claude. (The belt and the
 *      sideways read cost width; labels drop to ~60 px.)
 *   C. Kinetic type only: "audience", "product", "voice" with the data under each. (The captions already
 *      say his words; no visual that explains, which is his rule.)
 *
 * What lands where (beat frames from his words; the take re-times all of it):
 *   "Give"        people (avatar dots, never faces) drift in from the edges toward the middle.
 *   "your"        they gather; the first line of the label rises.
 *   "audience,"   they lock into one group with a ring; "Creators, / experts and / founder-led brands"
 *                 (BRAND.audience, verbatim) completes.
 *   → "your"      the slide shrinks into Claude; its first arc lights.
 *   "product,"    his Mysocial product card from Brand Studio rises in (the app's own icon, "Mysocial", its
 *                 one-line promise, verbatim) and a light sweeps it; on "and" it goes into Claude.
 *   "and your"    his avatar pops up, document cards fan out behind it, "42" starts rolling.
 *   "voice."      the cards square up and "42 documents" lands (BRAND.documents); it stays to the cut while
 *                 light flows down into Claude, the last arc lights and Claude pulses.
 *
 * Truth (kit/talk/machine/data.ts): BRAND.audience and BRAND.product (his Brand Studio product card,
 * list_brand_products, card bf734907); APP.icon is the app's own icon; BRAND.documents (42) from his Brand
 * Studio identity (get_brand_identity, 538d86e4); creator.avatar is his photo; ClaudeMark exactly.
 * ILLUSTRATIVE (drawn for the film): the people dots (how many, their colours and paths: people in general,
 * nobody in particular, not a count of anything); the card's layout (Brand Studio's product card simplified
 * to its name, promise and the app icon); the three document cards (they stand for the 42 and carry no text);
 * the count rolling up (the landing value is real); Claude's arcs, the swallowing and the light (the film's
 * machine motif, not a Claude screen).
 */

/** Panel px (940 × 670). The slides stay above y 505; Claude sits at the foot, 604 ± 70. */
const W = PANEL.width;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const prog = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], clamp);

/* ------------------------------------------------------------------ the schedule */

const EXIT = 7;

const makeSchedule = (at: GraphicProps['at'], frames: number) => {
  const find = (p: string) => {
    try {
      const v = at(p);
      return v > -40 && v < frames + 2 ? v : null;
    } catch {
      return null;
    }
  };
  const need = (p: string) => {
    const v = find(p);
    if (v === null) throw new Error(`Inputs: "${p}" is not spoken in this beat`);
    return v;
  };
  const A = Math.max(10, need('audience'));
  const P = Math.max(A + 22, need('product'));
  const V = Math.max(P + 22, need('voice'));
  const yA = Math.min(A - 4, find('your audience') ?? A - 8);
  const yV = Math.min(V - 8, find('and your voice') ?? V - 12);
  // Audience goes into Claude just before the card arrives; the card goes in as "and your" starts.
  const exitA = P - 11;
  const inP = P - 6;
  const exitP = Math.min(P + 19, yV - 5);
  // The voice stays to the cut; light carries it into Claude in the last half second.
  const feed = Math.min(V + 6, frames - 12);
  return { A, P, V, yA, yV, exitA, inP, exitP, feed, fed: feed + 7 };
};

/* ------------------------------------------------------------------ Claude, at the foot of the panel */

const CLAUDE = { x: W / 2, y: 604, size: 76, ring: 58 } as const;

/** Three arcs round Claude's tile, one per input, lit as each goes in (the mark's gradient). */
const Arcs: React.FC<{ lit: [number, number, number] }> = ({ lit }) => {
  const r = CLAUDE.ring;
  const arc = (k: number) => {
    const a0 = ((-90 + k * 120 + 12) * Math.PI) / 180;
    const a1 = ((-90 + k * 120 + 108) * Math.PI) / 180;
    return `M${(r * Math.cos(a0)).toFixed(2)} ${(r * Math.sin(a0)).toFixed(2)} A${r} ${r} 0 0 1 ${(r * Math.cos(a1)).toFixed(2)} ${(r * Math.sin(a1)).toFixed(2)}`;
  };
  return (
    <svg width={r * 2 + 24} height={r * 2 + 24} viewBox={`${-r - 12} ${-r - 12} ${r * 2 + 24} ${r * 2 + 24}`} style={{ position: 'absolute', left: -r - 12, top: -r - 12, overflow: 'visible' }}>
      <defs>
        <linearGradient id="inp-arc" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={ms.logo.a} />
          <stop offset="100%" stopColor={ms.logo.c} />
        </linearGradient>
      </defs>
      {[0, 1, 2].map((k) => (
        <g key={k}>
          <path d={arc(k)} fill="none" stroke="#dde1e8" strokeWidth={5} strokeLinecap="round" />
          {lit[k] > 0 ? (
            <>
              <path d={arc(k)} fill="none" stroke="rgba(86,204,242,0.45)" strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - lit[k]} opacity={0.5} />
              <path d={arc(k)} fill="none" stroke="url(#inp-arc)" strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - lit[k]} />
            </>
          ) : null}
        </g>
      ))}
    </svg>
  );
};

/* ------------------------------------------------------------------ audience: people gathering into one group */

/** People, as avatar gradients (as "Stay consistent" drew them): never faces, never anyone in particular. */
const PALETTE: Array<[string, string]> = [
  ['#FF9A8B', '#FF5E8A'],
  ['#FFC46B', '#FF8A4C'],
  ['#7EE8B5', '#22B59B'],
  ['#B39CFF', '#6E6BFF'],
  ['#FFE07A', '#F5A623'],
  ['#F7A1D0', '#C46BF5'],
  ['#8FD8F7', '#4C8DFF'],
  ['#BDE57E', '#4FBF6A'],
];

const PersonDot: React.FC<{ pal: number; size: number; style?: React.CSSProperties }> = ({ pal, size, style }) => (
  <div
    style={{
      position: 'absolute',
      width: size,
      height: size,
      borderRadius: '50%',
      background: `linear-gradient(135deg, ${PALETTE[pal][0]} 0%, ${PALETTE[pal][1]} 100%)`,
      border: `${Math.max(2, size * 0.08)}px solid ${ms.white}`,
      boxSizing: 'border-box',
      boxShadow: `0 ${size * 0.14}px ${size * 0.3}px rgba(29,29,31,0.16)`,
      ...style,
    }}
  />
);

/** The group: 19 people in a honeycomb (two rings round one), centred above the label. */
const GROUP = { cx: W / 2, cy: 118, step: 37, dot: 32, ring: 106 } as const;
const HEX = (() => {
  const cells: Array<{ x: number; y: number }> = [];
  for (let q = -2; q <= 2; q++) {
    for (let r = -2; r <= 2; r++) {
      if (Math.abs(q + r) > 2) continue;
      cells.push({ x: GROUP.step * (q + r / 2), y: GROUP.step * r * (Math.sqrt(3) / 2) });
    }
  }
  return cells.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
})();
const PEOPLE = HEX.map((cell, k) => {
  const r = (s: string) => random(`inputs2-person-${k}-${s}`);
  const a = r('a') * Math.PI * 2;
  return { cell, sx: Math.cos(a) * (260 + r('d') * 170), sy: Math.sin(a) * (70 + r('e') * 50), t: r('t'), pal: (k * 3 + Math.floor(r('c') * 3)) % PALETTE.length };
});

/** BRAND.audience, verbatim, broken into three lines that each read at a glance. */
const AUDIENCE_LINES = ['Creators,', 'experts and', 'founder-led brands'];
if (AUDIENCE_LINES.join(' ') !== BRAND.audience) throw new Error('Inputs: BRAND.audience changed; re-break AUDIENCE_LINES');
const AUD_LABEL = { top: 244, size: 84 } as const;

/* ------------------------------------------------------------------ product: the Brand Studio card */

const CARD = { w: 880, top: 66, pad: 40, icon: 132, name: 112, tagline: 56 } as const;

const AppIcon: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.225, overflow: 'hidden', flexShrink: 0, boxShadow: `0 ${size * 0.1}px ${size * 0.24}px rgba(29,29,31,0.22)` }}>
    <Img src={staticFile(APP.icon)} style={{ width: '100%', height: '100%', display: 'block' }} />
  </div>
);

/* ------------------------------------------------------------------ voice: his avatar, his documents, the count */

/** His avatar at the foot of a hand of document cards (pivot under it), "42 documents" below. */
const VOICE = { cx: W / 2, cy: 246, avatar: 144, cardW: 164, cardH: 210, pivot: 272 } as const;
/** The cards fan out behind the avatar, then gather on "voice.". */
const FAN = [-22, 0, 22];
const VOICE_LABEL = { top: 340, num: 140, word: 92 } as const;

const DocCard: React.FC = () => (
  <div style={{ position: 'absolute', inset: 0, borderRadius: 22, background: ms.white, border: `1.5px solid ${ms.line}`, boxShadow: '0 18px 40px rgba(29,29,31,0.12), 0 3px 8px rgba(29,29,31,0.05)' }}>
    <svg width={46} height={54} viewBox="0 0 26 30" style={{ position: 'absolute', left: 24, top: 22 }}>
      <path d="M3 2.5h13l7 7v18a1.5 1.5 0 0 1-1.5 1.5h-18A1.5 1.5 0 0 1 2 27.5v-24A1 1 0 0 1 3 2.5z" fill={ms.fill} stroke={ms.grey} strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M16 2.5v7h7" fill="none" stroke={ms.grey} strokeWidth={1.6} strokeLinejoin="round" />
    </svg>
  </div>
);

/* ------------------------------------------------------------------ type */

/** Lines that rise out of their own mask (room left for descenders), staggered. */
const RiseLines: React.FC<{ lines: string[]; at: number; size: number; color?: string; align?: 'center' | 'left' }> = ({ lines, at, size, color = ms.ink, align = 'center' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lh = size * 1.0;
  const pad = size * 0.3;
  return (
    <div>
      {lines.map((line, i) => {
        const p = spring({ frame: frame - at - i * 3, fps, config: { damping: 200, mass: 0.5, stiffness: 190 }, durationInFrames: 10 });
        return (
          <div key={i} style={{ height: lh + pad, marginBottom: -pad, overflow: 'hidden', textAlign: align }}>
            <div style={{ transform: `translateY(${(1 - p) * (lh + pad)}px)`, fontSize: size, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1, color, whiteSpace: 'nowrap' }}>{line}</div>
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ scene */

/** A slide that, from `at`, is swallowed into Claude: it shrinks toward the tile and fades as it arrives. */
const swallow = (frame: number, at: number, centre: { x: number; y: number }) => {
  const e = Easing.in(Easing.cubic)(prog(frame, at, at + EXIT));
  return {
    transform: `translate(${(CLAUDE.x - centre.x) * e}px, ${(CLAUDE.y - centre.y) * e}px) scale(${1 - 0.92 * e})`,
    transformOrigin: `${centre.x}px ${centre.y}px`,
    opacity: 1 - prog(frame, at + EXIT - 2, at + EXIT),
  } as React.CSSProperties;
};

export const Inputs: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const S = makeSchedule(at, frames);
  const inA = S.exitA + EXIT; // the audience is inside Claude
  const inPr = S.exitP + EXIT; // the product is inside Claude

  /* ---------------- Claude */
  const arcLit: [number, number, number] = [
    Easing.out(Easing.cubic)(prog(frame, inA - 1, inA + 8)),
    Easing.out(Easing.cubic)(prog(frame, inPr - 1, inPr + 8)),
    Easing.out(Easing.cubic)(prog(frame, S.fed - 1, S.fed + 6)),
  ];
  const gulp = [inA, inPr, S.fed].reduce((n, f) => n + (frame >= f ? Math.exp(-(frame - f) / 4) : 0), 0);
  const claudeIn = spring({ frame: frame + 6, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 10 });
  const full = prog(frame, S.fed, S.fed + 6);

  /* ---------------- audience */
  const gather = (t: number) => Easing.out(Easing.cubic)(prog(frame, -4 + t * 4, S.A - 2));
  const snap = spring({ frame: frame - S.A, fps, config: { damping: 13, mass: 0.5, stiffness: 230 }, durationInFrames: 10 });
  const lockRing = frame >= S.A ? prog(frame, S.A, S.A + 16) : 0;

  /* ---------------- product */
  const cardIn = spring({ frame: frame - S.inP, fps, config: { damping: 200, mass: 0.5, stiffness: 170 }, durationInFrames: 8 });

  /* ---------------- voice */
  const avatarIn = spring({ frame: frame - S.yV, fps, config: { damping: 12, mass: 0.5, stiffness: 200 }, durationInFrames: 12 });
  const fanOut = (i: number) => spring({ frame: frame - (S.yV + 2 + i * 2), fps, config: { damping: 14, mass: 0.5, stiffness: 200 }, durationInFrames: 10 });
  const square = spring({ frame: frame - S.V, fps, config: { damping: 15, mass: 0.5, stiffness: 240 }, durationInFrames: 10 });
  // The Odometer's last digit settles at 70% of its run: on "voice."
  const countP = prog(frame, S.yV + 2, S.yV + 2 + (S.V - S.yV - 2) / 0.7);
  const land = spring({ frame: frame - S.V, fps, config: { damping: 12, mass: 0.5, stiffness: 220 }, durationInFrames: 10 });

  // Everything breathes: each slide pushes in a touch over its life.
  const breathe = (from: number) => 1 + 0.025 * prog(frame, from, from + 60);

  /* ---------------- sound */
  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={0} volume={0.16} />
      <Sfx src={asmr.tick(0)} at={S.yA} volume={0.12} />
      <Sfx src={asmr.pop(2)} at={S.A} volume={0.34} />
      <Sfx src={asmr.swish} at={S.exitA} volume={0.12} />
      <Sfx src={asmr.tap(0)} at={inA} volume={0.36} />
      <Sfx src={asmr.swishSoft} at={S.inP} volume={0.14} />
      <Sfx src={asmr.pop(3)} at={S.P} volume={0.32} />
      <Sfx src={asmr.swish} at={S.exitP} volume={0.12} />
      <Sfx src={asmr.tap(1)} at={inPr} volume={0.36} />
      <Sfx src={asmr.pop(1)} at={S.yV} volume={0.22} />
      {FAN.map((_, i) => (
        <Sfx key={`f${i}`} src={asmr.tick(i + 1)} at={S.yV + 2 + i * 2} volume={0.1} />
      ))}
      <Sfx src={asmr.tap(3)} at={S.V} volume={0.34} />
      <Sfx src={asmr.pop(4)} at={S.V + 1} volume={0.24} />
      {[0, 1, 2].map((k) => (
        <Sfx key={`d${k}`} src={asmr.tick(k)} at={S.feed + 2 + k * 2} volume={0.08} />
      ))}
      <Sfx src={asmr.pop(5)} at={S.fed} volume={0.24} />
      <Sfx src={asmr.thump} at={S.fed} volume={0.16} />
    </>
  );

  /* ---------------- render */
  const showAudience = frame < S.exitA + EXIT;
  const showProduct = frame >= S.inP && frame < S.exitP + EXIT;
  const showVoice = frame >= S.yV;

  return (
    <Panel drift={false} sfx={sfx}>
      {/* audience */}
      {showAudience ? (
        <div style={{ position: 'absolute', inset: 0, ...swallow(frame, S.exitA, { x: W / 2, y: 260 }) }}>
          <div style={{ position: 'absolute', inset: 0, transform: `scale(${breathe(0)})`, transformOrigin: '50% 40%' }}>
            {/* the group's ring, locking on "audience," */}
            <div
              style={{
                position: 'absolute',
                left: GROUP.cx - GROUP.ring,
                top: GROUP.cy - GROUP.ring,
                width: GROUP.ring * 2,
                height: GROUP.ring * 2,
                borderRadius: '50%',
                border: `3px solid ${ms.logo.b}`,
                boxSizing: 'border-box',
                opacity: Easing.out(Easing.cubic)(prog(frame, S.A - 2, S.A + 3)),
                transform: `scale(${1.25 - 0.25 * snap})`,
                boxShadow: '0 0 40px rgba(86,204,242,0.35)',
              }}
            />
            <div style={{ position: 'absolute', left: GROUP.cx, top: GROUP.cy, width: 0, height: 0 }}>
              <Ring p={lockRing} radius={GROUP.ring} />
            </div>
            {PEOPLE.map((p, k) => {
              const g = gather(p.t);
              // drifting in toward a loose group, then snapping tight on "audience,"
              const loose = { x: p.cell.x * 1.5, y: p.cell.y * 1.5 };
              const x = lerp(lerp(p.sx, loose.x, g), p.cell.x, snap) + Math.sin(frame * 0.17 + k) * 1.2 * snap;
              const y = lerp(lerp(p.sy, loose.y, g), p.cell.y, snap) + Math.cos(frame * 0.15 + k * 1.3) * 1.2 * snap;
              const size = GROUP.dot * (1 + 0.12 * Math.sin(Math.PI * Math.min(1, snap)));
              return <PersonDot key={k} pal={p.pal} size={size} style={{ left: GROUP.cx + x - size / 2, top: GROUP.cy + y - size / 2, opacity: Math.min(1, g * 2.5) }} />;
            })}
            <div style={{ position: 'absolute', left: 0, right: 0, top: AUD_LABEL.top }}>
              <RiseLines lines={AUDIENCE_LINES} at={S.yA + 1} size={AUD_LABEL.size} />
            </div>
          </div>
        </div>
      ) : null}

      {/* product */}
      {showProduct ? (
        <div style={{ position: 'absolute', inset: 0, ...swallow(frame, S.exitP, { x: W / 2, y: CARD.top + 180 }) }}>
          <div
            style={{
              position: 'absolute',
              left: (W - CARD.w) / 2,
              top: CARD.top,
              width: CARD.w,
              boxSizing: 'border-box',
              padding: CARD.pad,
              borderRadius: 40,
              background: ms.white,
              border: `1px solid ${ms.line}`,
              boxShadow: '0 36px 80px rgba(29,29,31,0.12), 0 8px 18px rgba(29,29,31,0.06)',
              overflow: 'hidden',
              opacity: interpolate(cardIn, [0, 0.4], [0, 1], clamp),
              transform: `translateY(${(1 - cardIn) * 60}px) scale(${(0.94 + 0.06 * cardIn) * breathe(S.inP)})`,
            }}
          >
            {/* light sweep removed: Mustafa on cut 3, "the amount of times you do the sweep … scanning all the time"; kept only where something is scanned or arrives */}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 28 }}>
              <AppIcon size={CARD.icon} />
              <div style={{ fontSize: CARD.name, fontWeight: 700, letterSpacing: '-0.05em', lineHeight: 1, color: ms.ink }}>{BRAND.product.name}</div>
            </div>
            <div style={{ position: 'relative', marginTop: 28, textAlign: 'center', fontSize: CARD.tagline, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.12, color: ms.ink2, textWrap: 'balance' }}>
              {BRAND.product.tagline}
            </div>
          </div>
        </div>
      ) : null}

      {/* voice: stays to the cut */}
      {showVoice ? (
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${breathe(S.yV)})`, transformOrigin: '50% 40%' }}>
          {/* left and right first, the middle card on top, so the hand sits square under him */}
          {[0, 2, 1].map((i) => {
            const a = FAN[i];
            const p = fanOut(i);
            const ang = lerp(0, a, p) * (1 - 0.7 * square);
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: VOICE.cx - VOICE.cardW / 2,
                  top: VOICE.pivot - VOICE.cardH,
                  width: VOICE.cardW,
                  height: VOICE.cardH,
                  transformOrigin: '50% 100%',
                  transform: `translateX(${a * 2.6 * p * (1 - 0.55 * square)}px) rotate(${ang}deg) scale(${0.8 + 0.2 * p})`,
                  opacity: Math.min(1, p * 2),
                }}
              >
                <DocCard />
              </div>
            );
          })}
          <div style={{ position: 'absolute', left: VOICE.cx - VOICE.avatar / 2, top: VOICE.cy - VOICE.avatar / 2, width: VOICE.avatar, height: VOICE.avatar, transform: `scale(${avatarIn})` }}>
            <Img
              src={staticFile(creator.avatar)}
              style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block', border: `6px solid ${ms.white}`, boxSizing: 'border-box', boxShadow: '0 18px 44px rgba(29,29,31,0.22)' }}
            />
            {frame >= S.V ? (
              <div style={{ position: 'absolute', left: VOICE.avatar / 2, top: VOICE.avatar / 2, width: 0, height: 0 }}>
                <Ring p={prog(frame, S.V, S.V + 14)} radius={VOICE.avatar * 0.56} />
              </div>
            ) : null}
          </div>
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: VOICE_LABEL.top,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'baseline',
              gap: 26,
              opacity: prog(frame, S.yV + 1, S.yV + 5),
              transform: `translateY(${(1 - prog(frame, S.yV + 1, S.yV + 7)) * 30}px) scale(${0.96 + 0.04 * land})`,
            }}
          >
            <Odometer text={String(BRAND.documents)} p={countP} style={{ fontSize: VOICE_LABEL.num, fontWeight: 700, letterSpacing: '-0.05em', lineHeight: 1, color: ms.ink }} />
            <span style={{ fontSize: VOICE_LABEL.word, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1, color: ms.ink }}>documents</span>
          </div>
        </div>
      ) : null}

      {/* light carrying the voice into Claude */}
      {frame >= S.feed && frame < S.fed + 4
        ? [0, 1, 2].map((k) => {
            const t = prog(frame, S.feed + k * 2, S.feed + k * 2 + 5);
            if (t <= 0 || t >= 1) return null;
            const y = lerp(VOICE_LABEL.top + VOICE_LABEL.num + 10, CLAUDE.y - CLAUDE.size / 2, Easing.in(Easing.quad)(t));
            return (
              <div key={k} style={{ position: 'absolute', left: CLAUDE.x - 7 + (k - 1) * 26 * (1 - t), top: y - 7, width: 14, height: 14, borderRadius: '50%', background: ms.logo.c, boxShadow: '0 0 0 5px rgba(86,204,242,0.25), 0 -18px 16px -6px rgba(86,204,242,0.45)' }} />
            );
          })
        : null}

      {/* Claude: quiet, at the foot; it takes each input in */}
      <div style={{ position: 'absolute', left: CLAUDE.x, top: CLAUDE.y, width: 0, height: 0, opacity: claudeIn }}>
        <div
          style={{
            position: 'absolute',
            left: -110,
            top: -110,
            width: 220,
            height: 220,
            borderRadius: '50%',
            background: `radial-gradient(circle, rgba(86,204,242,${0.1 + 0.18 * Math.min(1, gulp) + 0.12 * full}) 0%, rgba(61,155,249,0.06) 45%, rgba(37,110,255,0) 70%)`,
          }}
        />
        <Arcs lit={arcLit} />
        <div style={{ position: 'absolute', left: -CLAUDE.size / 2, top: -CLAUDE.size / 2, transform: `scale(${1 + 0.08 * Math.min(1, gulp)})` }}>
          <ClaudeMark size={CLAUDE.size} uid="inputs-claude" style={{ filter: 'drop-shadow(0 10px 18px rgba(217,119,87,0.30))' }} />
        </div>
        {[inA, inPr, S.fed].map((f, k) => (frame >= f ? <Ring key={k} p={prog(frame, f, f + 14)} radius={CLAUDE.ring} /> : null))}
      </div>
    </Panel>
  );
};
