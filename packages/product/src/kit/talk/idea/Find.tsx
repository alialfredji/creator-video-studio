import React from 'react';
import { Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr, typingFrames } from '../../../lib/asmr';
import { full } from '../../../lib/format';
import { Dot } from '../../../lib/Logo';
import { Composer } from '../../../scenes/ChatThread';
import { ms } from '../../../theme';
import { Odometer } from '../mk/common';
import { PANEL, Panel, clamp } from '../Panel';
import { UNIVERSE } from './data';

/*
 * "find creators in my niche" (No idea what to post, beat `find`, split, ~68 frames).
 *
 * Home base, then the dive. The approved composer (Composer from scenes/ChatThread, placed as
 * kit/talk/Prompt places it, the blue Mysocial mention inside) types his words "Find creators in
 * my niche" and sends just before "niche". The camera pushes through the box into his Creator
 * Universe: a field of anonymous lights (creators, never faces or names) rushes up from depth and,
 * on "niche", lights from the centre outward; his own researched topics (UNIVERSE.topics) come on
 * as chips where the wave reaches them, and the count rolls to 17,652 creators.
 *
 *   type     frame 1 → just before "in"
 *   send     tap + swish, then the push through the composer
 *   niche    the wave lights the field, chips pop as it reaches them, 17,652 rolls in
 *   end      everything settled by the cut; only the slow parallax drift (on the film's clock) moves,
 *            so `outliers` picks the same field up seamlessly and flies through it.
 *
 * Facts (kit/talk/idea/data.ts): UNIVERSE.creators 17,652 and UNIVERSE.topics (universe_status +
 * his topic subscriptions, 2026-10-12). The prompt is his words from the transcript.
 *
 * ILLUSTRATIVE (drawn for the film, not data): the constellation itself (how many lights, where
 * they sit, which cluster around which topic, the links), the lighting wave, and the push through
 * the composer. Each light stands for creators in general, not a specific account; the number of
 * lights is not the number of creators.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670
const CX = W / 2;
const CY = H / 2;

/** The prompt he says, as he says it (the composer's mention already reads "Mysocial"). */
const TEXT = 'Find creators in my niche';
/**
 * The composer exactly as `open` leaves it (its agent's spec, 2026-10-12): the panel's width, 2 rows at
 * 46 px, centred in the panel (top 186 for its 298 px height), no transform at rest, empty with a caret.
 * It stays put while it types and only moves when the push starts, so the cut from `open` doesn't jump.
 */
const COMPOSER = { top: 186, fontSize: 46, rows: 2 } as const;
const COMPOSER_H = 298;

/* ------------------------------------------------------------ the field */

/** The field's lens: perspective in px. */
export const FIELD_P = 1300;

/** Project a world point (panel-centred px, z toward the lens) under a dolly `dz` and a yaw. */
const project = (x: number, y: number, z: number, dz: number, yaw: number) => {
  const xr = x * Math.cos(yaw) + z * Math.sin(yaw);
  const zr = -x * Math.sin(yaw) + z * Math.cos(yaw);
  const zz = zr + dz;
  const d = FIELD_P - zz;
  if (d < 40) return null;
  const s = FIELD_P / d;
  return { x: CX + xr * s, y: CY + y * s, s, zz };
};

/** A world position that lands on panel point (sx, sy) at depth z when the dolly is 0 (the settled state). */
const worldAt = (sx: number, sy: number, z: number) => {
  const s = FIELD_P / (FIELD_P - z);
  return { x: (sx - CX) / s, y: (sy - CY) / s, z };
};

/** His topics as chips, placed for the settled frame (panel px). Positions are staged for the shot. */
const CHIP_SPOTS: Array<{ sx: number; sy: number; z: number }> = [
  { sx: 250, sy: 222, z: -40 },
  { sx: 712, sy: 246, z: -110 },
  { sx: 470, sy: 372, z: 40 },
  { sx: 206, sy: 486, z: -70 },
  { sx: 728, sy: 500, z: 0 },
  { sx: 462, sy: 606, z: -130 },
];
export const CHIPS = UNIVERSE.topics.map((t, i) => ({ text: t, ...worldAt(CHIP_SPOTS[i].sx, CHIP_SPOTS[i].sy, CHIP_SPOTS[i].z) }));

type Light = { x: number; y: number; z: number; r: number; anchor: number; tw: number };

const rnd = (k: string) => random(`idea-find-${k}`);
/** A soft bell-ish spread in about [-1, 1]. */
const spread = (k: string) => (rnd(`${k}a`) + rnd(`${k}b`) + rnd(`${k}c`) - 1.5) / 1.5;

const LIGHTS: Light[] = (() => {
  const out: Light[] = [];
  // a cluster around each topic: creators in that part of his niche
  CHIPS.forEach((c, a) => {
    for (let k = 0; k < 15; k++) {
      const id = `c${a}-${k}`;
      out.push({ x: c.x + spread(`${id}x`) * 190, y: c.y + spread(`${id}y`) * 110, z: c.z + spread(`${id}z`) * 420, r: 5 + rnd(`${id}r`) * 6, anchor: a, tw: rnd(`${id}t`) * Math.PI * 2 });
    }
  });
  // the wider field
  for (let k = 0; k < 90; k++) {
    const id = `f${k}`;
    const x = (rnd(`${id}x`) - 0.5) * 1500;
    const y = (rnd(`${id}y`) - 0.5) * 980;
    const z = -1100 + rnd(`${id}z`) * 1350;
    out.push({ x, y, z, r: 4 + rnd(`${id}r`) * 6, anchor: -1, tw: rnd(`${id}t`) * Math.PI * 2 });
  }
  // keep the count's strip at the top clear (settled frame)
  return out.filter((l) => {
    const p = project(l.x, l.y, l.z, 0, 0);
    return !p || !(p.y < 132 && Math.abs(p.x - CX) < 330);
  });
})();

/** Where a light sits on the settled frame: its distance from the centre orders the lighting wave. */
const SETTLED_DIST = LIGHTS.map((l) => {
  const p = project(l.x, l.y, l.z, 0, 0);
  return p ? Math.hypot(p.x - CX, p.y - (COMPOSER.top + COMPOSER_H / 2)) : 9999;
});
const MAX_DIST = Math.max(...SETTLED_DIST.filter((d) => d < 9999));
const CHIP_DIST = CHIPS.map((c) => {
  const p = project(c.x, c.y, c.z, 0, 0)!;
  return Math.hypot(p.x - CX, p.y - (COMPOSER.top + COMPOSER_H / 2));
});

/** The slow drift both scenes share, on the film's clock (frame + start), so the cut into `outliers` is invisible. */
export const fieldYaw = (clock: number) => (clock - 300) * 0.0011;
export const fieldBob = (clock: number) => Math.sin(clock / 38) * 6;

/**
 * The constellation: lights (grey "not yet" → the mark's blue when found), links from each light
 * to its topic, the topic chips. `lit(i)` 0–1 per light, `chip(i)` 0–1 per chip. `dz` dollies the
 * camera (positive = toward and through the field); `dzPrev` (the dolly a frame and a half earlier)
 * draws motion streaks on a fast fly-through.
 */
export const NicheField: React.FC<{
  clock: number;
  dz: number;
  dzPrev?: number;
  lit: (i: number) => number;
  chip: (i: number) => number;
  opacity?: number;
  uid: string;
}> = ({ clock, dz, dzPrev, lit, chip, opacity = 1, uid }) => {
  const yaw = fieldYaw(clock);
  const bob = fieldBob(clock);
  const EDGE = 56;
  const mask = `linear-gradient(90deg, transparent 0px, #000 ${EDGE}px, #000 ${W - EDGE}px, transparent ${W}px), linear-gradient(180deg, transparent 0px, #000 ${EDGE * 0.6}px, #000 ${H - EDGE * 0.6}px, transparent ${H}px)`;
  const pts = LIGHTS.map((l, i) => ({ l, i, p: project(l.x, l.y + bob, l.z, dz, yaw), q: dzPrev !== undefined ? project(l.x, l.y + bob, l.z, dzPrev, yaw) : null }));
  const order = [...pts].filter((o) => o.p).sort((a, b) => a.p!.zz - b.p!.zz);
  const chips = CHIPS.map((c, i) => ({ c, i, p: project(c.x, c.y + bob, c.z, dz, yaw) }));
  // a light fades as it nears the lens (it is flying past) and far away (haze)
  const depthAlpha = (s: number) => interpolate(s, [0.32, 0.6, 1.9, 3.2], [0.25, 1, 1, 0], clamp);
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity, WebkitMaskImage: mask, WebkitMaskComposite: 'source-in', maskImage: mask, maskComposite: 'intersect' }}>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <defs>
          <radialGradient id={`${uid}-lit`} cx="32%" cy="28%" r="80%">
            <stop offset="0%" stopColor={ms.logo.a} />
            <stop offset="55%" stopColor={ms.logo.b} />
            <stop offset="100%" stopColor={ms.logo.c} />
          </radialGradient>
        </defs>
        {/* links: each light in a cluster to its topic */}
        {order.map(({ l, i, p }) => {
          if (l.anchor < 0) return null;
          const cp = chips[l.anchor].p;
          const k = lit(i) * chip(l.anchor);
          if (!cp || !p || k <= 0.01) return null;
          const a = 0.32 * k * depthAlpha(p.s);
          return <line key={`ln${i}`} x1={p.x} y1={p.y} x2={cp.x} y2={cp.y} stroke="#9CAAC0" strokeWidth={1.3 * Math.min(1.6, p.s)} strokeOpacity={a} />;
        })}
        {order.map(({ l, i, p, q }) => {
          if (!p) return null;
          const k = lit(i);
          const a = depthAlpha(p.s);
          if (a <= 0.01) return null;
          const twinkle = 0.85 + 0.15 * Math.sin(clock / 9 + l.tw);
          const r = l.r * Math.min(p.s, 3) * (1 + 0.55 * Math.sin(Math.PI * Math.min(1, k * 1.0)) * (k < 1 ? 1 : 0));
          const streak = q && Math.hypot(p.x - q.x, p.y - q.y) > 3 ? q : null;
          return (
            <g key={`lt${i}`} opacity={a}>
              {streak ? <line x1={streak.x} y1={streak.y} x2={p.x} y2={p.y} stroke={k > 0.5 ? ms.logo.b : '#c3c8d2'} strokeOpacity={0.55} strokeWidth={r * 1.6} strokeLinecap="round" /> : null}
              {k > 0 ? <circle cx={p.x} cy={p.y} r={r * 2.8} fill={ms.logo.b} fillOpacity={0.13 * k * twinkle} /> : null}
              {k < 1 ? <circle cx={p.x} cy={p.y} r={r * 0.82} fill="#c5cad3" fillOpacity={0.9 * (1 - k)} /> : null}
              {k > 0 ? <circle cx={p.x} cy={p.y} r={r} fill={`url(#${uid}-lit)`} fillOpacity={k} /> : null}
            </g>
          );
        })}
      </svg>
      {chips.map(({ c, i, p }) => {
        const k = chip(i);
        if (!p || k <= 0) return null;
        const a = depthAlpha(p.s) * interpolate(k, [0, 0.4], [0, 1], clamp);
        if (a <= 0.01) return null;
        return (
          <div
            key={c.text}
            style={{
              position: 'absolute',
              left: p.x,
              top: p.y,
              translate: '-50% -50%',
              scale: String(Math.min(p.s, 3) * (0.6 + 0.4 * k)),
              opacity: a,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '14px 28px 16px 22px',
              borderRadius: 999,
              background: ms.white,
              border: `1.5px solid ${ms.line}`,
              boxShadow: '0 18px 44px rgba(37,110,255,0.14), 0 4px 12px rgba(29,29,31,0.06)',
              fontSize: 40,
              fontWeight: 600,
              letterSpacing: '-0.02em',
              color: ms.ink,
              whiteSpace: 'nowrap',
            }}
          >
            <Dot size={18} />
            {c.text}
          </div>
        );
      })}
    </div>
  );
};

/** "17,652 creators": the count at the top of the panel. `p` rolls the odometer. */
export const CREATORS_TOP = 34;
export const CreatorsCount: React.FC<{ p: number; opacity?: number; y?: number; scale?: number }> = ({ p, opacity = 1, y = 0, scale = 1 }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: CREATORS_TOP, display: 'flex', justifyContent: 'center', opacity, translate: `0 ${y}px`, scale: String(scale) }}>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 18, padding: '6px 34px 10px', borderRadius: 999, background: 'radial-gradient(closest-side, rgba(245,245,247,0.96) 60%, rgba(245,245,247,0) 100%)' }}>
      <Odometer text={full(UNIVERSE.creators)} p={p} style={{ fontSize: 96, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1, color: ms.ink }} />
      <span style={{ fontSize: 50, fontWeight: 600, letterSpacing: '-0.025em', color: ms.ink2 }}>creators</span>
    </div>
  </div>
);

/* ------------------------------------------------------------- the scene */

export const Find: React.FC<GraphicProps> = ({ at, frames, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const clock = start + frame;
  const tIn = at('in');
  const tNiche = at('niche');

  // Typing: fast, done just before "in"; send right after.
  const typeStart = 1;
  const typeEnd = Math.max(typeStart + 18, Math.min(tIn - 3, tNiche - 14));
  const typed = interpolate(frame, [typeStart, typeEnd], [0, 1], clamp);
  const sendAt = typeEnd + 3;
  const sent = spring({ frame: frame - sendAt, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });
  const keys = typingFrames(typeStart, typeEnd, 2, 'idea-find');

  // The push through the composer, into the field.
  const pushAt = sendAt + 3;
  const push = spring({ frame: frame - pushAt, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 12 });
  const settle = Math.min(frames - 4, tNiche + 10);
  const dz = interpolate(frame, [pushAt - 4, settle], [-1300, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const fieldIn = interpolate(frame, [pushAt - 4, pushAt + 4], [0, 1], clamp);

  // On "niche" the wave lights the field from the centre out; it is done before the cut.
  const waveAt = tNiche - 2;
  const waveLen = Math.max(8, Math.min(14, frames - 6 - waveAt));
  const lit = (i: number) => interpolate(frame, [waveAt + (SETTLED_DIST[i] / MAX_DIST) * waveLen, waveAt + (SETTLED_DIST[i] / MAX_DIST) * waveLen + 5], [0, 1], clamp);
  const chipAt = (i: number) => Math.min(frames - 10, Math.round(waveAt + (CHIP_DIST[i] / MAX_DIST) * waveLen));
  const chip = (i: number) => spring({ frame: frame - chipAt(i), fps, config: { damping: 14, mass: 0.6, stiffness: 190 }, durationInFrames: 9 });

  // The count rolls with the wave.
  const countAt = waveAt;
  const countLen = Math.max(8, Math.min(14, frames - 4 - countAt));
  const roll = interpolate(frame, [countAt, countAt + countLen], [0, 1], clamp);
  // in with the roll, never a static "00,000"
  const countIn = spring({ frame: frame - countAt, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 7 });

  // The composer: exactly where `open` left it, untouched until the push.
  const boxScale = 1 + 0.55 * push;
  const boxOpacity = interpolate(push, [0, 0.55], [1, 0], clamp);
  const boxBlur = push * 8;

  // Light where the box was, blooming as we pass through it.
  const bloom = interpolate(frame, [pushAt, pushAt + 6, settle + 4], [0, 1, 0.25], clamp);

  const chipSounds = CHIPS.map((_, i) => chipAt(i)).sort((a, b) => a - b);

  return (
    <Panel
      drift={false}
      sfx={
        <>
          {keys.map((f, i) => <Sfx key={`k${i}`} src={asmr.key(i)} at={f} volume={0.18} />)}
          <Sfx src={asmr.tap(1)} at={sendAt} volume={0.3} />
          <Sfx src={asmr.swish} at={sendAt + 1} volume={0.22} />
          <Sfx src={asmr.swishLong} at={pushAt} volume={0.2} />
          <Sfx src={asmr.beam} at={waveAt} volume={0.2} />
          {chipSounds.map((f, i) => <Sfx key={`c${i}`} src={asmr.tick(i)} at={f + 4} volume={0.16} />)}
          <Sfx src={asmr.pop(4)} at={countAt + countLen - 2} volume={0.3} />
        </>
      }
    >
      {bloom > 0 ? (
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle 360px at ${CX}px ${COMPOSER.top + COMPOSER_H / 2}px, rgba(86,204,242,${0.26 * bloom}) 0%, rgba(61,155,249,${0.12 * bloom}) 42%, rgba(37,110,255,0) 74%)` }} />
      ) : null}

      {fieldIn > 0 ? <NicheField clock={clock} dz={dz} lit={lit} chip={chip} opacity={fieldIn} uid="idea-find" /> : null}

      {countIn > 0 ? <CreatorsCount p={roll} opacity={countIn} y={(1 - countIn) * -24} /> : null}

      {boxOpacity > 0 ? (
        <div style={{ position: 'absolute', left: 0, top: COMPOSER.top, width: W, height: COMPOSER_H, opacity: boxOpacity, scale: String(boxScale), filter: boxBlur > 0.1 ? `blur(${boxBlur.toFixed(2)}px)` : undefined }}>
          <Composer
            text={TEXT}
            typed={typed}
            ready={typed >= 1}
            width={W}
            rows={COMPOSER.rows}
            fontSize={COMPOSER.fontSize}
            sendStyle={{ scale: String(1 + 0.25 * Math.sin(Math.min(1, sent) * Math.PI)) }}
          />
        </div>
      ) : null}
    </Panel>
  );
};
