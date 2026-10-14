import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr } from '../../lib/asmr';
import { Check } from '../../lib/icons';
import { LogoMark } from '../../lib/Logo';
import { ms } from '../../theme';
import { GraphicProps } from '../../films/talk/lib';
import { PANEL, Panel, block, card, clamp, headline } from './Panel';

/**
 * Steps: a headline and rows in one card, each row sliding in and ticking its
 * check on the word that names it. `rows[i].on` is the phrase; the row lands
 * 6 frames before the word so the check lands on it.
 */
export const Steps: React.FC<GraphicProps & { title?: string; mark?: boolean; rows: Array<{ text: string; on: string }> }> = ({ at, title, mark, rows }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const times = rows.map((r) => at(r.on));
  const rowH = 118;
  const cardH = 40 + rows.length * rowH + 24;
  const { head: headTop, object: top } = block(cardH, Boolean(title));
  const head = spring({ frame: frame - 2, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  return (
    <Panel
      sfx={
        <>
          {title ? <Sfx src={asmr.swishSoft} at={2} volume={0.22} /> : null}
          {times.map((t, i) => (
            <React.Fragment key={i}>
              <Sfx src={asmr.pop(i)} at={t - 1} volume={0.38} />
              <Sfx src={asmr.tick(i)} at={t + 4} volume={0.3} />
            </React.Fragment>
          ))}
        </>
      }
    >
      {title ? (
        <div style={{ position: 'absolute', left: 0, right: 0, top: headTop, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, opacity: head, translate: `0 ${(1 - head) * 30}px` }}>
          {mark ? <LogoMark size={64} /> : null}
          <div style={headline}>{title}</div>
        </div>
      ) : null}
      <div style={{ position: 'absolute', left: 0, top, width: PANEL.width, height: cardH, ...card, padding: '20px 44px', boxSizing: 'border-box' }}>
        {rows.map((r, i) => {
          const t = times[i] - 6;
          const p = spring({ frame: frame - t, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
          const check = spring({ frame: frame - times[i] - 2, fps, config: { damping: 12, mass: 0.5, stiffness: 220 }, durationInFrames: 16 });
          const sep = i < rows.length - 1;
          return (
            <div key={i} style={{ height: rowH, display: 'flex', alignItems: 'center', gap: 30, borderBottom: sep ? `1px solid ${ms.line}` : 'none', opacity: p, translate: `${(1 - p) * -40}px 0` }}>
              <div style={{ width: 52, height: 52, borderRadius: '50%', border: `3px solid ${ms.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, position: 'relative' }}>
                <div style={{ position: 'absolute', inset: -3, scale: String(Math.min(1.08, check)), opacity: interpolate(check, [0, 0.2], [0, 1], clamp) }}>
                  <Check size={52} />
                </div>
              </div>
              <div style={{ fontSize: 56, fontWeight: 600, letterSpacing: '-0.03em', color: check > 0.2 ? ms.ink : ms.ink2 }}>{r.text}</div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
};
