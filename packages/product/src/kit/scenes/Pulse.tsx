import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr } from '../../lib/asmr';
import { FullStop, KitProps, KitScene, splitWord, WordRow } from '../KitScene';
import { fitHero, kitTheme, useStage } from '../theme';

/**
 * Pulse — rhythm. A field of dots pulses in rings from the subject on an
 * eight-frame beat. Letters drop in on a four-frame grid (every other one on
 * a ring) and the word nods on the last two beats. On night and electric the
 * ring crests take the accent colour.
 */
export const PULSE_LEN = 46;

const WAVES = [2, 10, 18, 26, 34];
const LAND = (i: number) => 2 + i * 4;
const GAP = 108;

const pulse = (frame: number, d: number, k: number) =>
  WAVES.reduce((s, at) => {
    if (frame < at) return s;
    const r = (frame - at) * 62 * k;
    return s + Math.exp(-((d - r) ** 2) / (2 * (46 * k) ** 2)) * Math.exp(-(frame - at) / 26);
  }, 0);

export const Pulse: React.FC<KitProps> = ({ text = 'Rhythm.', theme: name }) => {
  const theme = kitTheme(name);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stage = useStage();
  const { word, stop } = splitWord(text);
  const size = fitHero(text, stage.hero, stage.safeW);
  const gap = GAP * stage.k;
  const cols = Math.ceil(stage.width / gap / 2) * 2 + 2;
  const rows = Math.ceil(stage.height / gap / 2) * 2 + 2;
  const nod = WAVES.slice(-2).reduce((s, at) => (frame >= at ? s + 0.04 * Math.exp(-(frame - at) / 3) : s), 0);
  const letters = [...word, ...(stop ? ['.'] : [])];
  const crest = theme.name === 'light' ? theme.ink : theme.accentInk;

  return (
    <KitScene
      theme={theme}
      sfx={
        <>
          {WAVES.map((at, k) => (
            <Sfx key={`w${k}`} src={asmr.tap(k)} at={at} volume={0.32} />
          ))}
          {letters.map((_, i) => (i % 2 ? <Sfx key={`l${i}`} src={asmr.tick(i)} at={LAND(i)} volume={0.28} /> : null))}
        </>
      }
    >
      <svg width={stage.width} height={stage.height} style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => {
            const x = stage.cx + (c - cols / 2) * gap;
            const y = stage.cy + (r - rows / 2) * gap;
            const p = Math.min(1, pulse(frame, Math.hypot(x - stage.cx, y - stage.cy), stage.k));
            return <circle key={`${r}-${c}`} cx={x} cy={y} r={(4 + 10 * p) * stage.k} fill={p > 0.35 ? crest : theme.ink} fillOpacity={0.07 + 0.3 * p} />;
          }),
        )}
      </svg>

      <AbsoluteFill>
        <div style={{ position: 'absolute', top: stage.cy - size * 0.55, left: stage.cx, translate: '-50% 0', scale: String(1 + nod) }}>
          <WordRow theme={theme} size={size}>
            {letters.map((ch, i) => {
              const p = spring({ frame: frame - LAND(i), fps, config: { damping: 10, mass: 0.4, stiffness: 240 }, durationInFrames: 14 });
              const style: React.CSSProperties = {
                display: 'inline-block',
                opacity: Math.min(1, p * 3),
                translate: `0px ${(1 - p) * -0.45 * size}px`,
                scale: `${1 + (1 - p) * -0.15} ${1 + (1 - p) * 0.25}`,
                transformOrigin: '50% 100%',
              };
              return ch === '.' && i === letters.length - 1 && stop ? (
                <FullStop key={i} theme={theme} typeSize={size} style={style} />
              ) : (
                <span key={i} style={style}>
                  {ch}
                </span>
              );
            })}
          </WordRow>
        </div>
      </AbsoluteFill>
    </KitScene>
  );
};
