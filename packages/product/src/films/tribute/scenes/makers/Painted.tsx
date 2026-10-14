import React from 'react';
import { Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { font } from '../../../../theme';
import { CX, CY, IdeaDot, NIGHT, STOP_D, springs } from '../../look';

const clampX = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/**
 * The brush's leading edge, in a 1000 × 100 box stretched over the word: x offsets (box units) at
 * evenly spaced heights. A broad flat brush held at a slant (the top leads), its edge wandering
 * smoothly, with a few finer hairs running ahead. Fixed per seed, so the edge keeps its shape as it
 * travels.
 */
const EDGE_POINTS = 64;
const SLANT = 34;
const edgeProfile = (() => {
  const pts: number[] = [];
  for (let i = 0; i <= EDGE_POINTS; i++) {
    const v = i / EDGE_POINTS;
    const wander = 9 * Math.sin(v * 7.1 + 0.6) + 5 * Math.sin(v * 17.3 + 2.1);
    const hair = random(`hair-${i}`) > 0.82 ? 10 + random(`hair-len-${i}`) * 22 : random(`grain-${i}`) * 5;
    pts.push(SLANT * (1 - v) + wander + hair);
  }
  return pts;
})();
const EDGE_MAX = Math.max(...edgeProfile);
const EDGE_MIN = Math.min(...edgeProfile);

/** The mask for a brush whose edge base sits at x (box units, 0–1000): paint to the left of the edge. */
const brushMask = (x: number) => {
  const step = 100 / EDGE_POINTS;
  const edge = edgeProfile.map((dx, i) => `${(x + dx).toFixed(1)},${(i * step).toFixed(2)}`).join(' ');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 100" preserveAspectRatio="none">` +
    `<filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9 1.4"/></filter>` +
    `<polygon filter="url(#b)" fill="#000" points="-200,-20 ${(x + edgeProfile[0]).toFixed(1)},-20 ${edge} ${(x + edgeProfile[EDGE_POINTS]).toFixed(1)},120 -200,120"/>` +
    `</svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
};

/**
 * "The artists.": the word is painted on in one stroke of a broad brush. The soft, slightly ragged
 * leading edge sweeps left to right off the downbeat and eases out like a hand finishing its pass,
 * and the full stop is the dab at the end of the stroke. Then the camera trucks slowly along the
 * stroke's direction.
 *
 * The type is fully painted, and so fully legible, at `stroke`.
 */
export const Painted: React.FC<{
  text: string;
  size: number;
  /** Frames the word holds for (the truck and push run across it). */
  hold: number;
  stroke?: number;
  /** Frame the full stop starts to pop (the dab). */
  dab?: number;
  x?: number;
  y?: number;
  lineHeight?: number;
}> = ({ text, size, hold, stroke = 10, dab, x = CX, y = CY, lineHeight = 1.12 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const hasStop = text.endsWith('.');
  const word = hasStop ? text.slice(0, -1) : text;
  const boxH = Math.round(size * lineHeight);

  // The pass: quick off the beat, decelerating into the dab. It starts a little in, so the beat frame
  // already shows the first touch of paint.
  const p = interpolate(frame, [-1.2, stroke], [0, 1], { ...clampX, easing: Easing.bezier(0.3, 0.55, 0.3, 1) });
  // Edge base from fully left of the word (nothing painted, blur included) to fully right of it.
  const from = -EDGE_MAX - 40;
  const to = 1000 - EDGE_MIN + 40;
  const mask = p >= 1 ? undefined : brushMask(from + p * (to - from));

  const stop = spring({ frame: frame - (dab ?? stroke - 2), fps, config: springs.dot, durationInFrames: 16 });

  // The paint is dragged a touch by the brush, then the camera trucks slowly along the stroke.
  const drag = interpolate(frame, [0, stroke + 4], [-22, 0], { ...clampX, easing: Easing.out(Easing.cubic) });
  const truck = interpolate(frame, [0, hold], [-12, 16], clampX);
  const scale = interpolate(frame, [0, hold], [1, 1.025], clampX);

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) translateX(${drag + truck}px) scale(${scale})`,
        display: 'flex',
        alignItems: 'baseline',
        fontFamily: font.sans,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: '-0.035em',
        lineHeight,
        whiteSpace: 'pre',
        color: NIGHT.ink,
      }}
    >
      <span
        style={{
          display: 'inline-block',
          height: boxH,
          // Room for the glyphs' overhang so the mask never clips a stem.
          padding: '0 0.06em',
          margin: '0 -0.06em',
          WebkitMaskImage: mask,
          maskImage: mask,
          WebkitMaskSize: '100% 100%',
          maskSize: '100% 100%',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
        }}
      >
        {word}
      </span>
      {hasStop ? <IdeaDot size={size * STOP_D} glow style={{ marginLeft: size * 0.05, scale: String(Math.max(0, stop)) }} /> : null}
    </div>
  );
};
