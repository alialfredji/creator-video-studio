import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr } from '../../lib/asmr';
import { clamp, KitDot, KitProps, KitScene, splitWord, STOP, WordRow } from '../KitScene';
import { fitHero, kitTheme, useStage } from '../theme';

/**
 * Drop — physics. The full stop drops in as a ball and bounces on the word's
 * baseline: real parabolas, each bounce 30% of the last, squash on impact,
 * stretch with speed, a contact shadow. It shrinks with every bounce until it
 * is the full stop. The letters kick up from the first impact, rippling out
 * from the dot, and hop on the smaller ones. Opens 5 frames into the drop so
 * frame 0 already holds the ball.
 */
export const DROP_LEN = 52;

const FALL = 13;
const KEEP = 0.3;
const LEAD = 5;
const BOUNCES = [1, 2, 3].map((k) => ({ share: KEEP ** k, t: 2 * FALL * Math.sqrt(KEEP ** k) }));
const IMPACTS = BOUNCES.reduce<number[]>((acc, b) => [...acc, acc[acc.length - 1] + b.t], [FALL]);

const heightAt = (f: number, drop: number) => {
  if (f < FALL) return drop * (1 - Math.max(0, f / FALL) ** 2);
  let t = f - FALL;
  for (const b of BOUNCES) {
    if (t < b.t) {
      const u = t / b.t;
      return 4 * drop * b.share * u * (1 - u);
    }
    t -= b.t;
  }
  return 0;
};

const squashAt = (f: number) => IMPACTS.reduce((s, at, j) => (f >= at ? s + 0.42 * 0.55 ** j * Math.exp(-(f - at) / 1.8) : s), 0);

export const Drop: React.FC<KitProps> = ({ text = 'Physics.', theme: name }) => {
  const theme = kitTheme(name);
  const frame = useCurrentFrame() + LEAD;
  const { fps } = useVideoConfig();
  const stage = useStage();
  const { word } = splitWord(text);
  const size = fitHero(text, stage.hero, stage.safeW);
  const top = stage.cy - size * 0.55;
  // From above the frame to the baseline (about 0.8 em below the line's top).
  const drop = (top + size * 0.8) * 0.95;
  const n = word.length;

  const h = heightAt(frame, drop);
  const speed = Math.min(1, Math.abs(h - heightAt(frame - 1, drop)) / (drop * 0.15));
  const squash = squashAt(frame);
  const grow = interpolate(frame, [0, ...IMPACTS], [3.4, 3.4, 2.1, 1.4, 1], clamp);
  const sx = grow * (1 + squash - 0.14 * speed);
  const sy = grow * (1 - squash + 0.28 * speed);
  const stop = size * STOP;
  const near = 1 - Math.min(1, h / (drop * 0.6));

  return (
    <KitScene
      theme={theme}
      blur={6}
      sfx={IMPACTS.map((at, j) => (
        <Sfx key={j} src={asmr.pop(1 + j)} at={Math.max(0, Math.round(at) - LEAD)} volume={0.55 * 0.6 ** j} />
      ))}
    >
      <AbsoluteFill style={{ alignItems: 'center' }}>
        <div style={{ position: 'absolute', top, left: stage.cx, translate: '-50% 0' }}>
          <WordRow theme={theme} size={size}>
            {[...word].map((ch, i) => {
              const fromDot = n - 1 - i;
              const p = spring({ frame: frame - IMPACTS[0] - fromDot * 1.5, fps, config: { damping: 11, mass: 0.5, stiffness: 210 }, durationInFrames: 20 });
              const hop = IMPACTS.slice(1).reduce((y, at, j) => {
                const t = frame - at - fromDot * 1.2;
                return t >= 0 && t < 9 ? y + [0.17, 0.07, 0.03][j] * size * Math.sin((Math.PI * t) / 9) : y;
              }, 0);
              return (
                <span
                  key={i}
                  style={{
                    display: 'inline-block',
                    opacity: Math.min(1, p * 2),
                    translate: `0px ${(1 - p) * 0.55 * size - hop}px`,
                    scale: `${0.7 + 0.3 * p} ${0.6 + 0.4 * p}`,
                    transformOrigin: '50% 100%',
                  }}
                >
                  {ch}
                </span>
              );
            })}
            <div style={{ position: 'relative', width: stop, height: stop, marginLeft: stop * 0.3 }}>
              <div
                style={{
                  position: 'absolute',
                  left: stop / 2 - stop * grow * 0.6,
                  width: stop * grow * 1.2,
                  top: stop - 6,
                  height: 12,
                  borderRadius: '50%',
                  background: theme.name === 'light' ? theme.ink : '#000',
                  opacity: (theme.name === 'light' ? 0.16 : 0.35) * near * (frame < IMPACTS[3] + 4 ? 1 : 0.4),
                  scale: String(0.5 + 0.5 * near),
                  filter: 'blur(6px)',
                }}
              />
              <KitDot
                theme={theme}
                size={stop}
                style={{ position: 'absolute', left: 0, top: 0, translate: `0px ${-h}px`, scale: `${sx} ${sy}`, transformOrigin: '50% 100%' }}
              />
            </div>
          </WordRow>
        </div>
      </AbsoluteFill>
    </KitScene>
  );
};
