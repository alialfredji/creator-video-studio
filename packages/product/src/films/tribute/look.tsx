import React, { useContext } from 'react';
import { AbsoluteFill, Easing, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { Backdrop } from '../../Backdrop';
import { SceneLayerContext } from '../../lib/Scene';
import { loadMySocialFonts } from '../../fonts';
import { font, logoGradient, ms } from '../../theme';
import { BEAT } from './grid';

export { Camera, keys, springs, useSpring, dof, shake, LightSweep, Bloom, Flash, Odometer, clamp } from '../../kit/talk/mk/common';
export type { Shot } from '../../kit/talk/mk/common';

loadMySocialFonts();

/**
 * The tribute ad's look. FROZEN while scene agents work: import from here, put anything scene-specific
 * in your own scene file.
 *
 * The idea in one picture: black, white type, and one blue dot. The dot is the idea, the thing a person
 * brings out of nothing. It is the full stop of every line, it is born on a blank page, it is the one
 * thing the machines can't make, everything the creator made pours into it, and at the end it becomes
 * the Mysocial mark. Nothing else on screen is blue.
 *
 * Grounds: 'night' (the tribute: near-black, no grid), 'page' (the blank page: pure white, no grid) and
 * 'light' (the house ground with its crosshair grid, for the end card).
 */
const clampX = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const W = 1920;
export const H = 1080;
export const CX = 960;
export const CY = 540;
/**
 * Where readable things go on 16:9. YouTube draws over a skippable ad: the advertiser bar and
 * "Sponsored" bottom-left, the Skip button bottom-right (from about y 850), the progress bar along the
 * bottom. Text stays inside this box; grounds and pictures may bleed.
 */
export const SAFE16 = { left: 160, right: 1760, top: 130, bottom: 840 } as const;

export type Ground = 'night' | 'page' | 'light';

export const NIGHT = {
  base: '#0b0c10',
  ink: '#f5f5f7',
  ink2: '#8e8e93',
  ink3: '#48484a',
  line: 'rgba(255, 255, 255, 0.14)',
  card: '#16181f',
} as const;

export const PAGE = { base: '#ffffff', ink: ms.ink, ink2: ms.ink2, line: ms.line } as const;

export const inkOf = (g: Ground) => (g === 'night' ? NIGHT.ink : ms.ink);

/** The ground, full-bleed. */
export const GroundFill: React.FC<{ ground: Ground }> = ({ ground }) => {
  if (ground === 'light') return <Backdrop />;
  if (ground === 'page') return <AbsoluteFill style={{ backgroundColor: PAGE.base }} />;
  return (
    <AbsoluteFill
      style={{
        backgroundColor: NIGHT.base,
        // Wide and low-contrast, like the house ground: a tight falloff bands once h264 quantises it.
        backgroundImage: 'radial-gradient(ellipse 120% 95% at 50% 45%, #13151c 0%, #0b0c10 55%, #050608 100%)',
      }}
    />
  );
};

/**
 * Every tribute scene sits in this (the SceneTrack contract: 'audio' renders only `sfx`, so sounds ring
 * across the cut). `blur` turns camera motion blur on for big fast moves; it is rounded to 3 or 5 samples,
 * the only counts whose 8-bit opacities sum back to exactly 100% (see kit/talk/mk/common.tsx), and it
 * multiplies render time. The ground is inside the blur so the average stays exact.
 */
export const TStage: React.FC<{ ground?: Ground; blur?: number; sfx?: React.ReactNode; children?: React.ReactNode }> = ({
  ground = 'night',
  blur = 0,
  sfx,
  children,
}) => {
  const layer = useContext(SceneLayerContext);
  if (layer === 'audio') return <>{sfx}</>;
  const samples = blur <= 0 ? 0 : blur < 4 ? 3 : 5;
  const visuals = (
    <AbsoluteFill style={{ fontFamily: font.sans, color: inkOf(ground), overflow: 'hidden' }}>
      <GroundFill ground={ground} />
      {children}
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

/** Render children only for scene frames [from, to), with their own clock starting at 0 (a hard cut in and out). */
export const Window: React.FC<{ from: number; to: number; children: React.ReactNode; name?: string }> = ({ from, to, children, name }) => (
  <Sequence from={from} durationInFrames={Math.max(1, to - from)} layout="none" name={name}>
    {children}
  </Sequence>
);

/** The dot's glow on night, for a dot of diameter s. */
export const dotGlow = (s: number) =>
  `0 0 ${Math.round(s * 0.55)}px ${Math.round(s * 0.08)}px rgba(61, 155, 249, 0.55), 0 0 ${Math.round(s * 1.5)}px rgba(37, 110, 255, 0.35)`;

/** The idea: the mark's gradient dot. `glow` for night grounds. */
export const IdeaDot: React.FC<{ size: number; glow?: boolean; style?: React.CSSProperties }> = ({ size, glow = false, style }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: '50%',
      background: logoGradient,
      boxShadow: glow ? dotGlow(size) : undefined,
      flexShrink: 0,
      ...style,
    }}
  />
);

/** The full stop's diameter as a fraction of the line's font size (matches the house word cards' stop, a touch larger for type this big). */
export const STOP_D = 0.19;

/** Type sizes at 1920×1080 (craft.md: headline 88–118, supers 150–220 for 1–4 words). */
export const TYPE = { super: 176, line: 118, long: 104, small: 56 } as const;

/** A rough width for BR Sonoma 700 at -0.035em (measured 0.47–0.49 em a character), to size a line before stilling it. */
export const estimateWidth = (text: string, size: number) => text.length * size * 0.49;

/** The largest size ≤ `wanted` whose longest line fits `maxWidth`. */
export const fitSize = (text: string, wanted: number, maxWidth = SAFE16.right - SAFE16.left) => {
  const longest = Math.max(...text.split('\n').map((l) => l.length));
  return Math.min(wanted, Math.floor(maxWidth / (longest * 0.49)));
};

/**
 * A line of the script. It lands fast (on the beat it was cut to): the words rise, sharpen and fade in
 * within `arrive` frames (default 6), then the whole line keeps a slow push so the frame never freezes.
 * A final "." becomes the blue dot, which pops in as the line lands. "\n" breaks lines.
 *
 * Position: the block is centred on (x, y) canvas px, default the frame's centre.
 * The words start arriving 2 frames before `at`, so the cut frame itself already shows them (a line
 * opening on a hard cut never shows an empty frame). `period`: 'dot' (the blue full stop, default),
 * 'white' (a plain full stop in the ink colour) or 'none' (drop it). `dot={false}` is 'white'.
 */
export const Line: React.FC<{
  text: string;
  at?: number;
  size?: number;
  ground?: Ground;
  color?: string;
  x?: number;
  y?: number;
  align?: 'center' | 'left';
  arrive?: number;
  /** Extra scale over the line's life, e.g. 0.035 = 3.5% slower push-in across `hold` frames. */
  push?: number;
  hold?: number;
  /** Render the final "." as the blue dot (default true); false = a plain full stop. */
  dot?: boolean;
  period?: 'dot' | 'white' | 'none';
  /** Override the dot's 0 → 1 pop (e.g. to hide it while a flying dot arrives). */
  dotScale?: number;
  weight?: number;
  lineHeight?: number;
  style?: React.CSSProperties;
}> = ({
  text,
  at = 0,
  size = TYPE.line,
  ground = 'night',
  color,
  x = CX,
  y = CY,
  align = 'center',
  arrive = 6,
  push = 0.035,
  hold = 90,
  dot = true,
  period,
  dotScale,
  weight = 700,
  lineHeight = 1.12,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ink = color ?? inkOf(ground);
  const rows = text.split('\n');
  const words = rows.map((r) => r.split(' '));
  const total = words.reduce((n, w) => n + w.length, 0);
  const stagger = total > 1 ? Math.min(1.5, Math.max(0, arrive - 4) / (total - 1)) : 0;
  const dur = Math.max(3, arrive - stagger * (total - 1));
  const last = rows[rows.length - 1];
  const stopMode = period ?? (dot ? 'dot' : 'white');
  const endsWithStop = last.endsWith('.');
  const hasStop = stopMode === 'dot' && endsWithStop;
  const dropStop = stopMode === 'none' && endsWithStop;
  const t0 = at - 2;
  const stop =
    dotScale ??
    spring({ frame: frame - (at + arrive - 2), fps, config: { damping: 11, mass: 0.45, stiffness: 200 }, durationInFrames: 16 });
  const scale = 1 + interpolate(frame, [at, at + hold], [0, push], clampX);
  let k = 0;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${scale})`,
        transformOrigin: '50% 50%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: align === 'center' ? 'center' : 'flex-start',
        fontFamily: font.sans,
        fontWeight: weight,
        fontSize: size,
        letterSpacing: '-0.035em',
        lineHeight,
        color: ink,
        whiteSpace: 'pre',
        ...style,
      }}
    >
      {words.map((row, ri) => (
        <div key={ri} style={{ display: 'flex', alignItems: 'baseline' }}>
          {row.map((w, wi) => {
            const i = k++;
            const isLast = ri === rows.length - 1 && wi === row.length - 1;
            const word = isLast && (hasStop || dropStop) ? w.slice(0, -1) : w;
            const p = interpolate(frame, [t0 + i * stagger, t0 + i * stagger + dur], [0, 1], { ...clampX, easing: Easing.out(Easing.cubic) });
            return (
              <span
                key={wi}
                style={{
                  display: 'inline-block',
                  opacity: p,
                  translate: `0px ${(1 - p) * 0.2}em`,
                  filter: p < 1 ? `blur(${((1 - p) * 10).toFixed(2)}px)` : undefined,
                  marginRight: wi < row.length - 1 ? '0.25em' : 0,
                }}
              >
                {word}
              </span>
            );
          })}
          {ri === rows.length - 1 && hasStop ? (
            <IdeaDot size={size * STOP_D} glow={ground === 'night'} style={{ marginLeft: size * 0.05, scale: String(Math.max(0, stop)) }} />
          ) : null}
        </div>
      ))}
    </div>
  );
};

/* ---------------------------------------------------------------- the page */

/**
 * The blank page: where an idea starts. A white sheet with a deep soft shadow (on night) and the house
 * card radius. Shared by "The ones who bring an idea out of nothing." and "Here's to what you make next."
 * so the callback matches. Children are laid out inside it (position: relative).
 */
export const Page: React.FC<{ w: number; h: number; x?: number; y?: number; radius?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({
  w,
  h,
  x = CX,
  y = CY,
  radius = 30,
  style,
  children,
}) => (
  <div
    style={{
      position: 'absolute',
      left: x - w / 2,
      top: y - h / 2,
      width: w,
      height: h,
      borderRadius: radius,
      background: PAGE.base,
      boxShadow: '0 40px 120px rgba(0,0,0,0.55), 0 10px 30px rgba(0,0,0,0.35)',
      overflow: 'hidden',
      ...style,
    }}
  >
    {children}
  </div>
);

/** The text cursor: on for the first half of each blink, off for the second, in time with the song. `beats` = blink period in beats (2 is a real cursor's rate). */
export const Cursor: React.FC<{ h: number; w?: number; color?: string; blink?: boolean; beats?: number; style?: React.CSSProperties }> = ({
  h,
  w,
  color = ms.ink,
  blink = true,
  beats = 1,
  style,
}) => {
  const frame = useCurrentFrame();
  const on = !blink || (frame % (BEAT * beats)) / (BEAT * beats) < 0.5;
  return <div style={{ width: w ?? Math.max(4, Math.round(h * 0.075)), height: h, borderRadius: 2, background: color, opacity: on ? 1 : 0, ...style }} />;
};
