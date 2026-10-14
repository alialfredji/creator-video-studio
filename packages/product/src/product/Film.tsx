import React from 'react';
import { AbsoluteFill, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { buildBeats, parseProduct } from './config.mjs';
import type { ProductBeat, ProductConfig } from './config.mjs';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const Beat: React.FC<{ config: ProductConfig; beat: ProductBeat }> = ({ config: c, beat }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const tall = height > width;
  const s = width / (tall ? 1080 : 1920);
  const enter = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: Math.ceil(fps * 0.4) });
  const headline = (tall ? 94 : 110) * s;
  const body = (tall ? 54 : 50) * s;
  const lineColor = `${c.brand.accent}33`;
  return (
    <AbsoluteFill style={{ padding: tall ? `${250 * height / 1920}px ${90 * s}px ${480 * height / 1920}px` : `${100 * height / 1080}px ${150 * s}px`, justifyContent: 'center' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 40 * s, opacity: enter, transform: `translateY(${(1 - enter) * 36 * s}px)`, textAlign: 'start', maxWidth: tall ? 850 * s : 1450 * s }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 22 * s, fontSize: (tall ? 48 : 44) * s, fontWeight: 700, color: c.brand.mutedColor }}>
          {c.brand.logo ? <Img src={staticFile(c.brand.logo)} style={{ width: 110 * s, height: 64 * s, objectFit: 'contain' }} /> : null}
          <span style={{ overflowWrap: 'anywhere' }}>{c.product.name}</span>
        </div>
        <div style={{ width: 90 * s, height: 8 * s, background: c.brand.accent, borderRadius: 8 }} />
        <div style={{ display: 'flex', flexDirection: tall ? 'column' : 'row', alignItems: 'center', gap: 56 * s }}>
          <div style={{ flex: 1, minWidth: 0, width: '100%' }}>
            <h1 style={{ margin: 0, fontSize: headline, lineHeight: 1.08, letterSpacing: '-0.045em', fontWeight: 800, overflowWrap: 'anywhere' }}>{beat.headline}</h1>
            {beat.detail ? <p style={{ fontSize: body, lineHeight: 1.32, margin: `${32 * s}px 0 0`, color: c.brand.mutedColor, overflowWrap: 'anywhere' }}>{beat.detail}</p> : null}
          </div>
          {beat.image ? <Img src={staticFile(beat.image)} style={{ width: tall ? '100%' : 600 * s, maxHeight: (tall ? 400 : 550) * s, objectFit: 'contain', borderRadius: 20 * s, border: `1px solid ${lineColor}` }} /> : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const ProductFilm: React.FC<{ config: ProductConfig }> = ({ config: raw }) => {
  const config = parseProduct(raw);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const beats = buildBeats(config, fps);
  const total = beats.reduce((n, b) => n + b.frames, 0);
  const progress = interpolate(frame, [0, total - 1], [0, 1], { ...clamp, easing: Easing.linear });
  return (
    <AbsoluteFill lang={config.video.locale} dir={config.video.direction} style={{ background: config.brand.background, color: config.brand.textColor, fontFamily: config.brand.fontFamily }}>
      {beats.map((beat) => <Sequence key={beat.id} from={beat.start} durationInFrames={beat.frames}><Beat config={config} beat={beat} /></Sequence>)}
      <div style={{ position: 'absolute', top: 0, insetInlineStart: 0, width: `${progress * 100}%`, height: 5, background: config.brand.accent }} />
    </AbsoluteFill>
  );
};
