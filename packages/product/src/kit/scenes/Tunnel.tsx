import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr, whoosh } from '../../lib/asmr';
import { clamp, FullStop, KitProps, KitScene, splitWord, WordRow } from '../KitScene';
import { fitHero, kitTheme, useStage } from '../theme';

/**
 * Tunnel — depth. The camera flies down a tunnel of frames, each turned 7°
 * from the last, on a speed ramp that brakes hard onto the word. Real CSS 3D:
 * flat planes in one perspective box; the camera is their z offset. Planes
 * blur as they pass the lens and fade in out of the distance. Opacity and
 * blur sit on each plane, never on a 3D group. Holds to the scene's end, so
 * a longer scene just holds longer.
 */
export const TUNNEL_LEN = 48;

const PLANES = 9;
const GAP = 430;
const ARRIVE = 32;
const LENS = 1000;
const END = PLANES * GAP;

export const Tunnel: React.FC<KitProps> = ({ text = 'Depth.', theme: name }) => {
  const theme = kitTheme(name);
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const stage = useStage();
  const { word, stop } = splitWord(text);
  const size = fitHero(text, stage.hero, stage.safeW);
  const cam =
    interpolate(frame, [0, ARRIVE], [0, END], { ...clamp, easing: Easing.bezier(0.55, 0, 0.12, 1) }) +
    interpolate(frame, [ARRIVE, Math.max(ARRIVE + 1, durationInFrames)], [0, 36], clamp);

  const plane = (z: number) => ({
    opacity: interpolate(z, [-3800, -2300, 250, 700], [0, 1, 1, 0], clamp),
    blur: interpolate(z, [0, 700], [0, 14], clamp),
  });
  const zWord = -END + cam;
  const pw = (stage.tall ? 800 : 1500) * stage.k;
  const ph = (stage.tall ? 1240 : 860) * stage.k;

  return (
    <KitScene
      theme={theme}
      blur={6}
      sfx={
        <>
          <Sfx src={whoosh.air.src} at={Math.max(0, 18 - Math.round(whoosh.air.peak * 30))} volume={0.55} />
          <Sfx src={asmr.thump} at={ARRIVE - 2} volume={0.35} />
        </>
      }
    >
      <AbsoluteFill style={{ perspective: LENS, perspectiveOrigin: `${stage.cx}px ${stage.cy}px` }}>
        {Array.from({ length: PLANES }, (_, i) => {
          const z = -i * GAP + cam;
          if (z > LENS - 40) return null;
          const { opacity, blur } = plane(z);
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: stage.cx - pw / 2,
                top: stage.cy - ph / 2,
                width: pw,
                height: ph,
                borderRadius: 72 * stage.k,
                border: `${5 * stage.k}px solid ${i === PLANES - 1 && theme.name === 'night' ? theme.accentInk : theme.line}`,
                opacity,
                transform: `translateZ(${z}px) rotateZ(${i * 7}deg)`,
                filter: blur > 0.2 ? `blur(${blur}px)` : undefined,
              }}
            />
          );
        })}
        <div
          style={{
            position: 'absolute',
            left: 0,
            width: '100%',
            top: stage.cy - size * 0.55,
            display: 'flex',
            justifyContent: 'center',
            opacity: plane(zWord).opacity,
            transform: `translateZ(${zWord}px) rotateZ(${interpolate(frame, [0, ARRIVE], [-24, 0], { ...clamp, easing: Easing.out(Easing.cubic) })}deg)`,
          }}
        >
          <WordRow theme={theme} size={size}>
            {word}
            {stop ? <FullStop theme={theme} typeSize={size} /> : null}
          </WordRow>
        </div>
      </AbsoluteFill>
    </KitScene>
  );
};
