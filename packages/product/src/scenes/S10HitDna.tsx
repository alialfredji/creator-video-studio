import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { readFrames } from '../lib/read';
import { Helix, type Pt } from '../lib/Helix';
import { hitDna } from '../data/memory';
import { font, ms } from '../theme';

/**
 * SCENE 10 — What wins: his Hit DNA, in the product's own strand language.
 * Phone-first, this frame is only the strand and one big line; the three
 * patterns, with the posts that proved them, get their own frame (S10b).
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const TITLE = 'What your hits have in common';
const SUB = `${hitDna.hits} hits. Three patterns.`;
/** The title is legible from about frame 18; then both lines' reading time. */
/** 70% of the reading time (Mustafa, 2026-09-25: "can also be like 30% shorter"). */
export const DNA_LEN = 8 + Math.round(readFrames(`${TITLE} ${SUB}`) * 0.7);

const FROM: Pt = { x: 1520, y: -20 };
const TO: Pt = { x: 1300, y: 1100 };

export const S10HitDna: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const kicker = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const title = spring({ frame: frame - 1, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const sub = spring({ frame: frame - 5, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const reveal = interpolate(frame, [0, 22], [0.15, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });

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
      {/* The product shots' restrained blue glow, behind the strand */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 30% 60% at 74% 50%, ${ms.logo.c}18 0%, ${ms.logo.c}00 70%)` }} />

      <Helix from={FROM} to={TO} radius={120} turns={2.1} thickness={46} phase={frame * 0.05} reveal={reveal} />

      <div style={{ position: 'absolute', left: 160, top: 0, bottom: 0, width: 960, display: 'flex', flexDirection: 'column', justifyContent: 'center', fontFamily: font.sans }}>
        <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: '0.14em', color: ms.logo.c, opacity: kicker }}>
          HIT DNA <span style={{ color: ms.grey }}>· INSTAGRAM</span>
        </div>
        <div style={{ fontSize: 118, fontWeight: 700, letterSpacing: '-0.05em', lineHeight: 0.98, color: ms.ink, marginTop: 24, opacity: title, translate: `0px ${(1 - title) * 24}px` }}>
          {TITLE}
        </div>
        <div style={{ fontSize: 56, fontWeight: 600, letterSpacing: '-0.03em', color: ms.ink2, marginTop: 40, opacity: sub, translate: `0px ${(1 - sub) * 16}px` }}>
          {SUB}
        </div>
      </div>
    </Scene>
  );
};
