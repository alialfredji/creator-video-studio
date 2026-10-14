import React, { useContext } from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { SceneLayerContext } from '../../lib/Scene';
import { font, ms } from '../../theme';
import { LAYOUT } from '../../films/talk/lib';

/**
 * The talk kit's wrapper. A graphic lives in the panel above the presenter
 * (films/talk/lib LAYOUT.panel) on the film's shared ground, so unlike
 * KitScene it paints no ground of its own. Same sound contract as Scene:
 * `sfx` renders in the audio layer only, so it rings across the next cut.
 *
 * Every frame moves a little (craft.md): the whole graphic sits on a 3D stage
 * that drifts and pushes in slowly across its beat, so a held card never
 * reads as a screenshot. `drift={false}` for graphics that run their own camera.
 */
export const Panel: React.FC<{ sfx?: React.ReactNode; drift?: boolean; children: React.ReactNode }> = ({ sfx, drift = true, children }) => {
  const layer = useContext(SceneLayerContext);
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (layer === 'audio') return <>{sfx}</>;
  const t = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const stage: React.CSSProperties = drift
    ? {
        transformStyle: 'preserve-3d',
        transform: `translateX(${interpolate(t, [0, 1], [10, -10])}px) rotateY(${interpolate(t, [0, 1], [1.6, -1.6])}deg) rotateZ(${interpolate(t, [0, 1], [-0.35, 0.35])}deg) scale(${interpolate(t, [0, 1], [0.985, 1.025])})`,
      }
    : {};
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: font.sans, color: ms.ink, perspective: 2600 }}>
      <div style={{ position: 'absolute', inset: 0, ...stage }}>{children}</div>
      {layer === 'both' ? sfx : null}
    </div>
  );
};

export const PANEL = LAYOUT.panel;

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** A white house card: radius 30, hairline, deep soft shadow. */
export const card: React.CSSProperties = {
  background: ms.white,
  borderRadius: 30,
  border: `1px solid ${ms.line}`,
  boxShadow: '0 30px 70px rgba(29,29,31,0.10), 0 6px 16px rgba(29,29,31,0.05)',
};

/**
 * Headline + object, centred as one block in the panel so the graphic doesn't
 * float at the top with a hole above the captions. Returns the headline's top
 * and the object's top for an object of `objectH`.
 */
export const HEAD_H = 150;
export const block = (objectH: number, withTitle: boolean) => {
  const h = (withTitle ? HEAD_H : 0) + objectH;
  const top = Math.max(0, (PANEL.height - h) / 2);
  return { head: top, object: top + (withTitle ? HEAD_H : 0) };
};

/** A headline over the panel's object: 80 px, tight. */
export const headline: React.CSSProperties = {
  fontSize: 80,
  fontWeight: 700,
  letterSpacing: '-0.04em',
  lineHeight: 1.08,
  color: ms.ink,
};

/** A thing flying in from depth toward the camera: translateZ and a tilt that settle as `p` goes 0 → 1. */
export const flyIn = (p: number, depth = 600, tiltX = 18, tiltY = 0): React.CSSProperties => ({
  transform: `translateZ(${(1 - p) * -depth}px) rotateX(${(1 - p) * tiltX}deg) rotateY(${(1 - p) * tiltY}deg)`,
  opacity: interpolate(p, [0, 0.3], [0, 1], clamp),
});

/** A ring that pulses out from an element once `p` starts: render absolutely around it. */
export const Ring: React.FC<{ p: number; radius: number; color?: string; width?: number }> = ({ p, radius, color = ms.logo.b, width = 4 }) =>
  p <= 0 || p >= 1 ? null : (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: radius * 2,
        height: radius * 2,
        marginLeft: -radius,
        marginTop: -radius,
        borderRadius: '50%',
        border: `${width}px solid ${color}`,
        scale: String(0.6 + p * 1.1),
        opacity: (1 - p) * 0.8,
        pointerEvents: 'none',
      }}
    />
  );
