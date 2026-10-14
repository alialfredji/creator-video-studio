import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr } from '../../lib/asmr';
import { FullStop } from '../KitScene';
import { kitTheme } from '../theme';
import { ms } from '../../theme';
import { GraphicProps } from '../../films/talk/lib';
import { PANEL, Panel, clamp } from './Panel';

/**
 * Pair: A, then B. The first line lands at the beat's start; on `on` it fades
 * to grey and moves up, and the second lands big in ink with the accent full
 * stop. For "one thing … but the thing that matters" sentences.
 */
export const Pair: React.FC<GraphicProps & { a: string; b: string; on: string }> = ({ at, a, b, on }) => {
  const theme = kitTheme('light');
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = at(on);
  const size = Math.min(132, PANEL.width / (Math.max(a.length, b.length) * 0.54 + 0.4));
  const aIn = spring({ frame: frame - 2, fps, config: { damping: 200, mass: 0.6, stiffness: 140 }, durationInFrames: 14 });
  const turn = spring({ frame: frame - t, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const bIn = spring({ frame: frame - t - 2, fps, config: { damping: 200, mass: 0.6, stiffness: 140 }, durationInFrames: 14 });
  const stop = b.endsWith('.');
  return (
    <Panel
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={2} volume={0.22} />
          <Sfx src={asmr.swish} at={t} volume={0.26} />
          <Sfx src={asmr.pop(4)} at={t + 10} volume={0.45} />
        </>
      }
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: interpolate(turn, [0, 1], [PANEL.height / 2 - size * 0.6, PANEL.height / 2 - size * 1.35], clamp),
          textAlign: 'center',
          fontSize: size * interpolate(turn, [0, 1], [1, 0.62], clamp),
          fontWeight: 700,
          letterSpacing: '-0.045em',
          lineHeight: 1.1,
          color: turn > 0.5 ? ms.grey : ms.ink,
          opacity: aIn,
          translate: `0 ${(1 - aIn) * 40}px`,
          whiteSpace: 'pre',
        }}
      >
        {a}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: PANEL.height / 2 - size * 0.4, display: 'flex', justifyContent: 'center', alignItems: 'baseline', fontSize: size, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.1, color: ms.ink, opacity: bIn, translate: `0 ${(1 - bIn) * 50}px`, whiteSpace: 'pre' }}>
        {stop ? b.slice(0, -1) : b}
        {stop ? <FullStop theme={theme} typeSize={size} /> : null}
      </div>
    </Panel>
  );
};
