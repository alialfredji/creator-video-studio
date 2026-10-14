import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../../lib/Scene';
import { BrandGlyph } from '../../lib/BrandGlyph';
import { LogoMark } from '../../lib/Logo';
import { bez, curvePath, type Pt } from '../../lib/connect';
import { full } from '../../lib/format';
import { SAFE_CY } from '../../lib/canvas';
import { font, ms } from '../../theme';
import { AIS, COUNTS, SOURCES } from './data';
import { MOVE, size } from './Film';
import {
  AI_AT, beltAt, Card, chipLen, chipsOf, CORE_IN, flightAt, flightStart, N, ORDER, OUT_RAILS, RAILS,
  STORY_FRAMES, T, TILE_AT, tp, WORDS,
} from './Story';

/*
 * The connect story at 9:16 for Reels and TikTok: Story.tsx re-laid out, not
 * resized, on the same voiceover timing (imported). One tall board that flows
 * one way, top to bottom: the six channels as a 2×3 grid of cards (logo and
 * name), rails down the centre gutter into the top of Mysocial, a VERTICAL
 * belt inside it that carries each item down through the scanner, and out of
 * the bottom to Claude and ChatGPT side by side.
 *
 * Feeding the belt follows Story.tsx's physics: an item comes down its rail,
 * drops straight through the intake at the top of the card into the empty spot
 * above the scanner, and the belt carries it down at T[k]. The intake is
 * directly above the spot, so nothing swerves (Mustafa, 2026-10-11: items
 * going from the centre to the left was "very unphysics-like").
 *
 * The camera starts close and tilted on the grid as the cards land, pulls out
 * as the rails draw, pushes in on the scanner for "transcripts, images,
 * comments", and pans down to the AIs on "Claude and ChatGPT". Readable things
 * stay inside lib/canvas SAFE (check with ConnectVoicedTall-SafeCheck).
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const io = Easing.bezier(0.65, 0, 0.35, 1);
const out = Easing.bezier(0.2, 0.8, 0.2, 1);

// The board, in world pixels (1080 wide).
const CX = 540;
const CH = { w: 410, h: 150, gutter: 100, gap: 26 };
const chX = (i: number) => (i % 2 === 0 ? CX - CH.gutter / 2 - CH.w : CX + CH.gutter / 2);
const chY = (i: number) => Math.floor(i / 2) * (CH.h + CH.gap);
const rowMid = (r: number) => r * (CH.h + CH.gap) + CH.h / 2;
const CORE = { x: 60, y: 690, w: 960, h: 1060 };
/** The scanner sits at the card's centre. */
const SCAN = { x: CORE.w / 2, y: CORE.h / 2 };
const ENTRY: Pt = [CX, CORE.y];
const EXIT: Pt = [CX, CORE.y + CORE.h];
const AI = { s: 220, top: CORE.y + CORE.h + 230, cx: [300, 780] };

// The vertical belt: items a little smaller than the landscape belt's, so the
// counters fit either side of the scanner, spaced by their heights.
const ZOOM_T = 1.2;
const GAP_T = 40;
const SZT = ORDER.map((it) => {
  const b = size(it);
  return { w: b.w * ZOOM_T, h: b.h * ZOOM_T };
});
const BASE_T: number[] = [];
SZT.reduce((y, sz, t) => { BASE_T[t] = y + sz.h / 2; return y + sz.h + GAP_T; }, 0);
const ROUND_T = SZT.reduce((a, sz) => a + sz.h + GAP_T, 0);
const centreOfT = (k: number) => Math.floor(k / N) * ROUND_T + BASE_T[tp(k)];
const TREAD_T = ROUND_T / 40;
const belt = (t: number) => beltAt(t, centreOfT);
/** Item k's centre on the belt, in card coordinates (x is the belt's centre line). */
const onBeltY = (k: number, shift: number) => SCAN.y + shift - centreOfT(k);
const TRACK_W = Math.max(...SZT.map((s) => s.w)) + 40;

const inCurve = (i: number): [Pt, Pt, Pt, Pt] => {
  const left = i % 2 === 0;
  const x0 = left ? chX(i) + CH.w : chX(i);
  const y0 = chY(i) + CH.h / 2;
  return [[x0, y0], [x0 + (left ? 40 : -40), y0], [CX, CORE.y - 170], ENTRY];
};
const outCurve = (j: number): [Pt, Pt, Pt, Pt] => [EXIT, [CX, EXIT[1] + 90], [AI.cx[j], AI.top - 90], [AI.cx[j], AI.top]];

// Camera: focus (world), zoom, pitch. The focus sits at the centre of the safe area.
const VIEW_A = 760; // channels + the top of Mysocial
const VIEW_SCAN = CORE.y + SCAN.y; // the scanner
const VIEW_B = (VIEW_SCAN + AI.top + AI.s + 75) / 2; // the lower card + your AI
const CAM_T = [0, 66, 140, 176, 250, 296, 326, STORY_FRAMES];
const CAM = {
  z: [1.02, 1.0, 0.78, 1.0, 1.03, 0.82, 0.84, 1.25],
  rx: [24, 18, 4, 0, 0, 0, 0, -4],
};
const cam = (frame: number, key: keyof typeof CAM) => interpolate(frame, CAM_T, CAM[key], { ...clamp, easing: io });
/** Down the grid, a row at a time as its cards land; then the views. */
const camY = (frame: number) =>
  frame < 66
    ? interpolate(frame, [6, 66], [rowMid(0), rowMid(2)], clamp)
    : interpolate(frame, [66, 140, 176, 250, 296, 326, STORY_FRAMES], [rowMid(2), VIEW_A, VIEW_SCAN, VIEW_SCAN, VIEW_B, VIEW_B, AI.top + AI.s / 2], { ...clamp, easing: io });

export const ConnectStoryTall: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = (at: number, d = 10) => spring({ frame: frame - at, fps, config: { damping: 14, mass: 0.6, stiffness: 160 }, durationInFrames: d });
  const draw = (from: number, to: number) => interpolate(frame, [from, to], [0, 1], { ...clamp, easing: Easing.bezier(0.4, 0, 0.2, 1) });

  const B = belt(frame);
  const hit = B.hold ? Math.sin(B.hp * Math.PI) : 0;
  const scanning = B.j >= 0;
  const a = SZT[tp(B.j - 1)], b = SZT[tp(Math.max(B.j, 0))];
  const tr = B.j < 0 ? 0 : interpolate(frame - T[B.j], [0, MOVE], [0, 1], clamp);
  const win = B.j < 0 ? SZT[0] : { w: a.w + (b.w - a.w) * tr, h: a.h + (b.h - a.h) * tr };
  const counterP = interpolate(frame, [T[0], T[0] + 190], [0, 1], { ...clamp, easing: Easing.bezier(0.3, 0, 0.3, 1) });
  const coreIn = pop(CORE_IN, 14);
  const fy = camY(frame), z = cam(frame, 'z'), rx = cam(frame, 'rx');

  // On the belt: from T[k] (when the belt takes it) until it has left through the bottom.
  const firstK = Math.max(0, B.j - 2);
  const lastK = B.j + 1;
  const flights: number[] = [];
  for (let k = 0; k < 60; k++) {
    if (flightStart(k) > frame) break;
    if (frame < T[k]) flights.push(k);
  }
  const chips: Array<{ j: number; c: number; t: number }> = [];
  for (let j = Math.max(0, B.j - 4); j <= B.j; j++) {
    chipsOf(j).forEach((c) => {
      const t = (frame - (T[j] + MOVE) - c * 2) / chipLen(j);
      if (t >= 0 && t < 1) chips.push({ j, c, t });
    });
  }
  const packets: Array<{ j: number; c: number; t: number }> = [];
  for (let j = Math.max(0, B.j - 6); j <= B.j; j++) {
    chipsOf(j).forEach((c) => {
      const start = T[j] + MOVE + c * 2 + chipLen(j);
      const t = (frame - start) / 20;
      if (t >= 0 && t < 1 && start >= OUT_RAILS[1] - 6) packets.push({ j, c, t });
    });
  }

  return (
    <Scene blur={5}>
      <AbsoluteFill style={{ perspective: 1900, perspectiveOrigin: `${CX}px ${SAFE_CY}px`, overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: '0 0',
            transform: `translate(${CX}px, ${SAFE_CY}px) scale(${z}) rotateX(${rx}deg) translate(${-CX}px, ${-fy}px)`,
            fontFamily: font.sans, color: ms.ink,
          }}
        >
          {/* Rails: one per channel, down the gutter into the top of Mysocial; then out of the bottom to the AIs */}
          <svg width={1080} height={2400} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            <defs>
              <linearGradient id="stt-rail-out" gradientUnits="userSpaceOnUse" x1="0" y1={EXIT[1]} x2="0" y2={AI.top}>
                <stop offset="0" stopColor={ms.logo.a} />
                <stop offset="1" stopColor={ms.logo.c} />
              </linearGradient>
            </defs>
            {SOURCES.map((_, i) => {
              const p = draw(RAILS[0] + i * 4, RAILS[1] - 10 + i * 4);
              return <path key={`r${i}`} d={curvePath(inCurve(i))} fill="none" stroke="#b9c2d4" strokeWidth={4} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />;
            })}
            {(() => {
              const p = pop(RAILS[1] - 4, 8);
              return <path d={`M${CX - 14} ${CORE.y - 22} L${CX} ${CORE.y - 4} L${CX + 14} ${CORE.y - 22}`} fill="none" stroke="#b9c2d4" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={p} />;
            })()}
            {AIS.map((_, j) => {
              const p = draw(OUT_RAILS[0] + j * 4, OUT_RAILS[1] + j * 4);
              return <path key={`o${j}`} d={curvePath(outCurve(j))} fill="none" stroke="url(#stt-rail-out)" strokeOpacity={0.5} strokeWidth={4} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />;
            })}
            {packets.map(({ j, c, t }) => {
              const [x, y] = bez(...outCurve((j + c) % 2), Easing.bezier(0.45, 0, 0.55, 1)(t));
              return <circle key={`pk${j}-${c}`} cx={x} cy={y} r={11} fill={ms.logo.c} opacity={Math.sin(t * Math.PI) ** 0.5} />;
            })}
          </svg>

          {/* The channels: logo and name, written in as each card lands */}
          {SOURCES.map((s, i) => {
            const p = pop(TILE_AT(i), 12);
            const write = interpolate(frame, [TILE_AT(i) + 3, TILE_AT(i) + 3 + Math.max(5, s.name.length)], [0, 1], { ...clamp, easing: out });
            let fire = 0;
            for (let k = i; k < 60; k += N) {
              const d = frame - flightStart(k);
              if (d >= 0 && d < 14) fire = Math.max(fire, Math.exp(-d / 5));
            }
            return (
              <div
                key={s.name}
                style={{
                  position: 'absolute', left: chX(i), top: chY(i), width: CH.w, height: CH.h, boxSizing: 'border-box',
                  display: 'flex', alignItems: 'center', gap: 22, padding: '0 28px', borderRadius: 34, background: ms.white,
                  border: `1px solid ${ms.line}`, opacity: Math.min(1, p * 1.4), scale: String(0.7 + 0.3 * p + fire * 0.05),
                  boxShadow: `0 18px 40px rgba(29,29,31,0.08), 0 0 0 ${fire * 6}px rgba(61,155,249,${fire * 0.22})`,
                }}
              >
                <BrandGlyph name={s.glyph} size={80} uid={`stt-s${i}`} />
                <div style={{ fontSize: 46, fontWeight: 700, letterSpacing: '-0.035em', whiteSpace: 'nowrap', clipPath: `inset(-20px ${(1 - write) * 100}% -20px 0)` }}>{s.name}</div>
              </div>
            );
          })}

          {/* Mysocial: a vertical belt through the scanner, the counters either side */}
          <div
            style={{
              position: 'absolute', left: CORE.x, top: CORE.y, width: CORE.w, height: CORE.h, borderRadius: 44,
              background: ms.white, border: `3px solid rgba(37,110,255,${0.22 + hit * 0.25})`, boxSizing: 'border-box',
              boxShadow: `0 40px 90px rgba(37,110,255,${0.1 + hit * 0.06}), 0 12px 28px rgba(29,29,31,0.06)`, overflow: 'hidden',
              opacity: Math.min(1, coreIn * 1.3), scale: String(0.94 + 0.06 * coreIn),
            }}
          >
            {/* The track, its treads running down */}
            <div style={{ position: 'absolute', top: 0, bottom: 0, left: SCAN.x - TRACK_W / 2, width: TRACK_W, background: '#f2f3f7', overflow: 'hidden' }}>
              {Array.from({ length: Math.ceil(CORE.h / TREAD_T) + 2 }, (_, i) => (
                <React.Fragment key={i}>
                  <div style={{ position: 'absolute', left: 6, width: 10, height: 3, borderRadius: 2, background: '#d3d7e0', top: i * TREAD_T - TREAD_T + (((B.shift % TREAD_T) + TREAD_T) % TREAD_T) }} />
                  <div style={{ position: 'absolute', right: 6, width: 10, height: 3, borderRadius: 2, background: '#d3d7e0', top: i * TREAD_T - TREAD_T + (((B.shift % TREAD_T) + TREAD_T) % TREAD_T) }} />
                </React.Fragment>
              ))}
            </div>

            <div style={{ position: 'absolute', top: 32, left: 40, display: 'flex', alignItems: 'center', gap: 14 }}>
              <LogoMark size={52} />
              <div style={{ fontSize: 48, fontWeight: 600, letterSpacing: '-0.035em' }}>mysocial</div>
            </div>

            <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: 'linear-gradient(180deg, #000 0, #000 calc(100% - 130px), transparent 100%)', maskImage: 'linear-gradient(180deg, #000 0, #000 calc(100% - 130px), transparent 100%)' }}>
              {Array.from({ length: lastK - firstK + 1 }, (_, d) => {
                const k = firstK + d;
                if (frame < T[k]) return null;
                const sz = SZT[tp(k)];
                const cy = onBeltY(k, B.shift);
                const under = k === B.j && B.hold;
                const done = k < B.j || (under && B.hp > 0.5);
                return (
                  <div key={k} style={{ position: 'absolute', left: SCAN.x - sz.w / 2, top: cy - sz.h / 2, width: sz.w, height: sz.h }}>
                    <Card k={k} under={under} done={done} hit={under ? hit : 0} zoom={ZOOM_T} />
                    <div style={{ position: 'absolute', left: '50%', bottom: -22, translate: '-50% 0', padding: '4px 18px', borderRadius: 999, background: ms.white, border: `2px solid ${ms.line}`, fontSize: 32, fontWeight: 700, letterSpacing: '-0.02em', whiteSpace: 'nowrap', color: under ? ms.ink : ms.grey }}>
                      {ORDER[tp(k)].label}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Scanner: brackets around the item, the beam sweeping across it */}
            {(() => {
              const pad = 16;
              const W = win.w + 2 * pad, H = win.h + 2 * pad;
              const L = SCAN.x - W / 2, Tp = SCAN.y - H / 2;
              const c = `rgba(37,110,255,${0.55 + hit * 0.45})`;
              const corner = (st: React.CSSProperties) => <div style={{ position: 'absolute', width: 34, height: 34, borderColor: c, borderStyle: 'solid', borderWidth: 0, ...st }} />;
              const beamX = L + 8 + (W - 16) * (B.hold ? Easing.bezier(0.4, 0, 0.6, 1)(B.hp) : 0);
              const sp = pop(CORE_IN + 8, 10);
              return (
                <>
                  <div style={{ position: 'absolute', left: L, top: Tp, width: W, height: H, opacity: sp, scale: String(1.15 - 0.15 * sp) }}>
                    {corner({ left: 0, top: 0, borderLeftWidth: 5, borderTopWidth: 5, borderTopLeftRadius: 14 })}
                    {corner({ right: 0, top: 0, borderRightWidth: 5, borderTopWidth: 5, borderTopRightRadius: 14 })}
                    {corner({ left: 0, bottom: 0, borderLeftWidth: 5, borderBottomWidth: 5, borderBottomLeftRadius: 14 })}
                    {corner({ right: 0, bottom: 0, borderRightWidth: 5, borderBottomWidth: 5, borderBottomRightRadius: 14 })}
                  </div>
                  {B.hold && (
                    <div
                      style={{
                        position: 'absolute', top: Tp - 10, height: H + 20, left: beamX - 3, width: 6, borderRadius: 3,
                        background: 'linear-gradient(180deg, rgba(8,192,230,0), #08C0E6 15%, #2968FF 85%, rgba(41,104,255,0))',
                        boxShadow: '0 0 18px 4px rgba(41,104,255,0.45)',
                      }}
                    />
                  )}
                </>
              );
            })()}

            {/* Counters either side of the scanner, equidistant from it. The right one stays left of
                world x 960, clear of the platform's button rail. */}
            {COUNTS.map((c, n) => {
              const words = c.label.split(' ');
              return (
                <div
                  key={c.label}
                  style={{
                    position: 'absolute', left: (n === 0 ? SCAN.x - 310 : SCAN.x + 310) - 120, top: SCAN.y - 95, width: 240,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', whiteSpace: 'nowrap',
                    opacity: scanning ? 1 : interpolate(frame, [CORE_IN + 6, CORE_IN + 16], [0, 1], clamp),
                  }}
                >
                  <div style={{ fontSize: 60, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{full(Math.floor(c.value * counterP))}</div>
                  <div style={{ fontSize: 36, fontWeight: 500, color: ms.ink2, marginTop: 10, lineHeight: 1.12, textAlign: 'center' }}>
                    {words[0]}
                    <br />
                    {words.slice(1).join(' ')}
                  </div>
                </div>
              );
            })}
          </div>

          {/* The breakdown: word chips out of the first three scanned items, then dots; down and out the bottom */}
          {chips.map(({ j, c, t }) => {
            if (j < WORDS.length) {
              const top: Pt = [CORE.x + SCAN.x, CORE.y + SCAN.y];
              const fly = interpolate(t, [0.5, 1], [0, 1], { ...clamp, easing: Easing.bezier(0.5, 0, 0.3, 1) });
              const [x, y] = bez(top, [top[0] + 40, top[1] + 160], [EXIT[0], EXIT[1] - 200], EXIT, fly);
              const sc = interpolate(t, [0, 0.12, 0.5, 1], [0.5, 1, 1, 0.4], { ...clamp, easing: out });
              return (
                <div
                  key={`w${j}`}
                  style={{
                    position: 'absolute', left: x, top: y, translate: '-50% -50%', scale: String(sc),
                    padding: '16px 34px', borderRadius: 999, background: ms.white, border: '3px solid rgba(37,110,255,0.45)',
                    boxShadow: '0 14px 30px rgba(37,110,255,0.25)', fontSize: 50, fontWeight: 700, letterSpacing: '-0.03em',
                    whiteSpace: 'nowrap', color: ms.logo.c, opacity: interpolate(t, [0, 0.06, 0.9, 1], [0, 1, 1, 0], clamp),
                  }}
                >
                  {WORDS[j]}
                </div>
              );
            }
            const sz = SZT[tp(j)];
            const sx = CORE.x + SCAN.x + (c - 1) * 70;
            const sy = CORE.y + SCAN.y + sz.h / 2 + 20;
            const e = Easing.bezier(0.5, 0, 0.3, 1)(t);
            const [x, y] = bez([sx, sy], [sx, sy + 120], [EXIT[0], EXIT[1] - 120], EXIT, e);
            return <div key={`ch${j}-${c}`} style={{ position: 'absolute', left: x, top: y, translate: '-50% -50%', width: 18, height: 18, borderRadius: '50%', background: ms.logo.c, opacity: Math.sin(t * Math.PI) ** 0.5 }} />;
          })}

          {/* Content shot out of each channel, down its rail, dropping through the intake onto the belt */}
          {flights.map((k) => {
            const i = tp(k);
            const sz = SZT[i];
            const f = flightAt(k, frame);
            const spotY = CORE.y + onBeltY(k, centreOfT(k - 1));
            const [x, y] = f.phase === 'rail' ? bez(...inCurve(i), f.u) : [ENTRY[0], ENTRY[1] + (spotY - ENTRY[1]) * f.u];
            return (
              <div key={`f${k}`} style={{ position: 'absolute', left: x - sz.w / 2, top: y - sz.h / 2, width: sz.w, height: sz.h, scale: String(f.scale), filter: 'drop-shadow(0 18px 30px rgba(29,29,31,0.18))' }}>
                <Card k={k} zoom={ZOOM_T} />
              </div>
            );
          })}

          {/* Your AI */}
          {AIS.map((ai, j) => {
            const p = pop(AI_AT(j), 12);
            let fire = 0;
            packets.forEach((pk) => {
              if ((pk.j + pk.c) % 2 === j && pk.t > 0.85) fire = Math.max(fire, (pk.t - 0.85) / 0.15);
            });
            return (
              <div key={ai.name} style={{ position: 'absolute', left: AI.cx[j] - 180, top: AI.top, width: 360, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: Math.min(1, p * 1.4), scale: String(0.6 + 0.4 * p) }}>
                <BrandGlyph
                  name={ai.glyph}
                  size={AI.s}
                  uid={`stt-a${j}`}
                  style={{ scale: String(1 + fire * 0.05), filter: `drop-shadow(0 22px 40px rgba(29,29,31,0.16)) drop-shadow(0 0 ${fire * 20}px rgba(37,110,255,${fire * 0.5}))` }}
                />
                <div style={{ marginTop: 18, fontSize: 54, fontWeight: 700, letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>{ai.name}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </Scene>
  );
};
