import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr } from '../../lib/asmr';
import { FullStop } from '../KitScene';
import { kitTheme } from '../theme';
import { GraphicProps } from '../../films/talk/lib';
import { PANEL, Panel } from './Panel';

/**
 * Title: a headline for the beat, lines rising out of their own masks
 * (the kit's Lines, laid out for the panel). A line ending in "." lands the
 * accent full stop. Holds until the cut.
 */
const STAGGER = 5;
const RISE = 14;

export const Title: React.FC<GraphicProps & { text: string; size?: number }> = ({ text, size: wanted }) => {
  const theme = kitTheme('light');
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = text.split('\n');
  const longest = Math.max(...lines.map((l) => l.length));
  const size = Math.min(wanted ?? 150, PANEL.width / (longest * 0.54 + 0.4));
  const lh = size * 1.12;
  return (
    <Panel
      sfx={
        <>
          {lines.map((_, i) => <Sfx key={i} src={asmr.swishSoft} at={2 + i * STAGGER} volume={0.22} />)}
          <Sfx src={asmr.pop(2)} at={2 + (lines.length - 1) * STAGGER + 10} volume={0.4} />
        </>
      }
    >
      <div style={{ position: 'absolute', left: 0, right: 0, top: PANEL.height / 2 - (lh * lines.length) / 2 }}>
        {lines.map((line, i) => {
          const p = spring({ frame: frame - 2 - i * STAGGER, fps, config: { damping: 200, mass: 0.6, stiffness: 140 }, durationInFrames: RISE });
          const stop = i === lines.length - 1 && line.endsWith('.');
          return (
            <div key={i} style={{ height: lh, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  translate: `0 ${(1 - p) * lh}px`,
                  rotate: `${(1 - p) * 4}deg`,
                  transformOrigin: '0% 100%',
                  fontSize: size,
                  fontWeight: 700,
                  letterSpacing: '-0.045em',
                  lineHeight: 1.12,
                  whiteSpace: 'pre',
                }}
              >
                {stop ? line.slice(0, -1) : line}
                {stop ? <FullStop theme={theme} typeSize={size} /> : null}
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
};
