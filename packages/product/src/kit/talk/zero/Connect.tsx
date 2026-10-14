import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Panel, PANEL, Ring, clamp } from '../Panel';
import { LightSweep } from '../mk/common';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { LOGO_DOTS, LOGO_DOT_D } from '../../../lib/Logo';
import { bez, curvePath, type Pt } from '../../../lib/connect';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { logoGradient, ms } from '../../../theme';
import { SOURCES } from './data';

/*
 * "Connect your social accounts," (split, under 2 s, and the film holds this
 * graphic back 16 frames while the camera pulls out of the zoom, so it has
 * about 1.4 s and must read at a glance).
 *
 * The connect films' language (src/films/connect-loop: the loop's
 * mirror-symmetric board, StoryTall's rails into Mysocial, Cinematic's comet
 * packets), rebuilt for the 940×670 panel: the Mysocial mark sits in a white
 * core card on the panel's centre, the six sources (SOURCES in data.ts) fly in
 * from depth either side of it, three a side, and connect one after another,
 * zig-zagging down: each fires a comet that draws its rail into the core, a
 * check lands on its tile, and the core pulses. Every second landing charges
 * one dot of the mark (grey → the gradient); the sixth lights the core
 * (bloom, a light sweep, two rings) and the camera eases in on it, so the
 * beat ends on the lit core, centred, for "what worked" to come out of.
 * Packets keep flowing down the connected rails while the beat holds.
 *
 * Illustrative: the connecting itself (a staged moment; the product shows
 * accounts as connected, never a progress bar), the checks, the dots charging
 * and the packets. No names, numbers or words on screen: the captions carry
 * his words. YouTube and Substack are shown as sources Mysocial connects, with
 * no figures (truth-and-assets.md).
 *
 * Phrases: the connections run from the start of the graphic ("social" is
 * spoken about 7 frames in) and the sixth lands 8 frames after "accounts"
 * starts. If the beat runs short the arpeggio tightens; if it runs long the
 * final state holds with the packets flowing.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670
const CX = W / 2;
const CY = H / 2;

// The board (panel-local px). Tiles: even indexes on the left, odd on the
// right, a row per pair, so SOURCES connect in a zig-zag down the board.
const TILE = 136;
const COL_X = [118, W - 118];
const ROW_GAP = 206;
const tileAt = (i: number) => ({ x: COL_X[i % 2], y: CY + (Math.floor(i / 2) - 1) * ROW_GAP });
const CORE = 240;
const MARK = 148;
/** A rail from the tile's inner edge into the core's side, ending under the card so the comet disappears into it. */
const railOf = (i: number): [Pt, Pt, Pt, Pt] => {
  const { x, y } = tileAt(i);
  const s = i % 2 === 0 ? 1 : -1;
  const x0 = x + (s * TILE) / 2;
  const x3 = CX - s * (CORE / 2 - 24);
  return [[x0, y], [x0 + s * 95, y], [x3 - s * 115, CY], [x3, CY]];
};

const TRAVEL = 8; // frames a comet takes from its tile into the core
const PACKET_EVERY = 14;
const PACKET_TRAVEL = 11;
const DOT_ON = [1, 3, 5]; // the landings that light dot 0, 1, 2 of the mark
const GREY_DOT = '#dcdfe6';

const pull = Easing.bezier(0.4, 0, 0.7, 1); // comets accelerate into the core
const out = Easing.bezier(0.2, 0.8, 0.2, 1);
const io = Easing.bezier(0.65, 0, 0.35, 1);

/** A comet: a head and a fading tail sampled back along the rail (Cinematic.tsx, re-coloured for the light ground). */
const Comet: React.FC<{ curve: [Pt, Pt, Pt, Pt]; t: number; r: number; id: string; tail?: number }> = ({ curve, t, r, id, tail = 9 }) => {
  if (t <= 0 || t >= 1) return null;
  const vis = Math.min(1, t * 6) * Math.min(1, (1 - t) * 8);
  const [hx, hy] = bez(...curve, pull(t));
  return (
    <g>
      <circle cx={hx} cy={hy} r={r * 2.6} fill={ms.logo.a} opacity={0.22 * vis} />
      {Array.from({ length: tail }, (_, s) => {
        const tt = t - (s + 1) * 0.028;
        if (tt <= 0) return null;
        const [x, y] = bez(...curve, pull(tt));
        const k = 1 - (s + 1) / (tail + 1);
        return <circle key={`${id}-${s}`} cx={x} cy={y} r={r * (0.3 + 0.6 * k)} fill={ms.logo.a} opacity={vis * k * 0.7} />;
      })}
      <circle cx={hx} cy={hy} r={r} fill={ms.logo.c} opacity={vis} />
      <circle cx={hx - r * 0.25} cy={hy - r * 0.25} r={r * 0.42} fill="#ffffff" opacity={vis * 0.85} />
    </g>
  );
};

const Check: React.FC<{ p: number }> = ({ p }) =>
  p <= 0 ? null : (
    <div
      style={{
        position: 'absolute', right: -12, top: -12, width: 48, height: 48, borderRadius: '50%', background: ms.green,
        display: 'grid', placeItems: 'center', border: `3px solid ${ms.white}`, boxSizing: 'border-box',
        boxShadow: '0 6px 14px rgba(52,199,89,0.35)', scale: String(p), opacity: Math.min(1, p * 2),
      }}
    >
      <svg width={24} height={24} viewBox="0 0 20 20">
        <path d="M4 10.5l4 4 8-9" fill="none" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );

export const Connect: React.FC<GraphicProps> = ({ at, frames }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Land on his words; a phrase Whisper heard differently (or found only in a
  // later beat, "connect your accounts") falls back to a share of the beat.
  const phrase = (p: string, fallback: number) => {
    try {
      const v = at(p);
      return v > frames ? fallback : v;
    } catch {
      return fallback;
    }
  };
  const A = phrase('accounts', Math.round(frames * 0.5));
  const LAST = Math.round(Math.max(10, Math.min(A + 8, frames - 9)));
  const FIRST = Math.max(2, Math.min(8, LAST - 8));
  const land = (i: number) => Math.round(FIRST + ((LAST - FIRST) * i) / (SOURCES.length - 1));

  const sp = (from: number, config: { damping: number; mass: number; stiffness?: number }, d: number) =>
    spring({ frame: f - from, fps, config, durationInFrames: d });
  const settle = { damping: 200, mass: 0.5 };
  const popCfg = { damping: 14, mass: 0.6, stiffness: 170 };
  const dotCfg = { damping: 11, mass: 0.45, stiffness: 200 };

  // Camera: the board is already arriving on frame 0 (the film's camera has
  // just pulled out of the zoom), tilted and close, and settles flat as the
  // tiles land; after the sixth connection it eases in on the lit core.
  const intro = interpolate(f, [0, 20], [0, 1], { ...clamp, easing: out });
  const push = interpolate(f, [LAST, LAST + 18], [0, 1], { ...clamp, easing: io });
  const drift = interpolate(f, [0, Math.max(frames, 40)], [0, 1], clamp);
  const rx = 16 * (1 - intro) + 4 - 2.5 * push;
  const ry = -5 * (1 - intro) + interpolate(drift, [0, 1], [-1.2, 1.2]);
  const scale = 1.1 - 0.1 * intro + 0.06 * push + 0.015 * drift;

  // Core state: landings so far, its pulse, lit.
  const landed = SOURCES.reduce((n, _, i) => n + (f >= land(i) ? 1 : 0), 0);
  let fire = 0;
  SOURCES.forEach((_, i) => {
    if (f >= land(i)) fire = Math.max(fire, Math.exp(-(f - land(i)) / 4));
  });
  const packets: Array<{ i: number; t: number; key: string }> = [];
  SOURCES.forEach((_, i) => {
    const from = land(i) + 4;
    if (f < from) return;
    const n = Math.floor((f - from) / PACKET_EVERY);
    for (let k = Math.max(0, n - 1); k <= n; k++) {
      const start = from + k * PACKET_EVERY + ((i * 5) % PACKET_EVERY);
      const t = (f - start) / PACKET_TRAVEL;
      if (t > 0 && t < 1) packets.push({ i, t, key: `p${i}-${k}` });
      const arrival = start + PACKET_TRAVEL;
      if (f >= arrival) fire = Math.max(fire, 0.35 * Math.exp(-(f - arrival) / 3));
    }
  });
  const lit = sp(LAST, settle, 12);
  const coreIn = sp(-4, settle, 12);
  const charge = landed / SOURCES.length;

  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={0} volume={0.22} />
      {SOURCES.map((_, i) => <Sfx key={i} src={asmr.pop(i)} at={land(i)} volume={0.26} />)}
      <Sfx src={asmr.thump} at={LAST} volume={0.22} />
      <Sfx src={asmr.chimeLow} at={LAST + 1} volume={0.38} />
    </>
  );

  return (
    <Panel sfx={sfx} drift={false}>
      <div style={{ position: 'absolute', inset: 0, perspective: 1700, perspectiveOrigin: `${CX}px ${CY}px` }}>
        <div
          style={{
            position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: `${CX}px ${CY}px`,
            transform: `rotateX(${rx}deg) rotateY(${ry}deg) scale(${scale})`,
          }}
        >
          {/* The mark's light behind the core: grows with each landing, blooms when it lights */}
          <div
            style={{
              position: 'absolute', left: CX - 330, top: CY - 330, width: 660, height: 660, borderRadius: '50%',
              background: `radial-gradient(circle, rgba(86,204,242,${0.1 + 0.12 * charge + 0.2 * lit}) 0%, rgba(61,155,249,${0.05 + 0.1 * lit}) 36%, rgba(37,110,255,0) 68%)`,
              scale: String(0.7 + 0.3 * lit + 0.05 * fire),
            }}
          />

          {/* Rails: each drawn by its comet, then settled and carrying packets */}
          <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            <defs>
              {SOURCES.map((_, i) => {
                const c = railOf(i);
                return (
                  <linearGradient key={i} id={`zc-rail-${i}`} gradientUnits="userSpaceOnUse" x1={c[0][0]} y1={c[0][1]} x2={c[3][0]} y2={c[3][1]}>
                    <stop offset="0" stopColor={ms.logo.a} />
                    <stop offset="1" stopColor={ms.logo.c} />
                  </linearGradient>
                );
              })}
              <filter id="zc-glow" x="-20%" y="-50%" width="140%" height="200%">
                <feGaussianBlur stdDeviation="6" />
              </filter>
            </defs>
            {SOURCES.map((_, i) => {
              const u = interpolate(f, [land(i) - TRAVEL, land(i)], [0, 1], clamp);
              if (u <= 0) return null;
              const p = pull(u);
              const hot = f < land(i) ? 1 : Math.exp(-(f - land(i)) / 6);
              const d = curvePath(railOf(i));
              return (
                <g key={`r${i}`}>
                  <path d={d} fill="none" stroke={`url(#zc-rail-${i})`} strokeWidth={18} strokeOpacity={0.14 + 0.32 * hot + 0.14 * lit} filter="url(#zc-glow)" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />
                  <path d={d} fill="none" stroke={`url(#zc-rail-${i})`} strokeWidth={6} strokeLinecap="round" strokeOpacity={0.48 + 0.4 * hot} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />
                </g>
              );
            })}
            {packets.map((pk) => <Comet key={pk.key} id={pk.key} curve={railOf(pk.i)} t={pk.t} r={8} tail={6} />)}
            {SOURCES.map((_, i) => (
              <Comet key={`c${i}`} id={`c${i}`} curve={railOf(i)} t={(f - (land(i) - TRAVEL)) / TRAVEL} r={13} />
            ))}
          </svg>

          {/* The sources: fly in from depth, fire their comet, take a check when it lands */}
          {SOURCES.map((s, i) => {
            const { x, y } = tileAt(i);
            const left = i % 2 === 0;
            const p = sp(-3 + i * 1.2, settle, 10);
            const launch = land(i) - TRAVEL;
            const kick = f >= launch ? Math.exp(-(f - launch) / 4) : 0;
            const done = f >= land(i);
            const glow = done ? 0.35 + 0.65 * Math.exp(-(f - land(i)) / 8) : 0;
            return (
              <div
                key={s.name}
                style={{
                  position: 'absolute', left: x - TILE / 2, top: y - TILE / 2, width: TILE, height: TILE,
                  transform: `translateZ(${(1 - p) * -520 - 40 * push}px) rotateY(${(1 - p) * (left ? 28 : -28)}deg)`,
                }}
              >
                <div
                  style={{
                    position: 'absolute', inset: 0, borderRadius: 38, background: ms.white, boxSizing: 'border-box',
                    border: `1px solid ${done ? `rgba(61,155,249,${0.25 + 0.35 * glow})` : ms.line}`,
                    display: 'grid', placeItems: 'center', opacity: interpolate(p, [0, 0.35], [0, 1], clamp),
                    scale: String(1 + kick * 0.07),
                    // The shadow fades in as the tile lands: on a tile still turning in 3D, Chrome cuts it into a seam.
                    boxShadow: `0 18px 40px rgba(29,29,31,${0.09 * p * p}), 0 4px 12px rgba(29,29,31,${0.05 * p * p}), 0 0 0 ${glow * 6}px rgba(61,155,249,${glow * 0.16})`,
                    filter: push > 0 ? `blur(${(push * 0.8).toFixed(2)}px)` : undefined,
                  }}
                >
                  <BrandGlyph name={s.glyph} size={84} uid={`zc-connect-${i}`} />
                  <Check p={done ? sp(land(i), popCfg, 14) : 0} />
                </div>
              </div>
            );
          })}

          {/* Mysocial: the core card, the mark's dots charging, lit on the sixth */}
          <div
            style={{
              position: 'absolute', left: CX - CORE / 2, top: CY - CORE / 2, width: CORE, height: CORE,
              transform: `translateZ(${10 + 30 * push}px)`,
            }}
          >
            {/* Rings behind the card, so they leave from its edge rather than crossing the mark */}
            <Ring p={interpolate(f, [LAST, LAST + 16], [0, 1], clamp)} radius={CORE * 0.62} width={4} />
            <Ring p={interpolate(f, [LAST + 5, LAST + 24], [0, 1], clamp)} radius={CORE * 0.62} width={3} color={ms.logo.a} />
            <div
              style={{
                position: 'absolute', inset: 0, borderRadius: 64, background: ms.white, overflow: 'hidden', boxSizing: 'border-box',
                border: `3px solid rgba(37,110,255,${0.14 + 0.2 * charge + 0.3 * lit + 0.2 * fire})`,
                boxShadow: `0 34px 80px rgba(37,110,255,${0.1 + 0.16 * lit}), 0 10px 26px rgba(29,29,31,0.07), 0 0 0 ${fire * 9}px rgba(61,155,249,${fire * 0.16})`,
                opacity: interpolate(coreIn, [0, 0.4], [0, 1], clamp),
                scale: String(0.86 + 0.14 * coreIn + 0.035 * fire),
              }}
            >
              <LightSweep p={interpolate(f, [LAST - 1, LAST + 12], [0, 1], clamp)} opacity={0.5} width={0.5} />
              <div
                style={{
                  position: 'absolute', left: (CORE - MARK) / 2, top: (CORE - MARK) / 2 - 2, width: MARK, height: MARK,
                  filter: lit > 0.01 ? `drop-shadow(0 0 ${(16 * lit).toFixed(1)}px rgba(86,204,242,${(0.75 * lit).toFixed(2)}))` : undefined,
                }}
              >
                {LOGO_DOTS.map((d, k) => {
                  const size = MARK * LOGO_DOT_D;
                  const on = f >= land(DOT_ON[k]) ? sp(land(DOT_ON[k]), dotCfg, 16) : 0;
                  const base: React.CSSProperties = { position: 'absolute', left: d.u * MARK - size / 2, top: d.v * MARK - size / 2, width: size, height: size, borderRadius: '50%' };
                  return (
                    <React.Fragment key={k}>
                      <div style={{ ...base, background: GREY_DOT }} />
                      {on > 0 ? <div style={{ ...base, background: logoGradient, scale: String(0.4 + 0.6 * on), opacity: Math.min(1, on * 2) }} /> : null}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
};
