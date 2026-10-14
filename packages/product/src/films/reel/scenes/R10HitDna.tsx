import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../../../lib/Scene';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { Helix, type Pt } from '../../../lib/Helix';
import { hitDna } from '../../../data/memory';
import { font, ms } from '../../../theme';
import { SAFE } from '../layout';

/**
 * REEL 10 — What wins, vertically: the Hit DNA strand across the top of the
 * frame (a graphic, so it may run into the top band), the headline under it,
 * centred in the safe area. Same length as the film (S10HitDna).
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const FROM: Pt = { x: -60, y: 560 };
const TO: Pt = { x: 1140, y: 330 };

export const R10HitDna: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const kicker = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const title = spring({ frame: frame - 1, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const sub = spring({ frame: frame - 5, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const reveal = interpolate(frame, [0, 20], [0.15, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });

  return (
    <Scene
      blur={0}
      tone={ms.ice}
      sfx={
        <>
          <Sfx src={asmr.swishLong} at={0} volume={0.4} />
          <Sfx src={asmr.pop(3)} at={6} volume={0.5} />
        </>
      }
    >
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 24% at 50% 23%, ${ms.logo.c}18 0%, ${ms.logo.c}00 70%)` }} />
      <Helix from={FROM} to={TO} radius={96} turns={2.4} thickness={38} phase={frame * 0.05} reveal={reveal} />

      <div style={{ position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: 720, textAlign: 'center', fontFamily: font.sans }}>
        <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: '0.14em', color: ms.logo.c, opacity: kicker }}>
          HIT DNA <span style={{ color: ms.grey }}>· INSTAGRAM</span>
        </div>
        <div style={{ fontSize: 108, fontWeight: 700, letterSpacing: '-0.05em', lineHeight: 0.98, color: ms.ink, marginTop: 22, opacity: title, translate: `0px ${(1 - title) * 24}px` }}>
          What your hits have in common
        </div>
        <div style={{ fontSize: 54, fontWeight: 600, letterSpacing: '-0.03em', color: ms.ink2, marginTop: 34, opacity: sub, translate: `0px ${(1 - sub) * 16}px` }}>
          {hitDna.hits} hits. Three patterns.
        </div>
      </div>
    </Scene>
  );
};
