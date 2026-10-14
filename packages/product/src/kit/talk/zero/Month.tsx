import React from 'react';
import { Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { logoGradient, ms } from '../../../theme';
import { PANEL, Panel, card, clamp } from '../Panel';
import { shake } from '../mk/common';

/**
 * "Stay consistent", beat 2 (month, split): "hate what it takes to stay consistent."
 *
 * Mustafa on cut 5 (when the week strip had been cut to keep his face clear): "why did you
 * remove the days? … it's really important that we have this animation of days, maybe we can
 * make it even into a month, show a calendar". So the camera pulls back into the split on
 * "hate" and the calendar gets the whole panel:
 *
 *   in          "stay consistent" (ink, the yellow on a highlighter behind "consistent") and this
 *               month's calendar fly in as the window settles.
 *   …"stay"     day after day fills with one of his posts, faster and faster, a cursor running
 *               ahead and a gradient ring on every day kept: the treadmill of "what it takes".
 *   "consistent." the next day stays empty. The camera knocks in on it, a crack runs through the
 *               month, the kept days flicker out to grey and drop, and the letters of
 *               "consistent" in the heading go out one by one.
 *
 * ILLUSTRATIVE (Truth): October 2026 is this month (1 October is a Thursday); which day each
 * post landed on, the streak and the missed day are staged. The posts are his real Instagram
 * posts (public/posts). No count is shown.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670
const YELLOW = '#FFE800';

/* ------------------------------------------------------------------ layout (panel px) */

const HEAD_H = 78;
const HEAD_SIZE = 64;
const CARD_TOP = 96;
const CARD_H = H - CARD_TOP;
const PAD = 24;
const MONTH_Y = 20;
const DOW_Y = 74;
const GRID_TOP = 108;
const GAP = 8;
const COLS = 7;
const ROWS = 5;
const CELL_W = (W - PAD * 2 - GAP * (COLS - 1)) / COLS; // ≈ 120.6
const CELL_H = (CARD_H - GRID_TOP - PAD - GAP * (ROWS - 1)) / ROWS; // ≈ 81
const OFFSET = 3; // 1 October 2026 is a Thursday; the week starts on Monday
const DAYS = 31;
const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
/** Days kept before the miss; the 21st is the day that stays empty. */
const KEPT = 20;

const cellXY = (day: number) => {
  const k = day - 1 + OFFSET;
  const col = k % COLS;
  const row = Math.floor(k / COLS);
  return { x: PAD + col * (CELL_W + GAP), y: GRID_TOP + row * (CELL_H + GAP) };
};

/** His Instagram posts (public/posts), cycled through the kept days. */
const POSTS = ['ig-butterflies', 'ig-grocery', 'ig-pattern', 'ig-pray', 'ig-cold', 'ig-deepsleep', 'ig-save', 'ig-facecard', 'ig-jealous', 'ig-fightback', 'ig-secure', 'ig-divinely', 'ig-effort', 'ig-rude', 'ig-empathy', 'ig-nervous', 'ig-privacy', 'ig-attachment', 'ig-hardtofool'];

/** Gaps between fills at a 40-frame stretch, shrinking: the treadmill speeds up. Scaled to the real time between the scene's start and "consistent". */
const BASE_GAPS = [6, 5.2, 4.5, 3.9, 3.4, 3, 2.7, 2.4, 2.2, 2, 1.8, 1.7, 1.6, 1.5, 1.4, 1.3, 1.25, 1.2, 1.15, 1.1];
const fillTimes = (from: number, to: number) => {
  const total = BASE_GAPS.reduce((a, b) => a + b, 0);
  const s = Math.max(0.25, (to - from) / total);
  let t = from;
  return BASE_GAPS.map((g) => (t += Math.max(0.5, g * s)));
};

/** How a kept day dies on the break: a failing bulb, one value per frame, then out. */
const DIE = [1, 0.15, 0.9, 0.05, 0.7, 0, 0.35, 0];
const litAt = (local: number) => (local < 0 ? 1 : DIE[Math.floor(local)] ?? 0);

/* ------------------------------------------------------------------ pieces */

const Day: React.FC<{ day: number; fill: number; burn: number; fall: number; cursor: number; missed: number }> = ({ day, fill, burn, fall, cursor, missed }) => {
  const { x, y } = cellXY(day);
  const post = POSTS[(day - 1) % POSTS.length];
  const lit = 1 - burn;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: CELL_W,
        height: CELL_H,
        borderRadius: 18,
        background: '#f2f2f5',
        translate: `0 ${fall * (8 + 10 * random(`fall-${day}`))}px`,
        rotate: `${fall * (random(`rot-${day}`) - 0.5) * 10}deg`,
        opacity: 1 - 0.35 * fall,
        boxShadow: missed > 0 ? `0 0 0 ${3 + 2 * missed}px ${ms.ink}` : cursor > 0 ? `0 0 0 3px rgba(37,110,255,${cursor})` : 'none',
        scale: String(1 + 0.08 * missed),
      }}
    >
      {fill > 0 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 18,
            overflow: 'hidden',
            opacity: Math.min(1, fill * 1.4),
            scale: String(0.7 + 0.3 * fill),
            translate: `0 ${(1 - fill) * -16}px`,
          }}
        >
          <Img
            src={staticFile(`posts/${post}.jpg`)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', filter: burn > 0 ? `grayscale(${burn}) brightness(${1 - 0.25 * burn})` : undefined }}
          />
          {/* the streak: a gradient ring on every day kept, gone when it burns */}
          <div style={{ position: 'absolute', inset: 0, borderRadius: 18, padding: 3, background: logoGradient, opacity: lit, WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude' }} />
        </div>
      ) : null}
      <div
        style={{
          position: 'absolute',
          left: 10,
          top: 6,
          fontSize: 24,
          fontWeight: 700,
          letterSpacing: '-0.02em',
          color: fill > 0.5 ? ms.white : missed > 0 ? ms.ink : ms.grey,
          textShadow: fill > 0.5 ? '0 1px 6px rgba(0,0,0,0.6)' : 'none',
        }}
      >
        {day}
      </div>
    </div>
  );
};

/** A jagged crack across the month from the missed day, drawn as p goes 0 → 1. */
const Crack: React.FC<{ from: { x: number; y: number }; p: number; o: number }> = ({ from, p, o }) => {
  if (p <= 0 || o <= 0) return null;
  const left: Array<[number, number]> = [];
  const right: Array<[number, number]> = [];
  for (let i = 0, x = from.x; x > -20; i++, x -= 46) left.push([x, from.y + (random(`cl-${i}`) - 0.5) * 40 + (from.x - x) * 0.18]);
  for (let i = 0, x = from.x; x < W + 20; i++, x += 46) right.push([x, from.y + (random(`cr-${i}`) - 0.5) * 40 - (x - from.x) * 0.22]);
  const path = (pts: Array<[number, number]>) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const len = W * 1.4;
  return (
    <svg style={{ position: 'absolute', left: 0, top: 0, width: W, height: CARD_H, overflow: 'visible', opacity: o }} viewBox={`0 0 ${W} ${CARD_H}`}>
      {[path(left), path(right)].map((d, i) => (
        <path key={i} d={d} fill="none" stroke={ms.ink} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} style={{ filter: 'drop-shadow(0 1px 0 rgba(255,255,255,0.9))' }} />
      ))}
    </svg>
  );
};

/* ------------------------------------------------------------------ the scene */

export const Month: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const F = frames;
  const on = (phrase: string, frac: number) => {
    try {
      const v = at(phrase);
      return v >= 0 && v <= F ? v : Math.round(F * frac);
    } catch {
      return Math.round(F * frac);
    }
  };
  // The scene starts after the camera's pull-back (the film holds it 16 frames), so "hate" is behind it.
  const C = Math.min(Math.max(on('consistent', 0.6), 22), F - 10);

  const enter = spring({ frame, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 14 });
  const fills = fillTimes(4, C - 2);
  const fillP = fills.map((t) => spring({ frame: frame - t, fps, config: { damping: 200, mass: 0.35 }, durationInFrames: 6 }));
  const head = fills.findIndex((t) => frame < t);
  const cursorDay = head < 0 ? KEPT + 1 : head + 1;

  // the break
  const missed = interpolate(frame, [C, C + 2, C + 14], [0, 1, 0.6], clamp);
  const crackP = interpolate(frame, [C + 1, C + 6], [0, 1], clamp);
  const knock = interpolate(frame, [C, C + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const jolt = shake(frame, C, 10, 12, 'month-break');
  const miss = cellXY(KEPT + 1);
  const missC = { x: miss.x + CELL_W / 2, y: miss.y + CELL_H / 2 };
  const word = 'consistent';
  const rank = word.split('').map((_, i) => i).sort((a, b) => random(`h-${a}`) - random(`h-${b}`));

  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={1} volume={0.22} />
      {fills.map((t, k) => <Sfx key={k} src={asmr.tick(k)} at={Math.round(t) + 1} volume={0.12 + 0.006 * k} />)}
      {/* the miss */}
      <Sfx src={asmr.thump} at={C} volume={0.42} />
      <Sfx src={asmr.tap(1)} at={C + 1} volume={0.32} />
      <Sfx src={asmr.swish} at={C + 2} volume={0.18} />
      {[0, 1, 2, 3, 4].map((k) => <Sfx key={`b${k}`} src={asmr.tick(k)} at={C + 4 + k * 2} volume={0.1} />)}
    </>
  );

  return (
    <Panel sfx={sfx}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          translate: `${jolt.x}px ${jolt.y}px`,
          scale: String(1 + 0.05 * knock),
          transformOrigin: `${missC.x}px ${CARD_TOP + missC.y}px`,
        }}
      >
        {/* the heading: the hook's title, now in ink on the light ground, the yellow a highlighter */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            width: W,
            top: 0,
            height: HEAD_H,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            whiteSpace: 'pre',
            fontSize: HEAD_SIZE,
            fontWeight: 900,
            letterSpacing: '-0.055em',
            color: ms.ink,
            opacity: interpolate(enter, [0, 0.5], [0, 1], clamp),
            translate: `0 ${(1 - enter) * -24}px`,
          }}
        >
          <span>stay </span>
          <span style={{ position: 'relative', display: 'inline-block', padding: '0 10px' }}>
            <span style={{ position: 'absolute', left: 0, right: 0, top: '18%', bottom: '8%', background: YELLOW, borderRadius: 10, opacity: 1 - 0.7 * interpolate(frame, [C + 4, C + 16], [0, 1], clamp), transformOrigin: '0% 50%', scale: `${interpolate(enter, [0.3, 1], [0, 1], clamp)} 1` }} />
            <span style={{ position: 'relative' }}>
              {word.split('').map((ch, i) => {
                const local = frame - (C + 3 + rank.indexOf(i) * 1.2);
                const l = litAt(local);
                return (
                  <span key={i} style={{ display: 'inline-block', color: l > 0.5 ? ms.ink : '#b9b9be', translate: `0 ${local > 6 ? Math.min(1, (local - 6) / 10) * (6 + 8 * random(`hd-${i}`)) : 0}px` }}>
                    {ch}
                  </span>
                );
              })}
            </span>
          </span>
        </div>

        {/* the month */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: CARD_TOP,
            width: W,
            height: CARD_H,
            ...card,
            transformOrigin: '50% 0%',
            translate: `0 ${(1 - enter) * 60}px`,
            rotate: `x ${(1 - enter) * 14}deg`,
            opacity: interpolate(enter, [0, 0.4], [0, 1], clamp),
          }}
        >
          <div style={{ position: 'absolute', left: PAD, top: MONTH_Y, fontSize: 36, fontWeight: 700, letterSpacing: '-0.03em', color: ms.ink }}>October</div>
          {DOW.map((d, c) => (
            <div key={c} style={{ position: 'absolute', left: PAD + c * (CELL_W + GAP), top: DOW_Y, width: CELL_W, textAlign: 'center', fontSize: 22, fontWeight: 600, color: ms.grey }}>
              {d}
            </div>
          ))}
          {Array.from({ length: DAYS }, (_, i) => i + 1).map((day) => {
            const kept = day <= KEPT;
            const local = frame - C - 2 - (KEPT - day) * 0.6;
            const burn = kept ? 1 - litAt(local) : 0;
            const fall = kept ? interpolate(local, [6, 16], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) }) : 0;
            const appear = interpolate(frame - day * 0.35, [0, 8], [0, 1], clamp);
            return (
              <div key={day} style={{ opacity: appear }}>
                <Day
                  day={day}
                  fill={kept ? fillP[day - 1] : 0}
                  burn={burn}
                  fall={fall}
                  cursor={day === cursorDay && frame < C ? 1 : 0}
                  missed={day === KEPT + 1 ? missed : 0}
                />
              </div>
            );
          })}
          <Crack from={missC} p={crackP} o={interpolate(frame, [C + 18, C + 30], [1, 0.5], clamp)} />
        </div>
      </div>
    </Panel>
  );
};
