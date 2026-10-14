import React from 'react';
import { AbsoluteFill } from 'remotion';
import { BrandGlyph, type GlyphName } from '../../../../lib/BrandGlyph';
import { LightSweep } from '../../look';

/**
 * The creator's AI: the real ChatGPT and Claude marks (lib/BrandGlyph, exact), side by side. Carried over
 * from cut 1. Grey and dim is the house's "not yet"; when the memory goes in, each one's colour floods in
 * from the side it entered (the inner edge) and it glows. On the flash it goes white-hot for the frames the
 * core covers, and a light sweep crosses it after.
 */
export const MARK = { size: 330, gap: 108 } as const;
export const SIDES = [
  { name: 'openai' as GlyphName, side: -1 as const },
  { name: 'claude' as GlyphName, side: 1 as const },
];
/** A mark's centre x for a pair centred on cx at scale k. */
export const markX = (side: -1 | 1, cx: number, k: number) => cx + side * ((MARK.size + MARK.gap) / 2) * k;

/** How a mark looks at a frame, all 0 → 1. */
export type MarkLook = {
  /** the colour flooding in from the inner edge (0 grey, 1 its own colour) */
  lit: number;
  /** its resting glow */
  power: number;
  /** the flash's bloom around it */
  heat: number;
  /** white-hot overlay */
  hot: number;
  /** a brightness surge as it lights up */
  surge: number;
  /** the light sweep across it */
  sweep: number;
};

export const UNLIT_LOOK: MarkLook = { lit: 0, power: 0, heat: 0, hot: 0, surge: 0, sweep: 0 };

/** Grey and dim: the house's "not yet". */
const UNLIT = 'grayscale(1) brightness(0.48)';

export const Mark: React.FC<{ name: GlyphName; side: -1 | 1; x: number; y: number; size: number; look: MarkLook; scale?: number }> = ({
  name,
  side,
  x,
  y,
  size,
  look,
  scale = 1,
}) => {
  const { lit, power: p, heat, hot, surge, sweep } = look;
  const r = size * 0.29;
  const w = -22 + lit * 144;
  const mask = `linear-gradient(${side < 0 ? 'to left' : 'to right'}, rgba(0,0,0,0) ${w - 22}%, #000 ${w + 22}%)`;
  const k = size / 330;
  // Chrome clips a box-shadow blur much past ~250 px to a rectangle, so every blur here stays under 200.
  const px = (v: number) => Math.round(Math.min(200, v));
  const glow =
    p > 0 || heat > 0
      ? [
          `0 0 ${px((16 + p * 44 + heat * 30) * k)}px ${Math.round((p * 10 + heat * 8) * k)}px rgba(228,245,255,${Math.min(0.95, 0.08 + p * 0.36 + heat * 0.5).toFixed(3)})`,
          `0 0 ${px((60 + p * 130) * k)}px ${Math.round(p * 30 * k)}px rgba(86,204,242,${(p * 0.3).toFixed(3)})`,
          heat > 0 ? `0 0 ${px(160 * k)}px ${Math.round(30 * k)}px rgba(214,240,255,${(0.5 * heat).toFixed(3)})` : '',
        ]
          .filter(Boolean)
          .join(', ')
      : undefined;
  // ChatGPT's tile is near-black, like the ground: a hairline keeps its edge.
  const edge = name === 'openai' ? { boxShadow: `inset 0 0 0 ${Math.max(1, 2 * k).toFixed(1)}px rgba(255,255,255,0.16)` } : undefined;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: r,
        boxShadow: glow,
        scale: scale === 1 ? undefined : String(scale),
      }}
    >
      <div style={{ position: 'absolute', inset: 0, filter: surge > 0.001 ? `brightness(${(1 + surge).toFixed(3)})` : undefined }}>
        <BrandGlyph name={name} size={size} uid={`foryou-${name}`} style={edge} />
        {lit < 1 ? (
          <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: mask, maskImage: mask }}>
            <div style={{ filter: UNLIT }}>
              <BrandGlyph name={name} size={size} uid={`foryou-${name}-grey`} style={edge} />
            </div>
          </div>
        ) : null}
      </div>
      {hot > 0 || (sweep > 0 && sweep < 1) ? (
        <div style={{ position: 'absolute', inset: 0, borderRadius: r, overflow: 'hidden' }}>
          {hot > 0 ? <AbsoluteFill style={{ background: `rgba(255,255,255,${hot.toFixed(3)})` }} /> : null}
          <LightSweep p={sweep} color="255,255,255" opacity={0.42} width={0.55} angle={20} />
        </div>
      ) : null}
    </div>
  );
};

/**
 * The pair, centred on (cx, cy) at scale k. `looks` and `scales` per side (ChatGPT, Claude); a scale
 * above 1 is a mark slamming in toward the lens.
 */
export const MarkPair: React.FC<{ cx: number; cy: number; k: number; looks: [MarkLook, MarkLook]; scales?: [number, number]; show?: [boolean, boolean] }> = ({
  cx,
  cy,
  k,
  looks,
  scales = [1, 1],
  show = [true, true],
}) => (
  <>
    {SIDES.map((m, i) =>
      show[i] ? <Mark key={m.name} name={m.name} side={m.side} x={markX(m.side, cx, k)} y={cy} size={MARK.size * k} look={looks[i]} scale={scales[i]} /> : null,
    )}
  </>
);
