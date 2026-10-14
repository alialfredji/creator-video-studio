import React from 'react';
import { AbsoluteFill } from 'remotion';
import { ms } from './theme';

/**
 * The ground every scene sits on: a soft radial lift in the middle falling off
 * to the edges, with a faint crosshair grid. The grid is what stops a
 * near-white frame reading as empty — it gives the eye a surface, so type and
 * UI feel placed on something rather than floating in nothing.
 */
export const Backdrop: React.FC<{ tone?: string; vignette?: boolean }> = ({
  tone = ms.ground,
  vignette = true,
}) => {
  const spacing = 96;
  const arm = 7;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: tone,
        // Deliberately wide and low-contrast. A tighter falloff draws a visible oval
        // and bands once h264 quantises it — the ground should read as flat.
        // The centre IS the tone — a fixed lighter centre reads as a darker blob
        // once the tone is white. Only the edges fall off.
        backgroundImage: vignette
          ? `radial-gradient(ellipse 130% 110% at 50% 45%, ${tone} 0%, ${tone} 45%, ${ms.groundEdge} 100%)`
          : undefined,
      }}
    >
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <pattern
            id="crosshair"
            width={spacing}
            height={spacing}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M ${spacing / 2 - arm} ${spacing / 2} H ${spacing / 2 + arm} M ${spacing / 2} ${spacing / 2 - arm} V ${spacing / 2 + arm}`}
              stroke={ms.ink}
              strokeOpacity={0.07}
              strokeWidth={1.25}
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#crosshair)" />
      </svg>
    </AbsoluteFill>
  );
};
