import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { LogoMark } from '../lib/Logo';
import { RiseText } from '../lib/RiseText';
import { font, ms } from '../theme';

/**
 * SCENE 2 — Meet Mysocial. The film opens here (the old scene 1 was cut), so
 * "Meet" is already on frame 0 — the preview image; then the mark assembles
 * dot by dot and the name rises.
 */
export const S02Reveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dot = (at: number) =>
    spring({ frame: frame - at, fps, config: { damping: 12, mass: 0.5, stiffness: 180 }, durationInFrames: 18 });

  return (
    <Scene
      tone={ms.white}
      vignette={false}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.55} />
          {/* one bubble per dot, climbing in pitch as the mark assembles */}
          {[2, 5, 8].map((at, i) => (
            <Sfx key={at} src={asmr.pop(1 + i)} at={at} volume={0.7} />
          ))}
          {/* the name rising, letter by letter, as the lightest ticks */}
          {Array.from({ length: 8 }, (_, k) => (
            <Sfx key={`t${k}`} src={asmr.tick(k)} at={Math.round(7 + k * 1.4)} volume={0.35} />
          ))}
        </>
      }
    >
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          fontFamily: font.sans,
          scale: String(interpolate(frame, [0, 45], [1, 1.03])),
        }}
      >
        <div
          style={{
            fontSize: 58,
            fontWeight: 500,
            color: ms.grey,
            marginBottom: 34,
            opacity: 1,
          }}
        >
          Meet
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 56 }}>
          <LogoMark size={214} pop={[dot(2), dot(5), dot(8)]} />
          <RiseText
            text="Mysocial"
            start={7}
            style={{ fontSize: 250, fontWeight: 700, letterSpacing: '-0.045em', color: ms.ink }}
          />
        </div>
      </AbsoluteFill>
    </Scene>
  );
};
