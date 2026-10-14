import React from 'react';
import { AbsoluteFill, Freeze, useCurrentFrame } from 'remotion';
import { font, logoGradient } from '../../../../theme';

/**
 * Toast's own pieces (look.tsx is frozen; these are scene-local).
 *
 * Layout is by construction, never by guessed widths: the camera is anchored on the full stop with CSS
 * (transform-origin and translate percentages of the sentence's own box), and the dot's light is drawn
 * by a twin of the sentence with transparent ink, so glow and bloom sit on the dot exactly at any
 * width. The only metrics used are BR Sonoma 700's vertical ones, which put the baseline in the box.
 */

/** BR Sonoma 700 vertical metrics, units per em (hhea = typo = win: 974 / 234, no line gap; fontTools 2026-10-12). */
export const ASC = 0.974;
export const DESC = 0.234;
export const CAP = 0.7;

/** The baseline's distance from the top of a row box of line-height `lh` (em). */
export const baselineEm = (lh: number) => (lh - (ASC + DESC)) / 2 + ASC;

/** A script line as rows of words: one row, or the last word on a row of its own ("The game / changers."). */
export const rowsOf = (text: string, layout: 'one' | 'lastAlone'): string[][] => {
  const words = text.split(' ');
  return layout === 'one' || words.length < 2 ? [words] : [words.slice(0, -1), words.slice(-1)];
};

/** Exponential-decay pulses on a list of frames (1 on the frame, a 1-frame attack before it). */
export const pulses = (t: number, at: number[], tau: number) =>
  at.reduce((m, k) => Math.max(m, t >= k ? Math.exp(-(t - k) / tau) : t > k - 1 ? t - (k - 1) : 0), 0);

/**
 * Camera motion blur with the shutter centred on the frame and the full sample count from the first frame
 * (remotion's CameraMotionBlur samples ahead of the frame and drops to 1–2 samples on a sequence's first
 * frames, which left the cut into a slam unblurred). Only counts that divide 255 (3, 5, 15, 17): their 8-bit
 * opacities sum back to exactly 100% (look.tsx). Wrap only white type and the dot's solid core: soft glows
 * band under it. 15 samples only for the few frames of a very fast move (5 strobed into visible copies).
 */
export const MotionBlur: React.FC<{ samples?: 3 | 5 | 15 | 17; shutter?: number; children: React.ReactNode }> = ({
  samples = 5,
  shutter = 180,
  children,
}) => {
  const frame = useCurrentFrame();
  const open = shutter / 360;
  return (
    <AbsoluteFill style={{ isolation: 'isolate' }}>
      {Array.from({ length: samples }, (_, i) => (
        <AbsoluteFill key={i} style={{ mixBlendMode: 'plus-lighter', filter: `opacity(${1 / samples})` }}>
          <Freeze frame={frame + open * ((i + 0.5) / samples - 0.5)}>{children}</Freeze>
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};

/** The normal CDF (Abramowitz–Stegun erf), for a box-shadow-like Gaussian edge. */
const phi = (x: number) => {
  const z = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * z);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
  return x >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
};

/**
 * One Gaussian halo around a circle of diameter d, as a radial gradient: what `box-shadow: 0 0 blur spread`
 * draws, without box-shadow (a big blurred shadow on a scaled element is clipped to a square in Chrome).
 */
const halo = (d: number, spread: number, blur: number, rgb: string, a: number) => {
  const edge = d / 2 + spread;
  const sigma = Math.max(0.5, blur / 2);
  const R = edge + 3 * sigma;
  const stops = Array.from({ length: 13 }, (_, i) => {
    const rho = (R * i) / 12;
    return `rgba(${rgb},${(a * phi((edge - rho) / sigma)).toFixed(4)}) ${((rho / R) * 100).toFixed(2)}%`;
  });
  return { R, background: `radial-gradient(circle closest-side, ${stops.join(', ')})` };
};

/** The house dot glow (look.tsx dotGlow) as gradients, at diameter d, intensity k (1 = the house glow; breathing lifts it). */
export const GlowDisc: React.FC<{ d: number; k: number }> = ({ d, k }) => {
  if (k <= 0.001) return null;
  const reach = 0.85 + 0.15 * k;
  const layers = [
    halo(d, d * 0.08 * Math.min(k, 2), d * 0.55 * reach, '61,155,249', Math.min(0.9, 0.55 * k)),
    halo(d, 0, d * 1.5 * reach, '37,110,255', Math.min(0.75, 0.35 * k)),
  ];
  return (
    <>
      {layers.map((l, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: l.R * 2,
            height: l.R * 2,
            marginLeft: -l.R,
            marginTop: -l.R,
            borderRadius: '50%',
            background: l.background,
            pointerEvents: 'none',
          }}
        />
      ))}
    </>
  );
};

/** The mark's light around the dot (look.tsx Bloom's colours), as a circle of radius r centred on its parent. */
export const BloomDisc: React.FC<{ r: number; o: number }> = ({ r, o }) =>
  o <= 0.001 ? null : (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: r * 2,
        height: r * 2,
        marginLeft: -r,
        marginTop: -r,
        borderRadius: '50%',
        pointerEvents: 'none',
        background: `radial-gradient(circle closest-side, rgba(86,204,242,${(0.3 * o).toFixed(4)}) 0%, rgba(61,155,249,${(0.16 * o).toFixed(4)}) 38%, rgba(37,110,255,${(0.05 * o).toFixed(4)}) 62%, rgba(37,110,255,0) 100%)`,
      }}
    />
  );

/** The dot's solid core: the mark's gradient. `hot` 0 → 1 lays a white-hot centre over it (the spark). */
export const DotCore: React.FC<{ hot?: number }> = ({ hot = 0 }) => (
  <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: logoGradient, overflow: 'hidden' }}>
    {hot > 0.001 ? (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          background: `radial-gradient(circle at 42% 38%, rgba(255,255,255,${(0.95 * hot).toFixed(3)}) 0%, rgba(214,240,255,${(0.55 * hot).toFixed(3)}) 34%, rgba(86,204,242,0) 72%)`,
        }}
      />
    ) : null}
  </div>
);

/**
 * A sentence: rows of words, centred on each other, whose last word's "." is a dot slot. The rows are
 * flex rows on the baseline; words are separate spans (0.25em apart), like look.tsx's Line, so a word can
 * fade on its own. `dot(d)` renders inside the slot (diameter d, sitting on the baseline, 0.05em after the
 * word). `ink` 'transparent' gives the light twin: same layout, no letters.
 */
export const Sentence: React.FC<{
  rows: string[][];
  size: number;
  lineHeight: number;
  ink: string;
  stop: number;
  wordStyle?: (k: number) => React.CSSProperties | undefined;
  dot: (d: number) => React.ReactNode;
  style?: React.CSSProperties;
}> = ({ rows, size, lineHeight, ink, stop, wordStyle, dot, style }) => {
  let k = 0;
  const d = size * stop;
  return (
    <div
      style={{
        position: 'absolute',
        width: 'max-content',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        fontFamily: font.sans,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: '-0.035em',
        lineHeight,
        color: ink,
        whiteSpace: 'pre',
        ...style,
      }}
    >
      {rows.map((row, ri) => (
        <div key={ri} style={{ display: 'flex', alignItems: 'baseline' }}>
          {row.map((w, wi) => {
            const i = k++;
            const isLast = ri === rows.length - 1 && wi === row.length - 1;
            const word = isLast && w.endsWith('.') ? w.slice(0, -1) : w;
            return (
              <span key={wi} style={{ display: 'inline-block', marginRight: wi < row.length - 1 ? '0.25em' : 0, ...wordStyle?.(i) }}>
                {word}
              </span>
            );
          })}
          {ri === rows.length - 1 ? (
            <div style={{ position: 'relative', width: d, height: d, marginLeft: size * 0.05, flexShrink: 0 }}>{dot(d)}</div>
          ) : null}
        </div>
      ))}
    </div>
  );
};
