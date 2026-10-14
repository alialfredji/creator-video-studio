import React, { useContext } from 'react';
import { AbsoluteFill } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { SceneLayerContext } from '../lib/Scene';
import { loadMySocialFonts } from '../fonts';
import { Dot } from '../lib/Logo';
import { font } from '../theme';
import { KitTheme } from './theme';

loadMySocialFonts();

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** The themed ground: the look's background plus the house crosshair grid. */
export const Ground: React.FC<{ theme: KitTheme }> = ({ theme }) => {
  const spacing = 96;
  const arm = 7;
  const id = `kit-cross-${theme.name}`;
  return (
    <AbsoluteFill style={{ background: theme.ground }}>
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <pattern id={id} width={spacing} height={spacing} patternUnits="userSpaceOnUse">
            <path
              d={`M ${spacing / 2 - arm} ${spacing / 2} H ${spacing / 2 + arm} M ${spacing / 2} ${spacing / 2 - arm} V ${spacing / 2 + arm}`}
              stroke={theme.grid}
              strokeWidth={1.25}
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    </AbsoluteFill>
  );
};

/**
 * The kit's `Scene`: the same contract as lib/Scene (motion blur around the
 * visuals, sound outside it, the visual/audio split SceneTrack relies on),
 * on a themed ground.
 */
export const KitScene: React.FC<{ theme: KitTheme; blur?: number; sfx?: React.ReactNode; children: React.ReactNode }> = ({
  theme,
  blur = 0,
  sfx,
  children,
}) => {
  const layer = useContext(SceneLayerContext);
  if (layer === 'audio') return <>{sfx}</>;
  const visuals = (
    <>
      <Ground theme={theme} />
      {children}
    </>
  );
  return (
    <AbsoluteFill>
      {blur > 0 ? (
        <CameraMotionBlur shutterAngle={200} samples={blur}>
          {visuals}
        </CameraMotionBlur>
      ) : (
        visuals
      )}
      {layer === 'both' ? sfx : null}
    </AbsoluteFill>
  );
};

/** Hero type in the theme's ink. */
export const heroType = (theme: KitTheme, size: number): React.CSSProperties => ({
  fontFamily: font.sans,
  fontSize: size,
  fontWeight: 700,
  letterSpacing: '-0.045em',
  lineHeight: 1,
  color: theme.ink,
});

/** A word on one baseline, with room for its full stop. */
export const WordRow: React.FC<{ theme: KitTheme; size: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  theme,
  size,
  children,
  style,
}) => <div style={{ display: 'flex', alignItems: 'baseline', whiteSpace: 'pre', ...heroType(theme, size), ...style }}>{children}</div>;

/** The full stop as a fraction of the type size. */
export const STOP = 0.2;

/** One accent dot in the theme (gradient, glowing on night, white on electric). */
export const KitDot: React.FC<{ theme: KitTheme; size: number; style?: React.CSSProperties }> = ({ theme, size, style }) =>
  theme.name === 'light' ? (
    <Dot size={size} style={style} />
  ) : (
    <div style={{ width: size, height: size, borderRadius: '50%', background: theme.accent, boxShadow: theme.glow?.(size), flexShrink: 0, ...style }} />
  );

/** The full stop of a word set at `typeSize`. */
export const FullStop: React.FC<{ theme: KitTheme; typeSize: number; style?: React.CSSProperties }> = ({ theme, typeSize, style }) => (
  <KitDot theme={theme} size={typeSize * STOP} style={{ marginLeft: typeSize * STOP * 0.3, ...style }} />
);

/** Split "Word." into its letters and whether it ends on a full stop. */
export const splitWord = (text: string) => {
  const stop = text.endsWith('.');
  return { word: stop ? text.slice(0, -1) : text, stop };
};

export type KitProps = { text?: string; theme?: import('./theme').KitThemeName };
