import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr } from '../../lib/asmr';
import { readFrames } from '../../lib/read';
import { font } from '../../theme';
import { clamp, FullStop, KitProps, KitScene } from '../KitScene';
import { kitTheme, useStage } from '../theme';

/**
 * Lines — an editorial headline. Each line (split on "\n") rises out of its
 * own mask, staggered, the last one landing its full stop; after its reading
 * time the lines leave upward through the same masks. Use `linesFrames(text)`
 * for the scene length: it budgets 70% of readFrames, the house rule for
 * short headlines (craft.md).
 */
const STAGGER = 5;
const RISE = 14;
const LEAVE = 9;

export const linesFrames = (text: string) => 4 + RISE + STAGGER * (text.split('\n').length - 1) + Math.ceil(readFrames(text.replace(/\n/g, ' ')) * 0.7) + LEAVE;

export const LINES_TEXT = 'Bring your AI.\nWe bring\nthe memory.';

export const Lines: React.FC<KitProps> = ({ text = LINES_TEXT, theme: name }) => {
  const theme = kitTheme(name);
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const stage = useStage();
  const lines = text.split('\n');
  const longest = Math.max(...lines.map((l) => l.length));
  const size = Math.min(150 * stage.k, stage.safeW / (longest * 0.54 + 0.4));
  const lh = size * 1.12;
  const leaveAt = durationInFrames - LEAVE;

  return (
    <KitScene
      theme={theme}
      blur={4}
      sfx={
        <>
          {lines.map((_, i) => (
            <Sfx key={i} src={asmr.swishSoft} at={4 + i * STAGGER} volume={0.22} />
          ))}
          <Sfx src={asmr.pop(2)} at={4 + (lines.length - 1) * STAGGER + 10} volume={0.4} />
          <Sfx src={asmr.swish} at={leaveAt} volume={0.3} />
        </>
      }
    >
      <AbsoluteFill>
        <div style={{ position: 'absolute', left: stage.cx, top: stage.cy - (lh * lines.length) / 2, translate: '-50% 0', fontFamily: font.sans }}>
          {lines.map((line, i) => {
            const p = spring({ frame: frame - 4 - i * STAGGER, fps, config: { damping: 200, mass: 0.6, stiffness: 140 }, durationInFrames: RISE });
            const out = interpolate(frame, [leaveAt + i * 1.5, leaveAt + i * 1.5 + 7], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
            const last = i === lines.length - 1;
            const stop = last && line.endsWith('.');
            return (
              <div key={i} style={{ height: lh, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    translate: `0 ${((1 - p) * 1 - out) * lh}px`,
                    rotate: `${(1 - p) * 4}deg`,
                    transformOrigin: '0% 100%',
                    fontSize: size,
                    fontWeight: 700,
                    letterSpacing: '-0.045em',
                    lineHeight: 1.12,
                    whiteSpace: 'pre',
                    color: theme.ink,
                  }}
                >
                  {stop ? line.slice(0, -1) : line}
                  {stop ? <FullStop theme={theme} typeSize={size} /> : null}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </KitScene>
  );
};
