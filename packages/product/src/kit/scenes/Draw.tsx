import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr } from '../../lib/asmr';
import { font, ms } from '../../theme';
import { clamp, KitDot, KitProps, KitScene, splitWord, STOP } from '../KitScene';
import { fitHero, kitTheme, useStage } from '../theme';

/**
 * Draw — the word's outline draws itself on (every glyph at once, like a pen
 * tracing), in the accent: the mark's gradient on light and night, white on
 * electric, glowing on night. Then the fill floods in, the stroke falls away,
 * and the full stop pops. SVG text with an animated dash offset.
 */
export const DRAW_LEN = 52;

const TRACE = [2, 26];
const FILL = [22, 32];
const DASH = 1800;

export const Draw: React.FC<KitProps> = ({ text = 'Draw.', theme: name }) => {
  const theme = kitTheme(name);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stage = useStage();
  const { word, stop } = splitWord(text);
  const size = fitHero(text, stage.hero * 1.1, stage.safeW);
  const trace = interpolate(frame, TRACE, [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const fill = interpolate(frame, FILL, [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const strokeOut = interpolate(frame, [FILL[1], FILL[1] + 8], [1, 0], clamp);
  const dotP = spring({ frame: frame - FILL[1] + 2, fps, config: { damping: 11, mass: 0.45, stiffness: 200 }, durationInFrames: 16 });
  const settle = interpolate(frame, [FILL[0], FILL[1] + 20], [0.97, 1], clamp);
  // The word is anchored at its END, so the full stop sits exactly after the
  // last glyph; only the centring of word + stop uses a width estimate.
  const stopD = size * STOP;
  const endX = stage.cx + (word.length * size * 0.56 + (stop ? stopD * 1.3 : 0)) / 2 - (stop ? stopD * 1.3 : 0);
  const gid = `kit-draw-${theme.name}`;
  const stroke = theme.name === 'electric' ? theme.accentInk : `url(#${gid})`;

  return (
    <KitScene
      theme={theme}
      sfx={
        <>
          <Sfx src={asmr.swishLong} at={TRACE[0]} volume={0.35} />
          <Sfx src={asmr.swishSoft} at={FILL[0]} volume={0.25} />
          {stop ? <Sfx src={asmr.pop(3)} at={FILL[1]} volume={0.45} /> : null}
        </>
      }
    >
      <AbsoluteFill style={{ scale: String(settle), transformOrigin: `${stage.cx}px ${stage.cy}px` }}>
        <svg width={stage.width} height={stage.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={ms.logo.a} />
              <stop offset="52%" stopColor={ms.logo.b} />
              <stop offset="100%" stopColor={ms.logo.c} />
            </linearGradient>
          </defs>
          <text
            x={endX}
            y={stage.cy + size * 0.32}
            textAnchor="end"
            fontFamily={font.sans}
            fontSize={size}
            fontWeight={700}
            letterSpacing="-0.045em"
            fill={theme.ink}
            fillOpacity={fill}
            stroke={stroke}
            strokeOpacity={strokeOut}
            strokeWidth={Math.max(3, size * (theme.name === 'light' ? 0.016 : 0.024))}
            strokeLinejoin="round"
            strokeDasharray={DASH}
            strokeDashoffset={DASH * (1 - trace)}
            style={{ filter: theme.name === 'night' ? `drop-shadow(0 0 ${size * 0.05}px rgba(61,155,249,${0.8 * strokeOut}))` : undefined }}
          >
            {word}
          </text>
        </svg>
        {stop ? (
          <KitDot
            theme={theme}
            size={stopD}
            style={{
              position: 'absolute',
              left: endX + stopD * 0.3,
              top: stage.cy + size * 0.32 - stopD,
              scale: String(dotP),
              opacity: Math.min(1, dotP * 2),
            }}
          />
        ) : null}
      </AbsoluteFill>
    </KitScene>
  );
};
