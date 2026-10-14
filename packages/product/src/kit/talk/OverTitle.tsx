import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr } from '../../lib/asmr';
import { Dot } from '../../lib/Logo';
import { ms } from '../../theme';
import { GraphicProps } from '../../films/talk/lib';
import { PANEL, Panel, clamp } from './Panel';

/**
 * OverTitle: kinetic type over a full-frame or zoomed take, in white with a
 * deep shadow, in the top band. `text` rises line by line at the beat's start
 * (a line ending in "." lands the gradient full stop). With `then` and `on`,
 * the first text greys and lifts on that phrase and the second lands big:
 * "Which company" → "Who to talk to."
 */
const STAGGER = 5;
const RISE = 14;

const Line: React.FC<{ text: string; p: number; size: number; lh: number; dim?: number; shrink?: number }> = ({ text, p, size, lh, dim = 0, shrink = 1 }) => {
  const stop = text.endsWith('.');
  return (
    <div style={{ height: lh, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          translate: `0 ${(1 - p) * lh}px`,
          rotate: `${(1 - p) * 4}deg`,
          transformOrigin: '0% 100%',
          fontSize: size * shrink,
          fontWeight: 700,
          letterSpacing: '-0.045em',
          lineHeight: 1.12,
          whiteSpace: 'pre',
          color: ms.white,
          opacity: 1 - dim * 0.55,
          textShadow: '0 4px 14px rgba(0,0,0,0.6), 0 20px 60px rgba(0,0,0,0.4)',
        }}
      >
        {stop ? text.slice(0, -1) : text}
        {stop ? <Dot size={size * shrink * 0.2} style={{ marginLeft: size * 0.06, boxShadow: '0 4px 14px rgba(0,0,0,0.5)' }} /> : null}
      </div>
    </div>
  );
};

export const OverTitle: React.FC<GraphicProps & { text: string; then?: string; on?: string; size?: number }> = ({ at, text, then, on, size: wanted }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = text.split('\n');
  const thenLines = then ? then.split('\n') : [];
  const longest = Math.max(...[...lines, ...thenLines].map((l) => l.length));
  // The block must clear his head: over a zoomed take the head starts about 330 px into the panel.
  const BAND = 340;
  const rows = lines.length + (then ? thenLines.length * 0.62 + lines.length * 0.62 - lines.length : 0);
  const size = Math.min(wanted ?? 140, PANEL.width / (longest * 0.54 + 0.4), BAND / (Math.max(lines.length, rows + (then ? 0.3 : 0)) * 1.12));
  const lh = size * 1.12;
  const t = then && on ? at(on) : Infinity;
  const turn = then ? spring({ frame: frame - t, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 }) : 0;
  const top = 0;
  return (
    <Panel
      drift={false}
      sfx={
        <>
          {lines.map((_, i) => <Sfx key={i} src={asmr.swishSoft} at={2 + i * STAGGER} volume={0.22} />)}
          <Sfx src={asmr.pop(2)} at={2 + (lines.length - 1) * STAGGER + 10} volume={0.4} />
          {then ? <Sfx src={asmr.swish} at={t} volume={0.26} /> : null}
          {then ? <Sfx src={asmr.pop(4)} at={t + 10} volume={0.45} /> : null}
        </>
      }
    >
      <div style={{ position: 'absolute', left: 0, right: 0, top, translate: `0 ${-turn * lh * 0.38}px` }}>
        {lines.map((line, i) => (
          <Line key={i} text={line} p={spring({ frame: frame - 2 - i * STAGGER, fps, config: { damping: 200, mass: 0.6, stiffness: 140 }, durationInFrames: RISE })} size={size} lh={lh} dim={turn} shrink={interpolate(turn, [0, 1], [1, 0.62], clamp)} />
        ))}
        {thenLines.map((line, i) => (
          <Line key={`then-${i}`} text={line} p={spring({ frame: frame - t - 2 - i * STAGGER, fps, config: { damping: 200, mass: 0.6, stiffness: 140 }, durationInFrames: RISE })} size={size} lh={lh} />
        ))}
      </div>
    </Panel>
  );
};
