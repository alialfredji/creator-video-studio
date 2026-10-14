import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr } from '../../lib/asmr';
import { FullStop, KitProps, KitScene, splitWord, WordRow } from '../KitScene';
import { KitTheme, fitHero, kitTheme, useStage } from '../theme';

/**
 * Flip — a wall of tiles covers the frame and flips over in a diagonal wave
 * from the top-left, each tile turning on its own axis. The word is painted
 * across the tiles' backs, one slice per tile, so it assembles as the wave
 * passes and is seamless once the last tile lands. Real 3D (backface-hidden
 * faces), one perspective per tile.
 */
export const FLIP_LEN = 56;

const START = 3;
const STEP = 1.3; // frames between diagonals

const Word: React.FC<{ theme: KitTheme; word: string; stop: boolean; size: number; cx: number; cy: number }> = ({ theme, word, stop, size, cx, cy }) => (
  <div style={{ position: 'absolute', top: cy - size * 0.55, left: cx, translate: '-50% 0' }}>
    <WordRow theme={theme} size={size}>
      {word}
      {stop ? <FullStop theme={theme} typeSize={size} /> : null}
    </WordRow>
  </div>
);

export const Flip: React.FC<KitProps> = ({ text = 'Flip.', theme: name }) => {
  const theme = kitTheme(name);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stage = useStage();
  const { word, stop } = splitWord(text);
  const size = fitHero(text, stage.hero, stage.safeW);
  const cols = stage.tall ? 6 : 10;
  const rows = stage.tall ? 10 : 6;
  const tw = stage.width / cols;
  const th = stage.height / rows;
  const diagonals = cols + rows - 1;

  return (
    <KitScene
      theme={theme}
      sfx={Array.from({ length: diagonals }, (_, k) => (
        <Sfx key={k} src={asmr.tick(k)} at={Math.round(START + k * STEP + 5)} volume={0.14 + 0.1 * Math.sin((k / diagonals) * Math.PI)} />
      ))}
    >
      <AbsoluteFill>
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => {
            const p = spring({ frame: frame - START - (c + r) * STEP, fps, config: { damping: 15, mass: 0.6, stiffness: 150 }, durationInFrames: 16 });
            const dip = 1 - 0.12 * Math.sin(Math.min(1, p) * Math.PI);
            const face: React.CSSProperties = { position: 'absolute', inset: 0, backfaceVisibility: 'hidden', overflow: 'hidden' };
            return (
              <div key={`${r}-${c}`} style={{ position: 'absolute', left: c * tw, top: r * th, width: tw, height: th, perspective: 900 }}>
                <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateY(${p * 180}deg) scale(${dip})` }}>
                  <div
                    style={{
                      ...face,
                      background: theme.card,
                      border: `1px solid ${theme.line}`,
                      borderRadius: 18 * stage.k,
                      boxSizing: 'border-box',
                    }}
                  />
                  <div style={{ ...face, transform: 'rotateY(180deg)' }}>
                    <div style={{ position: 'absolute', left: -c * tw, top: -r * th, width: stage.width, height: stage.height }}>
                      <Word theme={theme} word={word} stop={stop} size={size} cx={stage.cx} cy={stage.cy} />
                    </div>
                  </div>
                </div>
              </div>
            );
          }),
        )}
      </AbsoluteFill>
    </KitScene>
  );
};
