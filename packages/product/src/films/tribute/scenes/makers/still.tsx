import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
import { H, W } from '../../look';

/**
 * Full-bleed cinematic stills with one grade and a camera.
 *
 * The grade (cut 2: "deep blacks, a little contrast, cool shadows") is an SVG transfer curve: a filmic
 * S-curve with the toe at true black, the blue channel lifted a touch in the lows (cool shadows) and the
 * red a touch in the highs (neutral-warm highlights), after a slight desaturation. Its numbers are the
 * curve at inputs 0, 1/8 … 1. Plus a soft vignette. Render <GradeDefs /> once per scene.
 */
export const GRADE_ID = 'creators-grade';
const R = '0 0.058 0.172 0.326 0.494 0.662 0.808 0.918 0.986';
const G = '0 0.066 0.186 0.336 0.5 0.661 0.8 0.908 0.976';
const B = '0.012 0.086 0.208 0.352 0.505 0.655 0.789 0.893 0.962';

export const GradeDefs: React.FC = () => (
  <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden>
    <defs>
      <filter id={GRADE_ID} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
        <feColorMatrix type="saturate" values="0.9" />
        <feComponentTransfer>
          <feFuncR type="table" tableValues={R} />
          <feFuncG type="table" tableValues={G} />
          <feFuncB type="table" tableValues={B} />
        </feComponentTransfer>
      </filter>
    </defs>
  </svg>
);

/** The stills are 2752×1536; cover-fit at 1920×1080 is this scale (height-bound). */
export const IW = 2752;
export const IH = 1536;
export const COVER = Math.max(W / IW, H / IH);

/**
 * The camera on a still: zoom `k` over cover-fit (1 = cover), keeping image point (fx, fy) at screen point
 * (sx, sy), turned `rot` degrees about it. The framing is clamped so the picture always covers the frame.
 */
export type Cam = { k: number; fx: number; fy: number; sx: number; sy: number; rot?: number };
/** Image px to keep out of frame at each side (the paint still has black bars at its sides). */
export type Crop = { l?: number; r?: number; t?: number; b?: number };

/** Where image point (x, y) lands on screen under `cam` (rotation ignored: it is kept under a degree). */
export const toScreen = (cam: Cam, x: number, y: number, crop: Crop = {}) => {
  const { tx, ty, s } = place(cam, crop);
  return { x: tx + x * s, y: ty + y * s, s };
};

const place = (cam: Cam, crop: Crop = {}) => {
  const s = COVER * cam.k;
  const l = (crop.l ?? 0) * s;
  const r = (IW - (crop.r ?? 0)) * s;
  const t = (crop.t ?? 0) * s;
  const b = (IH - (crop.b ?? 0)) * s;
  // A turned picture needs a little more cover at its corners: keep 1.5% in hand per degree.
  const m = Math.abs(cam.rot ?? 0) * 0.015 * Math.max(r - l, b - t);
  const tx = Math.min(-l - m, Math.max(W - r + m, cam.sx - cam.fx * s));
  const ty = Math.min(-t - m, Math.max(H - b + m, cam.sy - cam.fy * s));
  return { tx, ty, s };
};

export const Still: React.FC<{
  src: string;
  cam: Cam;
  crop?: Crop;
  /** Exposure and contrast before the grade (1 = as shot): the bright stills come down to sit with the dark ones. */
  exposure?: number;
  contrast?: number;
  vignette?: number;
  /** Things laid out in image px that ride with the picture (the phone's screen). */
  children?: React.ReactNode;
}> = ({ src, cam, crop, exposure = 1, contrast = 1, vignette = 0.5, children }) => {
  const { tx, ty, s } = place(cam, crop);
  const rot = cam.rot ?? 0;
  const ox = (cam.sx - tx) / s;
  const oy = (cam.sy - ty) / s;
  return (
    <AbsoluteFill
      style={{
        overflow: 'hidden',
        filter: `${exposure !== 1 ? `brightness(${exposure}) ` : ''}${contrast !== 1 ? `contrast(${contrast}) ` : ''}url(#${GRADE_ID})`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: IW,
          height: IH,
          transformOrigin: '0 0',
          transform: `translate(${tx}px, ${ty}px) scale(${s})${rot ? ` translate(${ox}px, ${oy}px) rotate(${rot}deg) translate(${-ox}px, ${-oy}px)` : ''}`,
        }}
      >
        <Img src={src} style={{ position: 'absolute', inset: 0, width: IW, height: IH, display: 'block' }} />
        {children}
      </div>
      {vignette > 0 ? (
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,${vignette}) 100%)` }} />
      ) : null}
    </AbsoluteFill>
  );
};

/** A soft dark pool behind type: an ellipse of radii (rx, ry) at (x, y), `a` black at its heart. */
export const Shade: React.FC<{ x: number; y: number; rx: number; ry: number; a?: number }> = ({ x, y, rx, ry, a = 0.66 }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse ${rx}px ${ry}px at ${x}px ${y}px, rgba(0,0,0,${a}) 0%, rgba(0,0,0,${(a * 0.82).toFixed(3)}) 40%, rgba(0,0,0,${(a * 0.35).toFixed(3)}) 72%, rgba(0,0,0,0) 100%)`,
    }}
  />
);
