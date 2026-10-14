import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Scene } from '../../lib/Scene';
import { BrandGlyph } from '../../lib/BrandGlyph';
import { LogoMark } from '../../lib/Logo';
import { bez, curvePath, type Pt } from '../../lib/connect';
import { full } from '../../lib/format';
import { font, ms } from '../../theme';
import { AIS, COUNTS, FRAMES, ITEMS, SOURCES, STEP, type Item } from './data';

/*
 * Sources (left) -> Mysocial's checkout line (centre) -> Claude and ChatGPT
 * (right). Content rides a belt and stops under a scanner beam one item at a
 * time, fast, like a cashier scanning products; a counter races to the posts
 * and comments analyzed.
 *
 * Built for a looping GIF: nothing fades. The belt, packets and pulses are
 * periodic in FRAMES (an item every 10 frames, 6 item types, packets every
 * 30), so they have no seam. The counter climbs, holds on the totals, and
 * restarts from 0 on frame 0 with a hard cut.
 *
 * The board is mirror-symmetric: source tiles and AI tiles sit at the same
 * margin, and the card, the scanner and the wordmark share the frame's
 * centre line (Mustafa, 2026-10-11: the scanner must be centred).
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const PERIOD = 30;
const wrap = (x: number) => ((x % 1) + 1) % 1;
const CX = 960;

// Left column: source tiles. Right column: AI tiles, mirrored about CX.
export const SRC = { s: 112, gap: 22 };
export const SRC_X = 104;
export const SRC_TOP = (1080 - (SOURCES.length * SRC.s + (SOURCES.length - 1) * SRC.gap)) / 2;
export const srcY = (i: number) => SRC_TOP + i * (SRC.s + SRC.gap);
export const AI = { s: 180, gap: 110, label: 62 };
export const AI_CX = 1920 - (SRC_X + SRC.s / 2);
export const AI_TOP = (1080 - (2 * (AI.s + AI.label) + AI.gap)) / 2;
export const aiY = (j: number) => AI_TOP + j * (AI.s + AI.label + AI.gap);
export const CORE = { w: 1120, h: 744 };
export const CORE_X = CX - CORE.w / 2;
export const CORE_Y = (1080 - CORE.h) / 2;

// The belt, in core coordinates. Items stand on the belt (bottom-aligned).
export const BELT_BASE = 470; // y of the belt surface
/** Items are drawn at base size and zoomed, so three fill the belt (Mustafa, 2026-10-11). */
export const ZOOM = 1.36;
export const GAP = 72;
export const SCAN_X = CORE.w / 2;
export const MOVE = 5;
export const size = (it: Item) => (it.draw === 'video' ? { w: 304, h: 171 } : { w: 176, h: 236 });
const BASE_SIZES = ITEMS.map(size);
const SIZES = BASE_SIZES.map((sz) => ({ w: sz.w * ZOOM, h: sz.h * ZOOM }));
/** Centre of type t within one round of the belt, and the round's length. */
const BASE: number[] = [];
SIZES.reduce((x, sz, t) => { BASE[t] = x + sz.w / 2; return x + sz.w + GAP; }, 0);
const ROUND = SIZES.reduce((a, sz) => a + sz.w + GAP, 0);
const typeOf = (k: number) => ((k % ITEMS.length) + ITEMS.length) % ITEMS.length;
const centreOf = (k: number) => Math.floor(k / ITEMS.length) * ROUND + BASE[typeOf(k)];
const TREAD = ROUND / 52; // divides the round, so the treads loop too

export const inCurve = (i: number): [Pt, Pt, Pt, Pt] => {
  const y = srcY(i) + SRC.s / 2;
  const x0 = SRC_X + SRC.s;
  return [[x0, y], [x0 + 80, y], [CORE_X - 80, 540], [CORE_X, 540]];
};
export const outCurve = (j: number): [Pt, Pt, Pt, Pt] => {
  const y = aiY(j) + AI.s / 2;
  const x0 = CORE_X + CORE.w;
  const x1 = AI_CX - AI.s / 2;
  return [[x0, 540], [x0 + 80, 540], [x1 - 80, y], [x1, y]];
};

const packetT = (frame: number, off: number) => wrap((frame - off) / PERIOD);
const landPulse = (frame: number, off: number) => Math.exp(-(wrap((frame - off) / PERIOD) * PERIOD) / 6);
const IN_OFF = (i: number) => i * 5;
const OUT_OFF = (j: number) => 12 + j * 8;

export const ItemFace: React.FC<{ item: Item }> = ({ item }) => {
  if (item.media) {
    return <Img src={staticFile(item.media)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />;
  }
  if (item.draw === 'video') {
    // A 16:9 video frame: no third party's thumbnail, just the player.
    return (
      <div style={{ width: '100%', height: '100%', position: 'relative', background: 'radial-gradient(120% 90% at 30% 20%, #3a3a3e 0%, #1d1d1f 70%)' }}>
        <div style={{ position: 'absolute', left: '50%', top: '50%', translate: '-50% -50%', width: 76, height: 54, borderRadius: 16, background: '#ff0033', display: 'grid', placeItems: 'center' }}>
          <div style={{ width: 0, height: 0, borderLeft: '22px solid white', borderTop: '13px solid transparent', borderBottom: '13px solid transparent', marginLeft: 5 }} />
        </div>
        <div style={{ position: 'absolute', left: 16, right: 16, bottom: 14, height: 5, borderRadius: 3, background: 'rgba(255,255,255,0.28)' }}>
          <div style={{ height: 5, width: '42%', borderRadius: 3, background: '#ff0033' }} />
        </div>
      </div>
    );
  }
  if (item.draw === 'thread') {
    return (
      <div style={{ width: '100%', height: '100%', background: '#fff', display: 'flex', flexDirection: 'column', gap: 10, padding: '60px 16px 16px', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <Img src={staticFile('posts/avatar.jpg')} style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }} />
          <div style={{ height: 10, borderRadius: 5, background: '#1d1d1f', width: 70 }} />
        </div>
        {[100, 94, 98, 70].map((w, i) => (
          <div key={i} style={{ height: 11, borderRadius: 5, background: '#3a3a3c', width: `${w}%` }} />
        ))}
        <div style={{ display: 'flex', gap: 14, marginTop: 'auto' }}>
          {[0, 1, 2].map((i) => <div key={i} style={{ width: 20, height: 20, borderRadius: 6, border: '2.5px solid #c7c7cc' }} />)}
        </div>
      </div>
    );
  }
  return (
    <div style={{ width: '100%', height: '100%', background: '#fff', display: 'flex', flexDirection: 'column', gap: 9, padding: '62px 16px 16px', boxSizing: 'border-box' }}>
      <div style={{ height: 16, borderRadius: 6, background: '#1d1d1f', width: '86%' }} />
      <div style={{ height: 16, borderRadius: 6, background: '#1d1d1f', width: '60%', marginBottom: 6 }} />
      {[96, 100, 88, 94, 72].map((w, i) => (
        <div key={i} style={{ height: 8, borderRadius: 4, background: '#d1d1d6', width: `${w}%` }} />
      ))}
    </div>
  );
};

export const ConnectLoop: React.FC = () => {
  const frame = useCurrentFrame();

  // Belt. Item `m` rides in during frames 0-4 of a step and sits under the beam for 5-9.
  const step = Math.floor(frame / STEP);
  const p = frame % STEP;
  const travel = interpolate(p, [0, MOVE], [0, 1], { ...clamp, easing: Easing.bezier(0.5, 0, 0.2, 1) });
  const m = step + 1;
  const shift = centreOf(m - 1) + travel * (centreOf(m) - centreOf(m - 1));
  const hold = p >= MOVE;
  const hp = hold ? (p - MOVE) / (STEP - MOVE) : 0;
  const hit = hold ? Math.sin(hp * Math.PI) : 0;

  // The scanner window takes the shape of the item riding in.
  const a = SIZES[typeOf(m - 1)], b = SIZES[typeOf(m)];
  const win = { w: a.w + (b.w - a.w) * travel, h: a.h + (b.h - a.h) * travel };

  // Counter: races up over 3.5 s, holds the totals, restarts on frame 0 (no fade).
  const counterP = interpolate(frame, [0, 105], [0, 1], { ...clamp, easing: Easing.bezier(0.25, 0.1, 0.25, 1) });

  return (
    <Scene blur={0}>
      <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink }}>
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <linearGradient id="cl-rail-out" x1="0" x2="1">
              <stop offset="0" stopColor={ms.logo.a} />
              <stop offset="1" stopColor={ms.logo.c} />
            </linearGradient>
          </defs>
          {SOURCES.map((_, i) => <path key={`r${i}`} d={curvePath(inCurve(i))} fill="none" stroke="#d3d6de" strokeWidth={4} />)}
          {AIS.map((_, j) => <path key={`o${j}`} d={curvePath(outCurve(j))} fill="none" stroke="url(#cl-rail-out)" strokeOpacity={0.4} strokeWidth={4} />)}
          {SOURCES.map((_, i) => {
            const t = packetT(frame, IN_OFF(i));
            const [x, y] = bez(...inCurve(i), Easing.bezier(0.45, 0, 0.55, 1)(t));
            return <circle key={`pi${i}`} cx={x} cy={y} r={8} fill={ms.logo.b} opacity={Math.sin(t * Math.PI) ** 0.6} />;
          })}
          {AIS.flatMap((_, j) =>
            [0, 0.5].map((half) => {
              const t = packetT(frame, OUT_OFF(j) + half * PERIOD);
              const [x, y] = bez(...outCurve(j), Easing.bezier(0.45, 0, 0.55, 1)(t));
              return <circle key={`po${j}-${half}`} cx={x} cy={y} r={10} fill={ms.logo.c} opacity={Math.sin(t * Math.PI) ** 0.6} />;
            }),
          )}
        </svg>

        {/* Sources */}
        {SOURCES.map((s, i) => {
          const fire = landPulse(frame, IN_OFF(i));
          return (
            <div
              key={s.name}
              style={{
                position: 'absolute', left: SRC_X, top: srcY(i), width: SRC.s, height: SRC.s,
                display: 'grid', placeItems: 'center', borderRadius: 30, background: ms.white,
                border: `1px solid ${ms.line}`, boxSizing: 'border-box',
                boxShadow: `0 16px 36px rgba(29,29,31,0.07), 0 0 0 ${fire * 4}px rgba(61,155,249,${fire * 0.18})`,
              }}
            >
              <BrandGlyph name={s.glyph} size={64} uid={`cl-s${i}`} />
            </div>
          );
        })}

        {/* Mysocial: the checkout line */}
        <div
          style={{
            position: 'absolute', left: CORE_X, top: CORE_Y, width: CORE.w, height: CORE.h, borderRadius: 44,
            background: ms.white, border: `3px solid rgba(37,110,255,${0.22 + hit * 0.25})`, boxSizing: 'border-box',
            boxShadow: `0 40px 90px rgba(37,110,255,${0.1 + hit * 0.06}), 0 12px 28px rgba(29,29,31,0.06)`, overflow: 'hidden',
          }}
        >
          {/* Wordmark: the mark + word block is centred, so the optical centre sits on CX */}
          <div style={{ position: 'absolute', top: 38, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16 }}>
            <LogoMark size={58} />
            <div style={{ fontSize: 50, fontWeight: 600, letterSpacing: '-0.035em' }}>mysocial</div>
          </div>

          {/* Belt */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: BELT_BASE + 2, height: 14, background: '#eceef3', overflow: 'hidden' }}>
            {Array.from({ length: Math.ceil(CORE.w / TREAD) + 2 }, (_, i) => (
              <div key={i} style={{ position: 'absolute', top: 3, width: 3, height: 8, borderRadius: 2, background: '#cfd3dc', left: i * TREAD - TREAD + (((shift % TREAD) + TREAD) % TREAD) }} />
            ))}
          </div>
          <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: 'linear-gradient(90deg, transparent 0, #000 110px, #000 calc(100% - 110px), transparent 100%)', maskImage: 'linear-gradient(90deg, transparent 0, #000 110px, #000 calc(100% - 110px), transparent 100%)' }}>
            {Array.from({ length: 11 }, (_, d) => {
              const k = m + d - 5;
              const item = ITEMS[typeOf(k)];
              const sz = SIZES[typeOf(k)];
              const bz = BASE_SIZES[typeOf(k)];
              const cx = SCAN_X + shift - centreOf(k);
              const under = k === m && hold;
              const done = k < m || (under && hp > 0.5);
              return (
                <div key={k} style={{ position: 'absolute', left: cx - sz.w / 2, top: BELT_BASE - sz.h, width: sz.w, height: sz.h }}>
                  <div style={{ width: bz.w, height: bz.h, transformOrigin: '0 0', transform: `scale(${ZOOM})` }}>
                  <div
                    style={{
                      width: '100%', height: '100%', borderRadius: 18, overflow: 'hidden', position: 'relative',
                      border: `1px solid ${ms.line}`, boxSizing: 'border-box', background: ms.white,
                      boxShadow: under ? `0 0 0 ${3 + hit * 3}px rgba(37,110,255,${0.5 + hit * 0.4}), 0 16px 34px rgba(37,110,255,0.25)` : '0 10px 24px rgba(29,29,31,0.10)',
                      scale: String(1 + (under ? hit * 0.05 : 0)),
                    }}
                  >
                    <ItemFace item={item} />
                    <div style={{ position: 'absolute', left: 10, top: 10, width: 40, height: 40, borderRadius: 12, background: 'rgba(255,255,255,0.94)', display: 'grid', placeItems: 'center' }}>
                      <BrandGlyph name={item.glyph} size={28} uid={`cl-i${k}`} />
                    </div>
                    {done && (
                      <div style={{ position: 'absolute', right: 10, top: 10, width: 36, height: 36, borderRadius: '50%', background: ms.green, display: 'grid', placeItems: 'center', boxShadow: '0 4px 10px rgba(52,199,89,0.4)' }}>
                        <svg width={20} height={20} viewBox="0 0 20 20"><path d="M4 10.5l4 4 8-9" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></svg>
                      </div>
                    )}
                  </div>
                  </div>
                  <div style={{ position: 'absolute', top: sz.h + 26, left: -40, right: -40, textAlign: 'center', fontSize: 34, fontWeight: 700, letterSpacing: '-0.02em', color: under ? ms.ink : ms.grey }}>
                    {item.label}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Scanner window and beam, on the centre line */}
          {(() => {
            const pad = 16;
            const W = win.w + 2 * pad, H = win.h + 2 * pad;
            const L = SCAN_X - W / 2, T = BELT_BASE + pad - H;
            const c = `rgba(37,110,255,${0.55 + hit * 0.45})`;
            const corner = (st: React.CSSProperties) => <div style={{ position: 'absolute', width: 34, height: 34, borderColor: c, borderStyle: 'solid', borderWidth: 0, ...st }} />;
            const beamY = T + 8 + (H - 16) * (hold ? Easing.bezier(0.4, 0, 0.6, 1)(hp) : 0);
            return (
              <>
                <div style={{ position: 'absolute', left: L, top: T, width: W, height: H }}>
                  {corner({ left: 0, top: 0, borderLeftWidth: 5, borderTopWidth: 5, borderTopLeftRadius: 14 })}
                  {corner({ right: 0, top: 0, borderRightWidth: 5, borderTopWidth: 5, borderTopRightRadius: 14 })}
                  {corner({ left: 0, bottom: 0, borderLeftWidth: 5, borderBottomWidth: 5, borderBottomLeftRadius: 14 })}
                  {corner({ right: 0, bottom: 0, borderRightWidth: 5, borderBottomWidth: 5, borderBottomRightRadius: 14 })}
                </div>
                {hold && (
                  <div
                    style={{
                      position: 'absolute', left: L - 10, width: W + 20, top: beamY - 3, height: 6, borderRadius: 3,
                      background: 'linear-gradient(90deg, rgba(8,192,230,0), #08C0E6 15%, #2968FF 85%, rgba(41,104,255,0))',
                      boxShadow: '0 0 18px 4px rgba(41,104,255,0.45)',
                    }}
                  />
                )}
              </>
            );
          })()}

          {/* Counter: two equal columns either side of the centre line */}
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 38, display: 'flex' }}>
            {COUNTS.map((c) => (
              <div key={c.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', whiteSpace: 'nowrap' }}>
                <div style={{ fontSize: 68, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                  {full(Math.floor(c.value * counterP))}
                </div>
                <div style={{ fontSize: 30, fontWeight: 500, color: ms.ink2, marginTop: 8 }}>{c.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Your AI: the marks themselves, big, no tile; the column mirrors the sources */}
        {AIS.map((ai, j) => {
          const fire = Math.max(landPulse(frame, OUT_OFF(j)), landPulse(frame, OUT_OFF(j) + PERIOD / 2));
          return (
            <div key={ai.name} style={{ position: 'absolute', left: AI_CX - 150, top: aiY(j), width: 300, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <BrandGlyph
                name={ai.glyph}
                size={AI.s}
                uid={`cl-a${j}`}
                style={{ scale: String(1 + fire * 0.04), filter: `drop-shadow(0 22px 40px rgba(29,29,31,0.16)) drop-shadow(0 0 ${fire * 18}px rgba(37,110,255,${fire * 0.45}))` }}
              />
              <div style={{ marginTop: 16, fontSize: 42, fontWeight: 700, letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>{ai.name}</div>
            </div>
          );
        })}
      </AbsoluteFill>
    </Scene>
  );
};
