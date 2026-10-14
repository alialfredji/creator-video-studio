import React from 'react';
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr, whoosh } from '../../lib/asmr';
import { clamp, FullStop, KitProps, KitScene, splitWord, WordRow } from '../KitScene';
import { fitHero, kitTheme, useStage } from '../theme';

/**
 * Slam — speed. Speed ramping as the subject: the word slams in from the
 * right, drifts in near slow motion while it's read, then snaps out left into
 * the cut. It leans with its velocity, streaks behind it stretch with it, and
 * the full stop trails two frames behind with follow-through. The exit is
 * pinned to the scene's end, so a longer scene reads longer.
 */
export const SLAM_LEN = 44;

const IN = 6;

const STREAKS = Array.from({ length: 16 }, (_, k) => ({
  y: -0.29 + random(`sr-y-${k}`) * 0.58,
  x: random(`sr-x-${k}`),
  w: 3 + random(`sr-w-${k}`) * 5,
  depth: 0.4 + random(`sr-d-${k}`) * 0.9,
}));

export const Slam: React.FC<KitProps> = ({ text = 'Speed.', theme: name }) => {
  const theme = kitTheme(name);
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const stage = useStage();
  const { word, stop } = splitWord(text);
  const size = fitHero(text, stage.hero, stage.safeW);
  const out = durationInFrames - 8;
  const far = stage.width * 1.5;

  const xAt = (f: number) => {
    if (f < IN) return interpolate(f, [0, IN], [far, 70 * stage.k], { ...clamp, easing: Easing.out(Easing.exp) });
    if (f < out) return interpolate(f, [IN, out], [70 * stage.k, -40 * stage.k], clamp);
    return interpolate(f, [out, durationInFrames], [-40 * stage.k, -far * 1.1], { ...clamp, easing: Easing.in(Easing.exp) });
  };
  const x = xAt(frame);
  const v = (x - xAt(frame - 1)) / stage.k;
  const lean = interpolate(v, [-400, 0, 400], [16, 0, -16], clamp);
  const lag = xAt(frame - 2) - x;
  const span = stage.width + 600;

  return (
    <KitScene
      theme={theme}
      blur={8}
      sfx={
        <>
          <Sfx src={asmr.swish} at={0} volume={0.45} />
          <Sfx src={asmr.tap(2)} at={IN} volume={0.35} />
          <Sfx src={whoosh.fast.src} at={Math.max(0, durationInFrames - 1 - Math.round(whoosh.fast.peak * 30))} volume={0.5} />
        </>
      }
    >
      <svg width={stage.width} height={stage.height} style={{ position: 'absolute', inset: 0 }}>
        {STREAKS.map((s, k) => {
          const len = (14 + Math.abs(v) * 1.6 * s.depth) * stage.k;
          const sx = ((((s.x * stage.width + x * s.depth * 1.4) % span) + span) % span) - 300;
          return (
            <rect
              key={k}
              x={v < 0 ? sx : sx - len}
              y={stage.cy + s.y * stage.height}
              width={len}
              height={s.w * stage.k}
              rx={(s.w * stage.k) / 2}
              fill={theme.ink}
              fillOpacity={0.05 + 0.1 * s.depth}
            />
          );
        })}
      </svg>

      <AbsoluteFill>
        <div style={{ position: 'absolute', top: stage.cy - size * 0.55, left: stage.cx, translate: `calc(-50% + ${x}px) 0px`, transform: `skewX(${lean}deg)` }}>
          <WordRow theme={theme} size={size}>
            {word}
            {stop ? <FullStop theme={theme} typeSize={size} style={{ translate: `${lag}px 0px`, scale: `${1 + Math.min(1.2, Math.abs(lag) / (120 * stage.k))} 1` }} /> : null}
          </WordRow>
        </div>
      </AbsoluteFill>
    </KitScene>
  );
};
