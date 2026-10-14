import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr } from '../../lib/asmr';
import { Check } from '../../lib/icons';
import { ms } from '../../theme';
import { GraphicProps } from '../../films/talk/lib';
import { PANEL, Panel, Ring, block, card, clamp, flyIn, headline } from './Panel';

/**
 * Chips: a headline and a stack of pills that fly in from depth, each on its
 * phrase with a rising pop and a ring; the stack sits in 3D so the pills
 * parallax against each other as the panel drifts.
 */
export const Chips: React.FC<GraphicProps & { title?: string; items: Array<{ text: string; on: string }> }> = ({ at, title, items }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const times = items.map((it) => at(it.on));
  const h = 120;
  const gap = 22;
  const { head: headTop, object: top } = block(items.length * h + (items.length - 1) * gap, Boolean(title));
  const head = spring({ frame: frame - 2, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  return (
    <Panel
      sfx={
        <>
          {title ? <Sfx src={asmr.swishSoft} at={2} volume={0.22} /> : null}
          {times.map((t, i) => <Sfx key={`s${i}`} src={asmr.swishSoft} at={t - 4} volume={0.18} />)}
          {times.map((t, i) => <Sfx key={i} src={asmr.pop(1 + i * 2)} at={t + 6} volume={0.42} />)}
          <Sfx src={asmr.chimeLow} at={times[times.length - 1] + 12} volume={0.28} />
        </>
      }
    >
      {title ? <div style={{ position: 'absolute', left: 0, right: 0, top: headTop, textAlign: 'center', opacity: head, translate: `0 ${(1 - head) * 30}px`, transform: 'translateZ(40px)', ...headline }}>{title}</div> : null}
      {items.map((it, i) => {
        const p = spring({ frame: frame - times[i], fps, config: { damping: 15, mass: 0.7, stiffness: 150 }, durationInFrames: 24 });
        return (
          <div key={i} style={{ position: 'absolute', left: 0, top: top + i * (h + gap), width: PANEL.width, height: h, transformStyle: 'preserve-3d', ...flyIn(p, 800, 30, i % 2 ? 10 : -10) }}>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                ...card,
                borderRadius: h / 2,
                display: 'flex',
                alignItems: 'center',
                gap: 28,
                padding: '0 34px',
                boxSizing: 'border-box',
                transform: `translateZ(${i * 30}px)`,
              }}
            >
              <div style={{ position: 'relative' }}>
                <Check size={56} />
                <Ring p={interpolate(frame, [times[i] + 6, times[i] + 22], [0, 1], clamp)} radius={28} />
              </div>
              <div style={{ fontSize: 58, fontWeight: 600, letterSpacing: '-0.03em', color: ms.ink, whiteSpace: 'nowrap' }}>{it.text}</div>
            </div>
          </div>
        );
      })}
    </Panel>
  );
};
