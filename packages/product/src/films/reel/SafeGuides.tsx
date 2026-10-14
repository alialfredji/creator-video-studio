import React from 'react';
import { AbsoluteFill } from 'remotion';
import { RAIL, REEL, SAFE } from './layout';

/**
 * The platform overlay zones, drawn over the reel for checking stills: red
 * where the app's own UI sits, with the safe box outlined. Only the
 * MySocialReel-SafeCheck composition shows it; the real render never does.
 */
export const SafeGuides: React.FC = () => {
  const band = 'rgba(255, 45, 85, 0.22)';
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: SAFE.top, background: band }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: SAFE.bottom, bottom: 0, background: band }} />
      <div style={{ position: 'absolute', left: 0, width: SAFE.left, top: SAFE.top, height: SAFE.bottom - SAFE.top, background: band }} />
      <div style={{ position: 'absolute', left: SAFE.right, right: 0, top: SAFE.top, height: SAFE.bottom - SAFE.top, background: band }} />
      {/* the like/comment/share rail: long lines stay left of it */}
      <div style={{ position: 'absolute', left: RAIL.x, width: SAFE.right - RAIL.x, top: RAIL.top, height: SAFE.bottom - RAIL.top, background: 'rgba(255, 149, 0, 0.3)' }} />
      <div
        style={{
          position: 'absolute',
          left: SAFE.left,
          top: SAFE.top,
          width: SAFE.right - SAFE.left,
          height: SAFE.bottom - SAFE.top,
          outline: '3px dashed rgba(255, 45, 85, 0.9)',
        }}
      />
      <div style={{ position: 'absolute', left: 24, top: REEL.height - 60, fontSize: 28, fontFamily: 'Arial', color: '#ff2d55' }}>safe area check</div>
    </AbsoluteFill>
  );
};
