import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../../lib/Scene';
import { BrandGlyph } from '../../lib/BrandGlyph';
import { LogoMark } from '../../lib/Logo';
import { bez, curvePath, type Pt } from '../../lib/connect';
import { full } from '../../lib/format';
import { font, ms } from '../../theme';
import { AIS, COUNTS, ITEMS, SOURCES } from './data';
import {
  AI, AI_CX, aiY, BELT_BASE, CORE, CORE_X, CORE_Y, GAP, inCurve, ItemFace, MOVE, outCurve,
  SCAN_X, size, SRC, SRC_X, srcY, ZOOM,
} from './Film';

/*
 * The connect story (Mustafa, 2026-10-11): one 3D camera move over the loop's
 * board. Close and tilted on the channels as they arrive one by one; pull back
 * as the rails draw in (one per channel, into the centre); each channel shoots out its content
 * (Instagram a Reel, TikTok a Short, YouTube a long-form video, LinkedIn a
 * Post, Threads a Thread, Substack an Article) along its rail onto the belt;
 * the camera follows them to the scanner, which breaks each one down; then the
 * full board, and the breakdown flows into Claude and ChatGPT.
 *
 * Same layout as Film.tsx (imported), so it ends on the loop's board at
 * zoom 1 and the loop can follow it.
 */

/** The board's part of the voiced film: it ends pushing in toward the AIs, on 'Then ask your chat'. */
export const STORY_FRAMES = 350;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const io = Easing.bezier(0.65, 0, 0.35, 1);
const out = Easing.bezier(0.2, 0.8, 0.2, 1);

// The belt in story order: each channel's own format, top to bottom.
export const ORDER = SOURCES.map((s) => ITEMS.find((it) => it.glyph === s.glyph)!);
export const N = ORDER.length;
export const tp = (k: number) => ((k % N) + N) % N;
export const SZ = ORDER.map((it) => {
  const b = size(it);
  return { w: b.w * ZOOM, h: b.h * ZOOM, bw: b.w, bh: b.h };
});
const BASE: number[] = [];
SZ.reduce((x, sz, t) => { BASE[t] = x + sz.w / 2; return x + sz.w + GAP; }, 0);
const ROUND = SZ.reduce((a, sz) => a + sz.w + GAP, 0);
export const centreOf = (k: number) => Math.floor(k / N) * ROUND + BASE[tp(k)];
export const TREAD = ROUND / 52;

/*
 * Schedule. Item k is scanned in step k (T[k]: rides in for MOVE frames, then
 * the beam). It lands in the waiting slot left of the scanner while item k-1
 * is under the beam. The first steps are slow enough to follow, then the line
 * speeds up to the loop's pace (10 frames an item).
 */
/*
 * Timed to the voiceover (vo.captions.json). The first three beams start on
 * "transcripts" (6.08 s), "images" (6.98 s) and "comments" (7.74 s), and each
 * of those scans gives off that word as its chip.
 */
export const A0 = 163; // the first Reel lands
const DURS = [27, 23, 18, 15, 12];
export const dur = (j: number) => DURS[j] ?? 10;
export const T: number[] = [A0 + 14];
for (let j = 0; j < 60; j++) T.push(T[j] + dur(j));
const BELT_EASE = Easing.bezier(0.5, 0, 0.2, 1);

/**
 * The belt at frame t, for a centre function C (item k's centre along the
 * belt: widths for a horizontal belt, heights for a vertical one).
 */
export const beltAt = (t: number, C: (k: number) => number) => {
  if (t < T[0]) return { shift: C(-1), j: -1, hold: false, hp: 0 };
  let j = 0;
  while (T[j + 1] <= t) j++;
  const p = t - T[j];
  const travel = interpolate(p, [0, MOVE], [0, 1], { ...clamp, easing: BELT_EASE });
  const shift = C(j - 1) + travel * (C(j) - C(j - 1));
  const hold = p >= MOVE;
  return { shift, j, hold, hp: hold ? (p - MOVE) / (dur(j) - MOVE) : 0 };
};

/*
 * How content reaches the belt, a feeder's physics (Mustafa, 2026-10-11:
 * entering from the middle and swerving onto the belt was "very
 * unphysics-like"). Item k flies along its rail to the belt's entry, already
 * moving the way the belt runs, then slides into the empty spot before the
 * scanner and the belt carries it on at T[k]. The spot is free by then: item
 * k-1 moved under the scanner at T[k-1]. So nothing turns and nothing passes
 * through anything.
 */
/** Frames on the rail, then frames sliding in from the entry to the spot. */
export const RAIL_T = 12;
export const SLIDE_T = 5;
export const flightStart = (k: number) => T[k] - SLIDE_T - RAIL_T;
/** Along the rail: shot out and speeding up, so it enters at speed. */
export const RAIL_EASE = Easing.bezier(0.45, 0, 0.85, 0.7);
/** From the entry into the spot: arrives at speed, settles. */
export const SLIDE_EASE = Easing.bezier(0.2, 0.6, 0.35, 1);
/** Where item k is in flight at frame t: on the rail (0..1) or sliding in (0..1), and its scale. */
export const flightAt = (k: number, t: number) => {
  const r = (t - flightStart(k)) / RAIL_T;
  if (r < 1) return { phase: 'rail' as const, u: RAIL_EASE(Math.max(0, r)), scale: interpolate(RAIL_EASE(Math.max(0, r)), [0, 1], [0.24, 0.9]) };
  const u = SLIDE_EASE(Math.min(1, (t - T[k] + SLIDE_T) / SLIDE_T));
  return { phase: 'slide' as const, u, scale: 0.9 + 0.1 * u };
};

/**
 * Sources pop in, one every 10 frames, each writing its name beside it, while
 * the camera tracks down the column. The names tuck away before the rails draw
 * (the board keeps logos only, like the loop).
 */
export const TILE_AT = (i: number) => 2 + i * 12; // during "If you create content across platforms"
const NAMES_OUT = [80, 90] as const;
export const RAILS = [90, 122] as const; // on "connect" (3.0 s)
export const CORE_IN = 127; // lands on "Mysocial" (4.49 s)
export const AI_AT = (j: number) => [294, 310][j]; // on "Claude" (10.0 s) and "ChatGPT" (10.53 s)
export const OUT_RAILS = [258, 282] as const; // on "bring that context"

// Camera keyframes: focus point (world px), zoom, yaw and pitch (deg).
const CAM_T = [0, 74, 140, 190, 240, 292, 326, STORY_FRAMES];
const CAM = {
  fx: [210, 210, 560, 760, 900, 960, 960, AI_CX - 40],
  z: [2.1, 2.0, 1.32, 1.18, 1.12, 1.0, 1.0, 1.7],
  ry: [30, 26, 15, 9, 5, 0, 0, -10],
  rx: [4, 2, 2, 1, 0, 0, 0, 0],
};
const cam = (frame: number, key: keyof typeof CAM) => interpolate(frame, CAM_T, CAM[key], { ...clamp, easing: io });
/** Down the column in step with the tiles (each one lands in the middle of frame), then back to centre. */
const camY = (frame: number) =>
  frame < TILE_AT(5) + 6
    ? interpolate(frame, [TILE_AT(0) + 4, TILE_AT(5) + 6], [srcY(0) + 56, srcY(5) + 56], clamp)
    : interpolate(frame, [TILE_AT(5) + 6, 140], [srcY(5) + 56, 540], { ...clamp, easing: io });

/** Where the belt is: shift, the current step, and the beam. */
export const belt = (t: number) => beltAt(t, centreOf);

/** World position of item k's centre on the belt, given a belt shift. */
const onBelt = (k: number, shift: number): Pt => [CORE_X + SCAN_X + shift - centreOf(k), CORE_Y + BELT_BASE - SZ[tp(k)].h / 2];

/** The first three scans give off the voiceover's words; after that, three dots a scan. */
export const WORDS = ['Transcripts', 'Images', 'Comments'];
export const chipsOf = (j: number) => (j < WORDS.length ? [0] : [0, 1, 2]);
export const chipLen = (j: number) => (j < WORDS.length ? 36 : 22);
const EXIT: Pt = [CORE_X + CORE.w, 540];
/**
 * Where content comes in: the belt's left end, at belt height. The rails end
 * there pointing right, so an item leaves its rail already moving the way the
 * belt runs and slides straight on (Mustafa, 2026-10-11: entering from the
 * middle and swerving onto the belt was "very unphysics-like").
 */
const INTAKE: Pt = [CORE_X, CORE_Y + BELT_BASE - SZ[0].h / 2];
const ENTRY_PAD = 480;
const railIn = (i: number): [Pt, Pt, Pt, Pt] => {
  const [p0, p1] = inCurve(i);
  return [p0, p1, [INTAKE[0] - 110, INTAKE[1]], INTAKE];
};

/** An item on the belt, drawn at base size and zoomed (the vertical belt uses a smaller zoom). */
export const Card: React.FC<{ k: number; under?: boolean; done?: boolean; hit?: number; zoom?: number }> = ({ k, under, done, hit = 0, zoom = ZOOM }) => {
  const it = ORDER[tp(k)];
  const b = size(it);
  return (
    <div style={{ width: b.w, height: b.h, transformOrigin: '0 0', transform: `scale(${zoom})` }}>
      <div
        style={{
          width: '100%', height: '100%', borderRadius: 18, overflow: 'hidden', position: 'relative',
          border: `1px solid ${ms.line}`, boxSizing: 'border-box', background: ms.white,
          boxShadow: under ? `0 0 0 ${3 + hit * 3}px rgba(37,110,255,${0.5 + hit * 0.4}), 0 16px 34px rgba(37,110,255,0.25)` : '0 10px 24px rgba(29,29,31,0.12)',
          scale: String(1 + (under ? hit * 0.05 : 0)),
        }}
      >
        <ItemFace item={it} />
        <div style={{ position: 'absolute', left: 10, top: 10, width: 40, height: 40, borderRadius: 12, background: 'rgba(255,255,255,0.94)', display: 'grid', placeItems: 'center' }}>
          <BrandGlyph name={it.glyph} size={28} uid={`st-i${k}`} />
        </div>
        {done && (
          <div style={{ position: 'absolute', right: 10, top: 10, width: 36, height: 36, borderRadius: '50%', background: ms.green, display: 'grid', placeItems: 'center', boxShadow: '0 4px 10px rgba(52,199,89,0.4)' }}>
            <svg width={20} height={20} viewBox="0 0 20 20"><path d="M4 10.5l4 4 8-9" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        )}
      </div>
    </div>
  );
};

export const ConnectStory: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = (at: number, d = 10) => spring({ frame: frame - at, fps, config: { damping: 14, mass: 0.6, stiffness: 160 }, durationInFrames: d });
  const draw = (from: number, to: number) => interpolate(frame, [from, to], [0, 1], { ...clamp, easing: Easing.bezier(0.4, 0, 0.2, 1) });

  const B = belt(frame);
  const hit = B.hold ? Math.sin(B.hp * Math.PI) : 0;
  const scanning = B.j >= 0;

  // Scanner window takes the shape of the item riding in.
  const a = SZ[tp(B.j - 1)], b = SZ[tp(Math.max(B.j, 0))];
  const tr = B.j < 0 ? 0 : interpolate(frame - T[B.j], [0, MOVE], [0, 1], clamp);
  const win = B.j < 0 ? { w: SZ[0].w, h: SZ[0].h } : { w: a.w + (b.w - a.w) * tr, h: a.h + (b.h - a.h) * tr };

  const counterP = interpolate(frame, [T[0], T[0] + 190], [0, 1], { ...clamp, easing: Easing.bezier(0.3, 0, 0.3, 1) });
  const coreIn = pop(CORE_IN, 14);
  const fx = cam(frame, 'fx'), fy = camY(frame), z = cam(frame, 'z'), ry = cam(frame, 'ry'), rx = cam(frame, 'rx');

  // Items that exist: landed, and not yet far off the right edge.
  const firstK = Math.max(0, B.j - 3);
  const lastK = B.j + 1;
  const flights: number[] = [];
  for (let k = 0; k < 60; k++) {
    const t0 = flightStart(k);
    if (frame >= t0 && frame < T[k]) flights.push(k);
    if (t0 > frame) break;
  }
  const chips: Array<{ j: number; c: number; t: number }> = [];
  for (let j = Math.max(0, B.j - 4); j <= B.j; j++) {
    chipsOf(j).forEach((c) => {
      const t = (frame - (T[j] + MOVE) - c * 2) / chipLen(j);
      if (t >= 0 && t < 1) chips.push({ j, c, t });
    });
  }
  // Breakdown packets: each chip continues along an out rail once the AIs are there.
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
      <AbsoluteFill style={{ perspective: 1900, perspectiveOrigin: '960px 540px', overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transformOrigin: '0 0',
            transform: `translate(960px, 540px) scale(${z}) rotateX(${rx}deg) rotateY(${ry}deg) translate(${-fx}px, ${-fy}px)`,
            fontFamily: font.sans, color: ms.ink,
          }}
        >
          {/* Rails: one per channel, into the centre of Mysocial */}
          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            <defs>
              <linearGradient id="st-rail-out" x1="0" x2="1">
                <stop offset="0" stopColor={ms.logo.a} />
                <stop offset="1" stopColor={ms.logo.c} />
              </linearGradient>
            </defs>
            {SOURCES.map((_, i) => {
              const p = draw(RAILS[0] + i * 4, RAILS[1] - 10 + i * 4);
              return <path key={`r${i}`} d={curvePath(railIn(i))} fill="none" stroke="#b9c2d4" strokeWidth={4} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />;
            })}
            {/* Arrowhead where the rails meet the belt */}
            {(() => {
              const p = pop(RAILS[1] - 4, 8);
              return <path d={`M${CORE_X - 22} ${INTAKE[1] - 14} L${CORE_X - 4} ${INTAKE[1]} L${CORE_X - 22} ${INTAKE[1] + 14}`} fill="none" stroke="#b9c2d4" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={p} />;
            })()}
            {AIS.map((_, j) => {
              const p = draw(OUT_RAILS[0] + j * 4, OUT_RAILS[1] + j * 4);
              return <path key={`o${j}`} d={curvePath(outCurve(j))} fill="none" stroke="url(#st-rail-out)" strokeOpacity={0.45} strokeWidth={4} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />;
            })}
            {packets.map(({ j, c, t }) => {
              const [x, y] = bez(...outCurve((j + c) % 2), Easing.bezier(0.45, 0, 0.55, 1)(t));
              return <circle key={`pk${j}-${c}`} cx={x} cy={y} r={10} fill={ms.logo.c} opacity={Math.sin(t * Math.PI) ** 0.5} />;
            })}
          </svg>

          {/* Sources */}
          {SOURCES.map((s, i) => {
            const p = pop(TILE_AT(i), 12);
            let fire = 0;
            for (let k = i; k < 60; k += N) {
              const d = frame - flightStart(k);
              if (d >= 0 && d < 14) fire = Math.max(fire, Math.exp(-d / 5));
            }
            return (
              <div
                key={s.name}
                style={{
                  position: 'absolute', left: SRC_X, top: srcY(i), width: SRC.s, height: SRC.s,
                  display: 'grid', placeItems: 'center', borderRadius: 30, background: ms.white,
                  border: `1px solid ${ms.line}`, boxSizing: 'border-box', opacity: Math.min(1, p * 1.4), scale: String(0.6 + 0.4 * p + fire * 0.08),
                  boxShadow: `0 16px 36px rgba(29,29,31,0.08), 0 0 0 ${fire * 6}px rgba(61,155,249,${fire * 0.22})`,
                }}
              >
                <BrandGlyph name={s.glyph} size={64} uid={`st-s${i}`} />
              </div>
            );
          })}
          {SOURCES.map((s, i) => {
            // Written in left to right as the tile lands; wiped out right to left before the rails draw.
            const write = interpolate(frame, [TILE_AT(i) + 3, TILE_AT(i) + 3 + Math.max(5, s.name.length)], [0, 1], { ...clamp, easing: out });
            const wipe = interpolate(frame, [NAMES_OUT[0] + i, NAMES_OUT[1] + i], [0, 1], { ...clamp, easing: io });
            const shown = write * (1 - wipe);
            if (shown <= 0) return null;
            return (
              <div
                key={`n${s.name}`}
                style={{
                  position: 'absolute', left: SRC_X + SRC.s + 26, top: srcY(i), height: SRC.s, display: 'flex', alignItems: 'center',
                  fontSize: 52, fontWeight: 700, letterSpacing: '-0.035em', whiteSpace: 'nowrap',
                  clipPath: `inset(-20px ${(1 - shown) * 100}% -20px 0)`, translate: `${(1 - write) * -16}px 0px`,
                }}
              >
                {s.name}
              </div>
            );
          })}

          {/* Mysocial */}
          <div
            style={{
              position: 'absolute', left: CORE_X, top: CORE_Y, width: CORE.w, height: CORE.h, borderRadius: 44,
              background: ms.white, border: `3px solid rgba(37,110,255,${0.22 + hit * 0.25})`, boxSizing: 'border-box',
              boxShadow: `0 40px 90px rgba(37,110,255,${0.1 + hit * 0.06}), 0 12px 28px rgba(29,29,31,0.06)`,
              opacity: Math.min(1, coreIn * 1.3), scale: String(0.94 + 0.06 * coreIn),
            }}
          >
            <div style={{ position: 'absolute', top: 38, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16 }}>
              <LogoMark size={58} />
              <div style={{ fontSize: 50, fontWeight: 600, letterSpacing: '-0.035em' }}>mysocial</div>
            </div>
            <div style={{ position: 'absolute', left: 0, right: 0, top: BELT_BASE + 2, height: 14, background: '#eceef3', overflow: 'hidden' }}>
              {Array.from({ length: Math.ceil(CORE.w / TREAD) + 2 }, (_, i) => (
                <div key={i} style={{ position: 'absolute', top: 3, width: 3, height: 8, borderRadius: 2, background: '#cfd3dc', left: i * TREAD - TREAD + (((B.shift % TREAD) + TREAD) % TREAD) }} />
              ))}
            </div>
            {/* Reaches past the card's left edge: an item rides in from its rail half outside the card */}
            <div style={{ position: 'absolute', top: 0, bottom: 0, left: -ENTRY_PAD, right: 0, WebkitMaskImage: 'linear-gradient(90deg, #000 0, #000 calc(100% - 110px), transparent 100%)', maskImage: 'linear-gradient(90deg, #000 0, #000 calc(100% - 110px), transparent 100%)' }}>
              {Array.from({ length: lastK - firstK + 1 }, (_, d) => {
                const k = firstK + d;
                if (frame < T[k]) return null;
                const sz = SZ[tp(k)];
                const [wx, wy] = onBelt(k, B.shift);
                const under = k === B.j && B.hold;
                const done = k < B.j || (under && B.hp > 0.5);
                return (
                  <div key={k} style={{ position: 'absolute', left: wx - CORE_X + ENTRY_PAD - sz.w / 2, top: wy - CORE_Y - sz.h / 2, width: sz.w, height: sz.h }}>
                    <Card k={k} under={under} done={done} hit={under ? hit : 0} />
                    <div style={{ position: 'absolute', top: sz.h + 26, left: -40, right: -40, textAlign: 'center', fontSize: 34, fontWeight: 700, letterSpacing: '-0.02em', color: under ? ms.ink : ms.grey }}>
                      {ORDER[tp(k)].label}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Scanner */}
            {(() => {
              const pad = 16;
              const W = win.w + 2 * pad, H = win.h + 2 * pad;
              const L = SCAN_X - W / 2, Tp = BELT_BASE + pad - H;
              const c = `rgba(37,110,255,${0.55 + hit * 0.45})`;
              const corner = (st: React.CSSProperties) => <div style={{ position: 'absolute', width: 34, height: 34, borderColor: c, borderStyle: 'solid', borderWidth: 0, ...st }} />;
              const beamY = Tp + 8 + (H - 16) * (B.hold ? Easing.bezier(0.4, 0, 0.6, 1)(B.hp) : 0);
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
                        position: 'absolute', left: L - 10, width: W + 20, top: beamY - 3, height: 6, borderRadius: 3,
                        background: 'linear-gradient(90deg, rgba(8,192,230,0), #08C0E6 15%, #2968FF 85%, rgba(41,104,255,0))',
                        boxShadow: '0 0 18px 4px rgba(41,104,255,0.45)',
                      }}
                    />
                  )}
                </>
              );
            })()}

            {/* Counter */}
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 38, display: 'flex', opacity: scanning ? 1 : interpolate(frame, [CORE_IN + 6, CORE_IN + 16], [0, 1], clamp) }}>
              {COUNTS.map((c) => (
                <div key={c.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', whiteSpace: 'nowrap' }}>
                  <div style={{ fontSize: 68, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{full(Math.floor(c.value * counterP))}</div>
                  <div style={{ fontSize: 30, fontWeight: 500, color: ms.ink2, marginTop: 8 }}>{c.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* The breakdown: a word chip for each of the first three scans, then dots, out through Mysocial's right side */}
          {chips.map(({ j, c, t }) => {
            const sz = SZ[tp(j)];
            if (j < WORDS.length) {
              // Pops out of the scanned item, holds while the word is spoken, then leaves through the exit.
              const top: Pt = [CORE_X + SCAN_X, CORE_Y + BELT_BASE - sz.h * 0.42];
              const fly = interpolate(t, [0.5, 1], [0, 1], { ...clamp, easing: Easing.bezier(0.5, 0, 0.3, 1) });
              const [x, y] = bez(top, [top[0] + 200, top[1] - 20], [EXIT[0] - 160, EXIT[1]], EXIT, fly);
              const sc = interpolate(t, [0, 0.12, 0.5, 1], [0.5, 1, 1, 0.4], { ...clamp, easing: out });
              return (
                <div
                  key={`w${j}`}
                  style={{
                    position: 'absolute', left: x, top: y, translate: '-50% -50%', scale: String(sc),
                    padding: '14px 30px', borderRadius: 999, background: ms.white, border: '3px solid rgba(37,110,255,0.45)',
                    boxShadow: '0 14px 30px rgba(37,110,255,0.25)', fontSize: 44, fontWeight: 700, letterSpacing: '-0.03em',
                    whiteSpace: 'nowrap', color: ms.logo.c, opacity: interpolate(t, [0, 0.06, 0.9, 1], [0, 1, 1, 0], clamp),
                  }}
                >
                  {WORDS[j]}
                </div>
              );
            }
            const sx = CORE_X + SCAN_X + sz.w / 2 + 10;
            const sy = CORE_Y + BELT_BASE - sz.h / 2 + (c - 1) * 70;
            const e = Easing.bezier(0.5, 0, 0.3, 1)(t);
            const [x, y] = bez([sx, sy], [sx + 120, sy - 30 + (c - 1) * 20], [EXIT[0] - 160, EXIT[1]], EXIT, e);
            return <div key={`ch${j}-${c}`} style={{ position: 'absolute', left: x, top: y, translate: '-50% -50%', width: 16, height: 16, borderRadius: '50%', background: ms.logo.c, opacity: Math.sin(t * Math.PI) ** 0.5 }} />;
          })}

          {/* Content shot out of each channel, along its rail, onto the belt */}
          {flights.map((k) => {
            const i = tp(k);
            const f = flightAt(k, frame);
            const sz = SZ[i];
            const yk = CORE_Y + BELT_BASE - sz.h / 2;
            const [p0, p1] = railIn(i);
            const spot = onBelt(k, centreOf(k - 1));
            const [x, y] = f.phase === 'rail' ? bez(p0, p1, [INTAKE[0] - 110, yk], [INTAKE[0], yk], f.u) : [INTAKE[0] + (spot[0] - INTAKE[0]) * f.u, yk];
            const s = f.scale;
            return (
              <div key={`f${k}`} style={{ position: 'absolute', left: x - sz.w / 2, top: y - sz.h / 2, width: sz.w, height: sz.h, scale: String(s), filter: 'drop-shadow(0 18px 30px rgba(29,29,31,0.18))' }}>
                <Card k={k} />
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
              <div key={ai.name} style={{ position: 'absolute', left: AI_CX - 150, top: aiY(j), width: 300, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: Math.min(1, p * 1.4), scale: String(0.6 + 0.4 * p) }}>
                <BrandGlyph
                  name={ai.glyph}
                  size={AI.s}
                  uid={`st-a${j}`}
                  style={{ scale: String(1 + fire * 0.05), filter: `drop-shadow(0 22px 40px rgba(29,29,31,0.16)) drop-shadow(0 0 ${fire * 20}px rgba(37,110,255,${fire * 0.5}))` }}
                />
                <div style={{ marginTop: 16, fontSize: 42, fontWeight: 700, letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>{ai.name}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </Scene>
  );
};
