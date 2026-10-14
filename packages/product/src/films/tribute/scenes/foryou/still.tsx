import React from 'react';
import { AbsoluteFill, Img, interpolate } from 'remotion';
import { STILLS, type StillName } from '../../stills';

/**
 * The tribute's generated stills (stills.ts) as ForYou uses them: cover-fit to 1920×1080, with a camera
 * (zoom `z` about a canvas point), and the `lights` studio whose eleven lamps switch on one pair at a time.
 */
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Every still is 2752×1536 (stills.ts). Cover-fit: scale K, offset (OX, OY). */
export const STILL = { w: 2752, h: 1536 } as const;
const K = Math.max(1920 / STILL.w, 1080 / STILL.h);
const OX = (1920 - STILL.w * K) / 2;
const OY = (1080 - STILL.h * K) / 2;

/** Where a point in the still's own pixels lands on the canvas, at zoom z about the canvas point (fx, fy). */
export const onCanvas = (px: number, py: number, z = 1, fx = 960, fy = 540) => ({
  x: fx + (OX + px * K - fx) * z,
  y: fy + (OY + py * K - fy) * z,
  /** canvas px per still px */
  k: K * z,
});

/** A still, cover-fit, zoomed by z about the canvas point (fx, fy). z up to 1.43 stays at native resolution. */
export const StillImg: React.FC<{ name: StillName; z?: number; fx?: number; fy?: number; filter?: string; style?: React.CSSProperties }> = ({
  name,
  z = 1,
  fx = 960,
  fy = 540,
  filter,
  style,
}) => (
  <AbsoluteFill style={{ overflow: 'hidden', ...style }}>
    <Img
      src={STILLS[name].src}
      style={{
        position: 'absolute',
        left: OX,
        top: OY,
        width: STILL.w * K,
        height: STILL.h * K,
        transformOrigin: `${fx - OX}px ${fy - OY}px`,
        transform: `scale(${z.toFixed(4)})`,
        filter,
      }}
    />
  </AbsoluteFill>
);

/* ------------------------------------------------------------------ the studio */

/** The eleven lamps of the `lights` still, in its own pixels, left to right (measured from the still). */
export const LAMPS = [452, 652, 840, 1015, 1193, 1377, 1570, 1756, 1935, 2115, 2300].map((x) => ({ x, y: 676 }));
/** They switch on from the centre out, a pair at a time: each lamp's step (0 is the centre lamp). */
const STEP = LAMPS.map((_, i) => Math.abs(i - 5));
export const LAMP_STEPS = 6;

/**
 * How far each step's lamps are on at frame f (0 → 1 over 3 frames from its switch-on frame), and the
 * flare as it strikes. `at[step]` = the frame that step switches on.
 */
export const lampState = (at: readonly number[], f: number, step: number) => {
  const t = at[step];
  const on = interpolate(f, [t, t + 3], [0, 1], clamp);
  const flare = f < t ? 0 : interpolate(f, [t, t + 1, t + 12], [0, 1, 0.22], clamp);
  return { on, flare };
};

/**
 * The studio: the `lights` still with its lamps off (the still darkened), and each lamp's own light and
 * beam revealed from the full still as it switches on, with a flare as it strikes. The haze lifts as more
 * lamps come on. `blur` softens it to a background (the lamps become bokeh behind the marks).
 */
export const Studio: React.FC<{
  f: number;
  at: readonly number[];
  z: number;
  fx?: number;
  fy?: number;
  blur?: number;
  /** brightness of the lamps-off still */
  base?: number;
  /** how much the whole haze lifts with every lamp on (0 → 1 of the full still) */
  lift?: number;
  /** strength of the strike flares */
  flares?: number;
}> = ({ f, at, z, fx = 960, fy = 540, blur = 0, base = 0.13, lift = 0.55, flares = 1 }) => {
  const lamps = LAMPS.map((l, i) => ({ ...onCanvas(l.x, l.y, z, fx, fy), ...lampState(at, f, STEP[i]) }));
  const lit = lamps.reduce((n, l) => n + l.on, 0) / lamps.length;
  const ambient = lift * lit;
  const masks = lamps
    .filter((l) => l.on > 0)
    .flatMap((l) => {
      const a = (v: number) => (v * l.on).toFixed(3);
      const k = l.k * (0.7 + 0.3 * l.on);
      return [
        // the lamp head and its glare
        `radial-gradient(circle ${(240 * k).toFixed(1)}px at ${l.x.toFixed(1)}px ${l.y.toFixed(1)}px, rgba(0,0,0,${a(1)}) 0%, rgba(0,0,0,${a(0.7)}) 35%, rgba(0,0,0,0) 100%)`,
        // the fan of beams it throws down through the haze
        `radial-gradient(ellipse ${(330 * k).toFixed(1)}px ${(520 * k).toFixed(1)}px at ${l.x.toFixed(1)}px ${(l.y + 380 * l.k).toFixed(1)}px, rgba(0,0,0,${a(0.85)}) 0%, rgba(0,0,0,${a(0.5)}) 40%, rgba(0,0,0,0) 100%)`,
      ];
    });
  if (ambient > 0) masks.push(`linear-gradient(rgba(0,0,0,${ambient.toFixed(3)}), rgba(0,0,0,${ambient.toFixed(3)}))`);
  const soft = blur > 0 ? ` blur(${blur}px)` : '';
  const mask = masks.join(', ');
  return (
    <AbsoluteFill>
      <StillImg name="lights" z={z} fx={fx} fy={fy} filter={`brightness(${base}) saturate(0.7)${soft}`} />
      {masks.length ? (
        <AbsoluteFill style={{ maskImage: mask, WebkitMaskImage: mask }}>
          <StillImg name="lights" z={z} fx={fx} fy={fy} filter={soft ? soft.trim() : undefined} />
        </AbsoluteFill>
      ) : null}
      {flares > 0
        ? lamps.map((l, i) =>
            l.on > 0 ? (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: l.x - 190 * l.k,
                  top: l.y - 190 * l.k,
                  width: 380 * l.k,
                  height: 380 * l.k,
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(214,238,255,0.45) 22%, rgba(150,200,255,0.12) 50%, rgba(150,200,255,0) 72%)',
                  opacity: Math.min(1, flares * (0.2 * l.on + 0.8 * l.flare)),
                  mixBlendMode: 'screen',
                }}
              />
            ) : null,
          )
        : null}
    </AbsoluteFill>
  );
};
