import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../../../lib/Scene';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { LogoMark } from '../../../lib/Logo';
import { RiseText } from '../../../lib/RiseText';
import { font, ms } from '../../../theme';
import { SAFE_CY } from '../layout';

/** REEL 2 — Meet Mysocial, stacked: "Meet", the mark assembling, the name rising. Centred in the safe area. */
export const R02Reveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dot = (at: number) => spring({ frame: frame - at, fps, config: { damping: 12, mass: 0.5, stiffness: 180 }, durationInFrames: 18 });

  return (
    <Scene
      tone={ms.white}
      vignette={false}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.55} />
          {[2, 5, 8].map((at, i) => (
            <Sfx key={at} src={asmr.pop(1 + i)} at={at} volume={0.7} />
          ))}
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
          translate: `0px ${SAFE_CY - 960}px`,
          scale: String(interpolate(frame, [0, 45], [1, 1.03])),
        }}
      >
        <div style={{ fontSize: 60, fontWeight: 500, color: ms.grey, marginBottom: 40 }}>Meet</div>
        <LogoMark size={220} pop={[dot(2), dot(5), dot(8)]} />
        <RiseText text="Mysocial" start={7} style={{ fontSize: 186, fontWeight: 700, letterSpacing: '-0.045em', color: ms.ink, marginTop: 36 }} />
      </AbsoluteFill>
    </Scene>
  );
};
