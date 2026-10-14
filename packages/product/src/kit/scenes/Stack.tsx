import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr } from '../../lib/asmr';
import { clamp, FullStop, heroType, KitProps, KitScene, splitWord } from '../KitScene';
import { fitHero, kitTheme, useStage } from '../theme';

/**
 * Stack — type. The launch film's kinetic stack (S05cAnalyzing) as a kit
 * scene: the word duplicates fast, each copy bigger and bolder, pushing the
 * older ones up; they blow away and the last lands at weight 900. Use it for
 * any "it's done" or "it knows you" payoff word.
 */
export const STACK_LEN = 42;

const COPIES = [
  { k: 0.256, weight: 400 },
  { k: 0.368, weight: 500 },
  { k: 0.512, weight: 600 },
  { k: 0.688, weight: 700 },
  { k: 1, weight: 900 },
];
const LAST = COPIES.length - 1;
const spawnAt = (i: number) => 1 + i * 3;
const CLEAR = 20;

export const Stack: React.FC<KitProps> = ({ text = 'Type.', theme: name }) => {
  const theme = kitTheme(name);
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const stage = useStage();
  const { word, stop } = splitWord(text);
  // The last copy is heavier (900) and 25% bigger than a hero word; fit it with room.
  const big = fitHero(text, stage.hero * 1.25, stage.safeW * 0.92);
  const lineH = (i: number) => COPIES[i].k * big * 1.06;
  const inP = COPIES.map((_, i) => spring({ frame: frame - spawnAt(i), fps, config: { damping: 14, mass: 0.4, stiffness: 220 }, durationInFrames: 9 }));
  const pushAbove = (i: number) => COPIES.reduce((y, _, j) => (j > i ? y + lineH(j) * Math.min(1, inP[j]) : y), 0);
  const clear = interpolate(frame, [CLEAR, CLEAR + 6], [0, 1], { ...clamp, easing: (t) => t * t });
  const settle = spring({ frame: frame - CLEAR, fps, config: { damping: 12, mass: 0.5, stiffness: 180 }, durationInFrames: 12 });
  const breathe = interpolate(frame, [CLEAR, Math.max(CLEAR + 1, durationInFrames)], [1, 1.03], clamp);

  return (
    <KitScene
      theme={theme}
      blur={6}
      sfx={
        <>
          {COPIES.map((_, i) => (
            <Sfx key={i} src={asmr.key(i)} at={spawnAt(i)} volume={0.35} />
          ))}
          <Sfx src={asmr.swishSoft} at={CLEAR} volume={0.3} />
          <Sfx src={asmr.pop(3)} at={CLEAR + 2} volume={0.4} />
        </>
      }
    >
      <AbsoluteFill>
        {COPIES.map((c, i) => {
          if (frame < spawnAt(i)) return null;
          const final = i === LAST;
          const p = inP[i];
          const y = -pushAbove(i) - (final ? 0 : clear * 320 * stage.k);
          const opacity = Math.min(1, p * 1.6) * (final ? 1 : 1 - clear);
          const scale = final ? (0.7 + 0.3 * p) * (frame >= CLEAR ? 0.94 + 0.06 * settle : 1) * breathe : 0.8 + 0.2 * p;
          const size = c.k * big;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: stage.cy - lineH(i) / 2 + y,
                height: lineH(i),
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                opacity,
                scale: String(scale),
                transformOrigin: `${stage.cx}px 50%`,
                filter: !final && clear > 0 ? `blur(${clear * 8}px)` : undefined,
              }}
            >
              <div
                style={{
                  ...heroType(theme, size),
                  fontWeight: c.weight,
                  color: final ? theme.ink : theme.age[Math.min(theme.age.length - 1, LAST - i)],
                  display: 'flex',
                  alignItems: 'baseline',
                  translate: `${stage.cx - stage.width / 2}px 0`,
                }}
              >
                {word}
                {stop ? final ? <FullStop theme={theme} typeSize={size} /> : '.' : null}
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    </KitScene>
  );
};
