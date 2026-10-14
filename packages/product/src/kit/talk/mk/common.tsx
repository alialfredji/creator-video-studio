import React, { useContext } from 'react';
import { AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { Backdrop } from '../../../Backdrop';
import { SceneLayerContext } from '../../../lib/Scene';
import { SAFE } from '../../../lib/canvas';
import { font, logoGradient, ms } from '../../../theme';
import { Dot } from '../../../lib/Logo';

/**
 * Shared pieces of the media-kit film's scenes (faceless, 1080×1920).
 *
 * FROZEN while scene agents work: each scene file imports from here and must
 * not edit it. Put scene-specific helpers in the scene file itself.
 *
 * Coordinates: a scene renders on the full canvas (CANVAS). `Stage` places its
 * children in the platform-safe box (BOX = SAFE: x 70–1010, y 250–1440), which
 * is where anything readable goes. `back` and `front` are full-canvas layers for
 * things that bleed (grounds, blooms, flashes, depth planes).
 */
export const CANVAS = { width: 1080, height: 1920 } as const;
export const BOX = { left: SAFE.left, top: SAFE.top, width: SAFE.right - SAFE.left, height: SAFE.bottom - SAFE.top } as const;
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/**
 * The scene's stage.
 * - children: laid out in the safe box (BOX), which drifts gently unless `drift={false}`.
 * - back / front: full-canvas layers behind / above the box (never readable text in front).
 * - blur: camera motion blur, 0 = off. Only for big fast moves (slams, whip pans,
 *   fly-throughs); it multiplies render time. Any request is rounded to 3 or 5 samples,
 *   the only counts whose 8-bit opacities sum back to exactly 100% (6 lifts the frame).
 *   Only motion computed inside child components that call useCurrentFrame() blurs.
 *   With blur on, the house ground is painted inside the blur so the average stays exact.
 * - sfx: sounds, rendered outside the picture so they ring across the cut (SceneTrack contract).
 */
export const Stage: React.FC<{
  sfx?: React.ReactNode;
  drift?: boolean;
  blur?: number;
  back?: React.ReactNode;
  front?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ sfx, drift = true, blur = 0, back, front, children }) => {
  const layer = useContext(SceneLayerContext);
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (layer === 'audio') return <>{sfx}</>;
  // CameraMotionBlur draws each sample at opacity 1/n, and Chrome stores that
  // alpha in 8 bits. Only n = 3 and 5 sum back to exactly 255/255; at 6 the
  // samples sum to ~101% and the whole frame lifts 4–6 levels, so a scene that
  // toggles blur visibly pumps (found by the Turn scene, 2026-10-11).
  const samples = blur <= 0 ? 0 : blur < 4 ? 3 : 5;
  const t = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], clamp);
  const driftTransform = drift
    ? `translateX(${interpolate(t, [0, 1], [8, -8])}px) rotateY(${interpolate(t, [0, 1], [1.2, -1.2])}deg) scale(${interpolate(t, [0, 1], [0.99, 1.02])})`
    : undefined;
  const visuals = (
    <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink }}>
      {samples > 0 ? <Backdrop /> : null}
      {back ? <AbsoluteFill>{back}</AbsoluteFill> : null}
      <AbsoluteFill style={{ perspective: 2600 }}>
        <div style={{ position: 'absolute', left: BOX.left, top: BOX.top, width: BOX.width, height: BOX.height, transformStyle: 'preserve-3d', transform: driftTransform }}>
          {children}
        </div>
      </AbsoluteFill>
      {front ? <AbsoluteFill>{front}</AbsoluteFill> : null}
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill>
      {samples > 0 ? (
        <CameraMotionBlur shutterAngle={180} samples={samples}>
          {visuals}
        </CameraMotionBlur>
      ) : (
        visuals
      )}
      {layer === 'both' ? sfx : null}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ timing */

/**
 * A keyframed value: keys(frame, [[0, 0], [12, 1], [40, 1.2]]), eased within each
 * segment, held before the first and after the last key. Frames must strictly increase.
 */
export const keys = (frame: number, ks: Array<[number, number]>, easing: (t: number) => number = Easing.inOut(Easing.cubic)) =>
  ks.length === 1 ? ks[0][1] : interpolate(frame, ks.map((k) => k[0]), ks.map((k) => k[1]), { ...clamp, easing });

/** The house springs (craft.md): settle without overshoot, a pop with a little, a slam that lands hard. */
export const springs = {
  settle: { damping: 200, mass: 0.6 },
  pop: { damping: 14, mass: 0.6, stiffness: 170 },
  dot: { damping: 11, mass: 0.45, stiffness: 200 },
  slam: { damping: 18, mass: 0.9, stiffness: 320 },
} as const;

export const useSpring = (at: number, config: { damping: number; mass: number; stiffness?: number } = springs.settle, durationInFrames = 14) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - at, fps, config, durationInFrames });
};

/* ------------------------------------------------------------------ camera */

export type Shot = { f: number; x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number };

/**
 * A 3D camera over its children: a list of shots (frame → translate x/y/z px,
 * rotate rx/ry/rz deg, scale s), eased between shots. A value missing from a
 * shot carries over from the previous one. Moving the world, not the eye:
 * z > 0 brings the scene toward the lens, x > 0 moves it right.
 *
 * Inside a Camera, put depth on the planes (translateZ on children) and keep
 * opacity and filters on the planes too: opacity or blur on a preserve-3d group
 * flattens it (craft.md, the S06dWhy fly-through). Use `drift={false}` on the
 * Stage when the scene runs its own Camera.
 */
export const Camera: React.FC<{
  shots: Shot[];
  easing?: (t: number) => number;
  perspective?: number;
  origin?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ shots, easing = Easing.inOut(Easing.cubic), perspective = 1800, origin = '50% 50%', style, children }) => {
  const frame = useCurrentFrame();
  if (shots.length === 0) throw new Error('Camera needs at least one shot');
  for (let i = 1; i < shots.length; i++) {
    if (!(shots[i].f > shots[i - 1].f)) throw new Error(`Camera shots must have strictly increasing frames (shot ${i} at ${shots[i].f})`);
  }
  const track = (k: Exclude<keyof Shot, 'f'>, dflt: number) => {
    let last = dflt;
    const pts = shots.map((s) => {
      last = s[k] ?? last;
      return [s.f, last] as [number, number];
    });
    return keys(frame, pts, easing);
  };
  const transform = `translate3d(${track('x', 0)}px, ${track('y', 0)}px, ${track('z', 0)}px) rotateX(${track('rx', 0)}deg) rotateY(${track('ry', 0)}deg) rotateZ(${track('rz', 0)}deg) scale(${track('s', 1)})`;
  return (
    <div style={{ position: 'absolute', inset: 0, perspective, perspectiveOrigin: '50% 50%', ...style }}>
      <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: origin, transform }}>{children}</div>
    </div>
  );
};

/** Rack focus: a CSS filter blurring a plane at depth `z` when the lens focuses at `focus` (both translateZ px). */
export const dof = (z: number, focus = 0, strength = 0.02, max = 16) => `blur(${Math.min(max, Math.abs(z - focus) * strength).toFixed(2)}px)`;

/** A deterministic shake that decays over `len` frames after `at`: {x, y} px to add to a transform. */
export const shake = (frame: number, at: number, amp = 10, len = 12, seed = 'shake') => {
  if (frame < at || frame > at + len) return { x: 0, y: 0 };
  const k = 1 - (frame - at) / len;
  return { x: (random(`${seed}-x-${frame}`) - 0.5) * 2 * amp * k, y: (random(`${seed}-y-${frame}`) - 0.5) * 2 * amp * k };
};

/* ------------------------------------------------------------------- light */

/**
 * A specular sweep across a surface (glass shine, a page refreshing). Render it
 * inside an element with `overflow: hidden` and a position. p 0 → 1 moves the
 * band across; nothing renders outside (0, 1). On white cards use a tinted
 * colour (the default is the mark's light blue); over images or dark, white.
 */
export const LightSweep: React.FC<{ p: number; angle?: number; width?: number; color?: string; opacity?: number }> = ({
  p,
  angle = 18,
  width = 0.45,
  color = '86,204,242',
  opacity = 0.35,
}) => {
  if (p <= 0 || p >= 1) return null;
  const left = -width * 100 + p * (100 + width * 100);
  return (
    <div
      style={{
        position: 'absolute',
        top: '-60%',
        bottom: '-60%',
        left: `${left}%`,
        width: `${width * 100}%`,
        transform: `rotate(${angle}deg)`,
        background: `linear-gradient(90deg, rgba(${color},0) 0%, rgba(${color},${opacity}) 50%, rgba(${color},0) 100%)`,
        pointerEvents: 'none',
      }}
    />
  );
};

/** A soft accent bloom (the mark's light) at canvas px (x, y), radius r. For the `back` layer, behind a hero moment. o 0 → 1. */
export const Bloom: React.FC<{ x: number; y: number; r: number; o?: number }> = ({ x, y, r, o = 1 }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(circle ${r}px at ${x}px ${y}px, rgba(86,204,242,${0.3 * o}) 0%, rgba(61,155,249,${0.16 * o}) 38%, rgba(37,110,255,0) 72%)`,
      pointerEvents: 'none',
    }}
  />
);

/** A white flash for an impact frame (for the `front` layer). o 0 → 1; keep it under ~0.6 and 3–4 frames. */
export const Flash: React.FC<{ o: number }> = ({ o }) => (o > 0 ? <AbsoluteFill style={{ background: `rgba(255,255,255,${o})`, pointerEvents: 'none' }} /> : null);

/* ------------------------------------------------------------------- type */

/** A headline that rises in, line by line (split on "\n"), sized to fit the width; a last line ending in "." gets the gradient full stop. */
export const Headline: React.FC<{ text: string; at?: number; size?: number; top?: number; align?: 'center' | 'left'; color?: string }> = ({
  text,
  at = 2,
  size: wanted = 84,
  top = 0,
  align = 'center',
  color = ms.ink,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = text.split('\n');
  const longest = Math.max(...lines.map((l) => l.length));
  const size = Math.min(wanted, BOX.width / (longest * 0.54 + 0.5));
  const lh = size * 1.18;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top }}>
      {lines.map((line, i) => {
        const p = spring({ frame: frame - at - i * 5, fps, config: { damping: 200, mass: 0.6, stiffness: 140 }, durationInFrames: 14 });
        const stop = i === lines.length - 1 && line.endsWith('.');
        return (
          <div key={i} style={{ height: lh, overflow: 'hidden', display: 'flex', justifyContent: align === 'center' ? 'center' : 'flex-start' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', translate: `0 ${(1 - p) * lh}px`, fontSize: size, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.18, whiteSpace: 'pre', color }}>
              {stop ? line.slice(0, -1) : line}
              {stop ? <Dot size={size * 0.2} style={{ marginLeft: size * 0.06 }} /> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Font size a headline gets for `text` at the requested size (it shrinks long lines to fit BOX.width). */
export const headlineSize = (text: string, wanted = 84) => {
  const longest = Math.max(...text.split('\n').map((l) => l.length));
  return Math.min(wanted, BOX.width / (longest * 0.54 + 0.5));
};

/** Height a headline takes, for placing what comes under it. */
export const headlineHeight = (text: string, wanted = 84) => text.split('\n').length * headlineSize(text, wanted) * 1.18;

/**
 * An odometer: each digit is a reel that rolls up into place (right-most digit
 * last), landing exactly on `text` ("61K", "8.8%", "670×"). Non-digits stay put.
 * With `from` of the same shape ("58K" → "61K"), each digit rolls from its old
 * value to its new one: an honest update. p 0 → 1 drives it.
 */
export const Odometer: React.FC<{ text: string; from?: string; p: number; style?: React.CSSProperties }> = ({ text, from, p, style }) => {
  const chars = [...text];
  const fromChars = from && [...from].length === chars.length ? [...from] : null;
  const digitIdx = chars.map((c, i) => (/\d/.test(c) ? i : -1)).filter((i) => i >= 0);
  return (
    <span style={{ display: 'inline-flex', alignItems: 'baseline', fontVariantNumeric: 'tabular-nums', ...style }}>
      {chars.map((c, i) => {
        if (!/\d/.test(c)) return <span key={i}>{c}</span>;
        const order = digitIdx.indexOf(i);
        const local = interpolate(p, [order * 0.08, Math.min(1, 0.6 + order * 0.1)], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
        const to = Number(c);
        const start = fromChars && /\d/.test(fromChars[i]) ? Number(fromChars[i]) : 0;
        const end = fromChars ? (to >= start ? to : to + 10) : to + 10;
        const pos = start + (end - start) * local;
        return (
          <span key={i} style={{ display: 'inline-block', height: '1em', lineHeight: '1em', overflow: 'hidden', verticalAlign: 'bottom' }}>
            <span style={{ display: 'flex', flexDirection: 'column', transform: `translateY(${-pos}em)` }}>
              {Array.from({ length: 21 }, (_, k) => (
                <span key={k} style={{ height: '1em', lineHeight: '1em' }}>
                  {k % 10}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
};

/* ------------------------------------------------------------------ pieces */

export const card: React.CSSProperties = { background: ms.white, borderRadius: 30, border: `1px solid ${ms.line}`, boxShadow: '0 30px 70px rgba(29,29,31,0.10), 0 6px 16px rgba(29,29,31,0.05)' };

/** The kit's link pill. */
export const LinkPill: React.FC<{ url: string; size?: number; style?: React.CSSProperties }> = ({ url, size = 40, style }) => (
  <div style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.5, padding: `${size * 0.5}px ${size * 0.8}px`, borderRadius: 999, background: ms.white, border: `1.5px solid ${ms.line}`, boxShadow: '0 20px 50px rgba(37,110,255,0.12), 0 4px 12px rgba(29,29,31,0.06)', fontSize: size, fontWeight: 600, letterSpacing: '-0.02em', color: ms.ink, whiteSpace: 'nowrap', ...style }}>
    <svg width={size * 0.95} height={size * 0.95} viewBox="0 0 24 24" fill="none">
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" stroke={ms.logo.c} strokeWidth={2.2} strokeLinecap="round" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" stroke={ms.logo.c} strokeWidth={2.2} strokeLinecap="round" />
    </svg>
    {url}
  </div>
);

/** A number counting up to `to` from frame `at` (floor, so it never overshoots). */
export const useCount = (to: number, at: number, len = 22) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + len], [0, 1], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) });
  return to * p;
};

/** 61000 → "61K", 7000000 → "7M"; truncates, never rounds up. */
export const compact = (n: number) => (n >= 1e6 ? `${Math.floor(n / 1e5) / 10}M` : n >= 1e3 ? `${Math.floor(n / 1e3)}K` : `${Math.floor(n)}`);

export const gradientChip: React.CSSProperties = { display: 'inline-block', padding: '8px 18px', borderRadius: 999, background: logoGradient, color: ms.white, fontSize: 30, fontWeight: 600, letterSpacing: '-0.01em' };

/** A round avatar style (his kit or channel avatar). */
export const avatarStyle = (s: number): React.CSSProperties => ({ width: s, height: s, borderRadius: '50%', objectFit: 'cover', display: 'block', border: `3px solid ${ms.white}`, boxShadow: `0 0 0 2px ${ms.line}` });
