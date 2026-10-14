import React, { useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, Easing, interpolate, useCurrentFrame } from 'remotion';
import { Scene } from '../../lib/Scene';
import { BrandGlyph } from '../../lib/BrandGlyph';
import { Dot, LogoMark } from '../../lib/Logo';
import { bez, curvePath, type Pt } from '../../lib/connect';
import { SAFE } from '../../lib/canvas';
import { loadMySocialFonts } from '../../fonts';
import { font, ms } from '../../theme';
import { AIS, ITEMS, SOURCES, STEP } from './data';
import { ItemFace, MOVE, size } from './Film';

/*
 * The connect loop as a 10 s looping Reel (1080×1920), with the hook fixed at
 * the top: "Your <platform> inside Claude & ChatGPT." The platform (its logo
 * and name) rolls through the six channels like a slot reel, "Your" slides to
 * keep the line centred, and the channel it names lights up in the row below.
 *
 * The board is the loop re-laid out top to bottom, not resized: the six
 * channels in a row, rails down into Mysocial's checkout line (the same belt
 * and scanner as Film.tsx, a little smaller), rails down to Claude and
 * ChatGPT side by side. No counters: the title is the frame's one line.
 *
 * Seamless in REEL_FRAMES (300): the belt repeats every 60 frames (an item
 * every 10, 6 types), packets every 30, and the title rolls 6 words × 50
 * frames. Each roll happens at the END of its word's slot, so frame 0 shows
 * "Instagram" settled.
 */

export const REEL_FRAMES = 300;

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const wrap = (x: number) => ((x % 1) + 1) % 1;
const CX = 540;
const PERIOD = 30;

// Title: "Your <logo> <platform>" (rolling) over "inside Claude & ChatGPT."
const T = { top: SAFE.top, word: 104, glyph: 92, inner: 20, after: 26, win: 140, line: 74, gap: 6 };
const WORD_FRAMES = REEL_FRAMES / SOURCES.length; // 50
const ROLL = 10;
const TITLE_BOTTOM = T.top + T.win + T.gap + T.line * 1.1;

// Channels: one row of logo tiles.
const CH = { s: 110, gap: 32, top: TITLE_BOTTOM + 52 };
const CH_W = SOURCES.length * CH.s + (SOURCES.length - 1) * CH.gap;
const chX = (i: number) => CX - CH_W / 2 + i * (CH.s + CH.gap);

// Mysocial: the checkout line. Tall enough that the scanner clears the
// wordmark and the labels clear the card's bottom edge (Mustafa, 2026-10-11:
// both were cut off at 420).
const CORE = { x: 60, y: CH.top + CH.s + 80, w: 960, h: 490 };
const ZOOM = 1.1;
const GAP = 56;
const BELT_BASE = 392; // card coordinates
const SCAN_X = CORE.w / 2;
const BASE_SIZES = ITEMS.map(size);
const SIZES = BASE_SIZES.map((sz) => ({ w: sz.w * ZOOM, h: sz.h * ZOOM }));
const BASE: number[] = [];
SIZES.reduce((x, sz, t) => { BASE[t] = x + sz.w / 2; return x + sz.w + GAP; }, 0);
const ROUND = SIZES.reduce((a, sz) => a + sz.w + GAP, 0);
const typeOf = (k: number) => ((k % ITEMS.length) + ITEMS.length) % ITEMS.length;
const centreOf = (k: number) => Math.floor(k / ITEMS.length) * ROUND + BASE[typeOf(k)];
const TREAD = ROUND / 48;

// Claude and ChatGPT, side by side under the card.
const AI = { s: 148, top: CORE.y + CORE.h + 64, cx: [CX - 200, CX + 200] };

const INTAKE: Pt = [CX, CORE.y];
const OUTLET: Pt = [CX, CORE.y + CORE.h];
const inCurve = (i: number): [Pt, Pt, Pt, Pt] => {
  const x = chX(i) + CH.s / 2;
  const y = CH.top + CH.s;
  return [[x, y], [x, y + 46], [CX, CORE.y - 46], INTAKE];
};
const outCurve = (j: number): [Pt, Pt, Pt, Pt] => [OUTLET, [CX, OUTLET[1] + 40], [AI.cx[j], AI.top - 40], [AI.cx[j], AI.top]];

const packetT = (frame: number, off: number) => wrap((frame - off) / PERIOD);
const landPulse = (frame: number, off: number) => Math.exp(-(wrap((frame - off) / PERIOD) * PERIOD) / 6);
const IN_OFF = (i: number) => i * 5;
const OUT_OFF = (j: number) => 12 + j * 8;

/** The word on the reel at `frame`, and how far the roll to the next one is (0 settled, 1 done). */
const rollAt = (frame: number) => {
  const f = ((frame % REEL_FRAMES) + REEL_FRAMES) % REEL_FRAMES; // the blur samples frame -0.5
  const w = Math.floor(f / WORD_FRAMES);
  const p = f % WORD_FRAMES;
  const r = interpolate(p, [WORD_FRAMES - ROLL, WORD_FRAMES], [0, 1], { ...clamp, easing: Easing.bezier(0.6, 0, 0.25, 1.25) });
  /** The same roll without the overshoot, for the line's width. */
  const rw = interpolate(p, [WORD_FRAMES - ROLL, WORD_FRAMES], [0, 1], { ...clamp, easing: Easing.bezier(0.6, 0, 0.25, 1) });
  return { w, r, rw };
};

const wordStyle: React.CSSProperties = { fontSize: T.word, fontWeight: 700, letterSpacing: '-0.05em', lineHeight: 1, whiteSpace: 'nowrap' };

/** The platform's logo and name, the part of the title that rolls. */
const Platform: React.FC<{ i: number; measure?: (el: HTMLDivElement | null) => void }> = ({ i, measure }) => (
  <div ref={measure} style={{ display: 'inline-flex', alignItems: 'center', gap: T.inner }}>
    <BrandGlyph name={SOURCES[i].glyph} size={T.glyph} uid={`rr-t${i}${measure ? 'm' : ''}`} style={{ boxShadow: '0 12px 26px rgba(29,29,31,0.12)' }} />
    <div style={wordStyle}>{SOURCES[i].name}</div>
  </div>
);

/**
 * Widths of "Your" and of each platform block, measured in BR Sonoma once it
 * has loaded, so the line can stay centred as the platform changes length.
 */
const useTitleWidths = () => {
  const els = useRef<Array<HTMLDivElement | null>>([]);
  const [widths, setWidths] = useState<number[] | null>(null);
  const [handle] = useState(() => delayRender('Measuring the title'));
  useLayoutEffect(() => {
    let live = true;
    loadMySocialFonts().then(() => {
      if (!live) return;
      setWidths(els.current.map((el) => el?.offsetWidth ?? 0));
      continueRender(handle);
    });
    return () => { live = false; };
  }, [handle]);
  return { els, widths };
};

const Title: React.FC<{ frame: number }> = ({ frame }) => {
  const { els, widths } = useTitleWidths();
  const { w, r, rw } = rollAt(frame);
  const next = (w + 1) % SOURCES.length;
  const fade = 'linear-gradient(180deg, transparent 0, #000 12%, #000 88%, transparent 100%)';
  // Vertical motion blur from the reel's speed (px per frame), like a slot reel spinning.
  const pos = (f: number) => Math.floor(f / WORD_FRAMES) + rollAt(f).r; // unwrapped, so a word change isn't a jump
  const speed = Math.abs(pos(frame + 0.5) - pos(frame - 0.5)) * T.win;
  const sd = Math.min(14, speed * 0.3);

  // widths[0] is "Your"; widths[1 + i] is platform i.
  const yourW = widths?.[0] ?? 230;
  const platW = (i: number) => widths?.[1 + i] ?? 560;
  const lineW = yourW + T.after + platW(w) + (platW(next) - platW(w)) * rw;
  const left = CX - lineW / 2;
  const slotX = left + yourW + T.after;

  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: T.top, color: ms.ink }}>
      {/* Hidden copies to measure */}
      <div style={{ position: 'absolute', visibility: 'hidden', top: 0, left: 0 }}>
        <div ref={(el) => { els.current[0] = el; }} style={{ ...wordStyle, display: 'inline-block' }}>Your</div>
        {SOURCES.map((_, i) => (
          <div key={i}><Platform i={i} measure={(el) => { els.current[1 + i] = el; }} /></div>
        ))}
      </div>

      <div style={{ position: 'absolute', left, top: 0, height: T.win, display: 'flex', alignItems: 'center' }}>
        <div style={wordStyle}>Your</div>
      </div>
      <svg width={0} height={0} style={{ position: 'absolute' }}>
        <filter id="rr-vblur" x="-5%" y="-30%" width="110%" height="160%">
          <feGaussianBlur stdDeviation={`0 ${sd}`} />
        </filter>
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: T.win, overflow: 'hidden', WebkitMaskImage: fade, maskImage: fade }}>
        <div style={{ position: 'absolute', inset: 0, filter: sd > 0.2 ? 'url(#rr-vblur)' : undefined }}>
          {[{ i: w, y: -r * T.win }, ...(r > 0 ? [{ i: next, y: (1 - r) * T.win }] : [])].map(({ i, y }) => (
            <div key={i} style={{ position: 'absolute', left: slotX, top: 0, height: T.win, display: 'flex', alignItems: 'center', transform: `translateY(${y}px)` }}>
              <Platform i={i} />
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          position: 'absolute', left: 0, right: 0, top: T.win + T.gap, display: 'flex', justifyContent: 'center', alignItems: 'baseline',
          fontSize: T.line, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1.1, whiteSpace: 'nowrap',
        }}
      >
        inside Claude &amp; ChatGPT
        <Dot size={T.line * 0.2} style={{ marginLeft: T.line * 0.04 }} />
      </div>
    </div>
  );
};

export const ConnectLoopReel: React.FC = () => {
  const frame = useCurrentFrame();

  // Which channel the title names: lit while its word is up, handing over during the roll.
  const { w, r } = rollAt(frame);
  const lit = (i: number) => (i === w ? 1 - r : i === (w + 1) % SOURCES.length ? r : 0);

  // Belt, as in Film.tsx: item m rides in during frames 0-4 of a step and sits under the beam for 5-9.
  const step = Math.floor(frame / STEP);
  const p = frame % STEP;
  const travel = interpolate(p, [0, MOVE], [0, 1], { ...clamp, easing: Easing.bezier(0.5, 0, 0.2, 1) });
  const m = step + 1;
  const shift = centreOf(m - 1) + travel * (centreOf(m) - centreOf(m - 1));
  const hold = p >= MOVE;
  const hp = hold ? (p - MOVE) / (STEP - MOVE) : 0;
  const hit = hold ? Math.sin(hp * Math.PI) : 0;
  const a = SIZES[typeOf(m - 1)], b = SIZES[typeOf(m)];
  const win = { w: a.w + (b.w - a.w) * travel, h: a.h + (b.h - a.h) * travel };

  return (
    <Scene blur={0}>
      <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink }}>
        <Title frame={frame} />

        <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <linearGradient id="rr-rail-out" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={ms.logo.a} />
              <stop offset="1" stopColor={ms.logo.c} />
            </linearGradient>
          </defs>
          {SOURCES.map((_, i) => (
            <path key={`r${i}`} d={curvePath(inCurve(i))} fill="none" stroke={lit(i) > 0.5 ? '#9cc3fb' : '#d3d6de'} strokeWidth={4} />
          ))}
          {AIS.map((_, j) => <path key={`o${j}`} d={curvePath(outCurve(j))} fill="none" stroke="url(#rr-rail-out)" strokeOpacity={0.45} strokeWidth={4} />)}
          {SOURCES.map((_, i) => {
            const t = packetT(frame, IN_OFF(i));
            const [x, y] = bez(...inCurve(i), Easing.bezier(0.45, 0, 0.55, 1)(t));
            return <circle key={`pi${i}`} cx={x} cy={y} r={7} fill={ms.logo.b} opacity={Math.sin(t * Math.PI) ** 0.6} />;
          })}
          {AIS.flatMap((_, j) =>
            [0, 0.5].map((half) => {
              const t = packetT(frame, OUT_OFF(j) + half * PERIOD);
              const [x, y] = bez(...outCurve(j), Easing.bezier(0.45, 0, 0.55, 1)(t));
              return <circle key={`po${j}-${half}`} cx={x} cy={y} r={8} fill={ms.logo.c} opacity={Math.sin(t * Math.PI) ** 0.6} />;
            }),
          )}
        </svg>

        {/* Channels */}
        {SOURCES.map((s, i) => {
          const fire = landPulse(frame, IN_OFF(i));
          const on = lit(i);
          return (
            <div
              key={s.name}
              style={{
                position: 'absolute', left: chX(i), top: CH.top, width: CH.s, height: CH.s,
                display: 'grid', placeItems: 'center', borderRadius: 28, background: ms.white,
                border: `1px solid ${ms.line}`, boxSizing: 'border-box',
                scale: String(1 + on * 0.1),
                boxShadow: `0 14px 30px rgba(29,29,31,0.07), 0 0 0 ${Math.max(fire * 4, on * 5)}px rgba(61,155,249,${Math.max(fire * 0.18, on * 0.55)})`,
              }}
            >
              <BrandGlyph name={s.glyph} size={64} uid={`rr-s${i}`} />
            </div>
          );
        })}

        {/* Mysocial: the checkout line */}
        <div
          style={{
            position: 'absolute', left: CORE.x, top: CORE.y, width: CORE.w, height: CORE.h, borderRadius: 40,
            background: ms.white, border: `3px solid rgba(37,110,255,${0.22 + hit * 0.25})`, boxSizing: 'border-box',
            boxShadow: `0 36px 80px rgba(37,110,255,${0.1 + hit * 0.06}), 0 12px 28px rgba(29,29,31,0.06)`, overflow: 'hidden',
          }}
        >
          <div style={{ position: 'absolute', top: 26, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 13 }}>
            <LogoMark size={46} />
            <div style={{ fontSize: 40, fontWeight: 600, letterSpacing: '-0.035em' }}>mysocial</div>
          </div>

          {/* Belt */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: BELT_BASE + 2, height: 12, background: '#eceef3', overflow: 'hidden' }}>
            {Array.from({ length: Math.ceil(CORE.w / TREAD) + 2 }, (_, i) => (
              <div key={i} style={{ position: 'absolute', top: 2, width: 3, height: 8, borderRadius: 2, background: '#cfd3dc', left: i * TREAD - TREAD + (((shift % TREAD) + TREAD) % TREAD) }} />
            ))}
          </div>
          <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: 'linear-gradient(90deg, transparent 0, #000 90px, #000 calc(100% - 90px), transparent 100%)', maskImage: 'linear-gradient(90deg, transparent 0, #000 90px, #000 calc(100% - 90px), transparent 100%)' }}>
            {Array.from({ length: 9 }, (_, d) => {
              const k = m + d - 4;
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
                        <BrandGlyph name={item.glyph} size={28} uid={`rr-i${k}`} />
                      </div>
                      {done && (
                        <div style={{ position: 'absolute', right: 10, top: 10, width: 36, height: 36, borderRadius: '50%', background: ms.green, display: 'grid', placeItems: 'center', boxShadow: '0 4px 10px rgba(52,199,89,0.4)' }}>
                          <svg width={20} height={20} viewBox="0 0 20 20"><path d="M4 10.5l4 4 8-9" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></svg>
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ position: 'absolute', top: sz.h + 22, left: -40, right: -40, textAlign: 'center', fontSize: 34, fontWeight: 700, letterSpacing: '-0.02em', color: under ? ms.ink : ms.grey }}>
                    {item.label}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Scanner window and beam, on the centre line */}
          {(() => {
            const pad = 14;
            const W = win.w + 2 * pad, H = win.h + 2 * pad;
            const L = SCAN_X - W / 2, Tp = BELT_BASE + pad - H;
            const c = `rgba(37,110,255,${0.55 + hit * 0.45})`;
            const corner = (st: React.CSSProperties) => <div style={{ position: 'absolute', width: 30, height: 30, borderColor: c, borderStyle: 'solid', borderWidth: 0, ...st }} />;
            const beamY = Tp + 8 + (H - 16) * (hold ? Easing.bezier(0.4, 0, 0.6, 1)(hp) : 0);
            return (
              <>
                <div style={{ position: 'absolute', left: L, top: Tp, width: W, height: H }}>
                  {corner({ left: 0, top: 0, borderLeftWidth: 5, borderTopWidth: 5, borderTopLeftRadius: 13 })}
                  {corner({ right: 0, top: 0, borderRightWidth: 5, borderTopWidth: 5, borderTopRightRadius: 13 })}
                  {corner({ left: 0, bottom: 0, borderLeftWidth: 5, borderBottomWidth: 5, borderBottomLeftRadius: 13 })}
                  {corner({ right: 0, bottom: 0, borderRightWidth: 5, borderBottomWidth: 5, borderBottomRightRadius: 13 })}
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
        </div>

        {/* Claude and ChatGPT: the marks alone (the title names them) */}
        {AIS.map((ai, j) => {
          const fire = Math.max(landPulse(frame, OUT_OFF(j)), landPulse(frame, OUT_OFF(j) + PERIOD / 2));
          return (
            <BrandGlyph
              key={ai.name}
              name={ai.glyph}
              size={AI.s}
              uid={`rr-a${j}`}
              style={{
                position: 'absolute', left: AI.cx[j] - AI.s / 2, top: AI.top,
                scale: String(1 + fire * 0.04),
                filter: `drop-shadow(0 20px 36px rgba(29,29,31,0.16)) drop-shadow(0 0 ${fire * 16}px rgba(37,110,255,${fire * 0.45}))`,
              }}
            />
          );
        })}
      </AbsoluteFill>
    </Scene>
  );
};
