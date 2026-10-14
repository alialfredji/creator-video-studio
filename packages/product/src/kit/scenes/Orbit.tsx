import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr, whoosh } from '../../lib/asmr';
import { clamp, KitDot, KitProps, KitScene, splitWord, STOP, WordRow } from '../KitScene';
import { fitHero, kitTheme, useStage } from '../theme';

/**
 * Orbit — the mark's three dots circle the word on tilted 3D orbits, passing
 * in front of and behind it (smaller and dimmer behind, sorted by depth),
 * speeding up as their orbits tighten, then collapse into one and land as the
 * word's full stop with a pop.
 */
export const ORBIT_LEN = 58;

const LAND = 36;

export const Orbit: React.FC<KitProps> = ({ text = 'Orbit.', theme: name }) => {
  const theme = kitTheme(name);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stage = useStage();
  const { word, stop } = splitWord(text);
  const size = fitHero(text, stage.hero, stage.safeW);
  const stopD = size * STOP;
  const wordIn = spring({ frame: frame - 2, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const land = spring({ frame: frame - LAND, fps, config: { damping: 11, mass: 0.45, stiffness: 200 }, durationInFrames: 16 });
  // Orbits tighten toward the landing: angle accelerates, radius shrinks.
  const t = interpolate(frame, [0, LAND], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const radius = interpolate(t, [0, 1], [stage.safeW * 0.58, 0]);
  // The word is right-anchored at endX, so the landing spot is exact; only
  // the centring of word + stop uses a width estimate.
  const endX = stage.cx + (word.length * size * 0.56 - stopD * 1.3) / 2;
  const target = { x: endX + stopD * 0.8, y: stage.cy + size * 0.32 - stopD / 2 };

  const dots = [0, 1, 2].map((i) => {
    const a = (i * 2 * Math.PI) / 3 + t * 5.5 * Math.PI;
    const tilt = [-0.28, 0.2, 0.05][i];
    const z = Math.sin(a);
    const ox = Math.cos(a) * radius;
    const oy = Math.sin(a) * radius * 0.34 + Math.cos(a) * radius * tilt;
    const pull = Math.min(1, t * t);
    return {
      i,
      z,
      x: stage.cx + ox + (target.x - stage.cx) * pull,
      y: stage.cy + oy + (target.y - stage.cy) * pull,
      scale: (1 + 0.35 * z) * interpolate(t, [0, 1], [2.4, 1]),
      opacity: 0.55 + 0.45 * (z + 1) / 2,
    };
  });
  const landed = frame >= LAND;
  const behind = dots.filter((d) => d.z < 0);
  const front = dots.filter((d) => d.z >= 0);
  const dotEl = (d: (typeof dots)[number]) => (
    <KitDot
      key={d.i}
      theme={theme}
      size={stopD}
      style={{ position: 'absolute', left: d.x - stopD / 2, top: d.y - stopD / 2, scale: String(d.scale), opacity: d.opacity }}
    />
  );

  return (
    <KitScene
      theme={theme}
      blur={6}
      sfx={
        <>
          <Sfx src={whoosh.air.src} at={Math.max(0, 22 - Math.round(whoosh.air.peak * 30))} volume={0.4} />
          {[8, 16, 23, 28, 32].map((at, k) => (
            <Sfx key={k} src={asmr.tick(k)} at={at} volume={0.18} />
          ))}
          <Sfx src={asmr.pop(4)} at={LAND} volume={0.5} />
        </>
      }
    >
      <AbsoluteFill>
        {!landed ? behind.map(dotEl) : null}
        <div style={{ position: 'absolute', top: stage.cy - size * 0.55, right: stage.width - endX, translate: `0px ${(1 - wordIn) * 30}px`, opacity: wordIn }}>
          <WordRow theme={theme} size={size}>
            {word}
          </WordRow>
        </div>
        {!landed ? front.map(dotEl) : null}
        {landed && stop ? (
          <KitDot
            theme={theme}
            size={stopD}
            style={{ position: 'absolute', left: target.x - stopD / 2, top: target.y - stopD / 2, scale: String(1 + 0.6 * (1 - Math.min(1, land)) + (land > 1 ? land - 1 : 0)) }}
          />
        ) : null}
      </AbsoluteFill>
    </KitScene>
  );
};
