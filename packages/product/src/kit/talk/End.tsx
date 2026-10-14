import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr, whoosh } from '../../lib/asmr';
import { LogoMark } from '../../lib/Logo';
import { ms } from '../../theme';
import { GraphicProps } from '../../films/talk/lib';
import { PANEL, Panel, Ring, clamp } from './Panel';
import { kitTheme } from '../theme';

/**
 * End: the mark's three dots spiral in and lock, a ring pulses out over a
 * soft halo, the name rises and the mysocial.io pill lands. Nothing else, so
 * the film ends clean while he says his last line.
 */
const LOCK = 18;

export const End: React.FC<GraphicProps & { url?: string }> = ({ url = 'mysocial.io' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = kitTheme('light');
  const size = 230;
  const cx = PANEL.width / 2;
  const cy = 70 + size / 2;
  const pops = [0, 1, 2].map((i) => spring({ frame: frame - 2 - i * 4, fps, config: { damping: 11, mass: 0.45, stiffness: 200 }, durationInFrames: 16 })) as [number, number, number];
  const pop = spring({ frame: frame - LOCK, fps, config: { damping: 9, mass: 0.5, stiffness: 220 }, durationInFrames: 22 });
  const markScale = 1 + 0.12 * Math.sin(Math.min(1, pop) * Math.PI);
  const ring = interpolate(frame, [LOCK, LOCK + 24], [0, 1], clamp);
  const glow = interpolate(frame, [LOCK - 4, LOCK + 16], [0, 1], clamp);
  const name = spring({ frame: frame - LOCK - 4, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 14 });
  const pill = spring({ frame: frame - LOCK - 18, fps, config: { damping: 14, mass: 0.6, stiffness: 170 }, durationInFrames: 20 });
  return (
    <Panel
      sfx={
        <>
          <Sfx src={whoosh.sparkle.src} at={LOCK - Math.round(whoosh.sparkle.peak * 30)} volume={0.35} />
          {[0, 1, 2].map((i) => <Sfx key={i} src={asmr.pop(i + 1)} at={6 + i * 4} volume={0.34} />)}
          <Sfx src={asmr.chime} at={LOCK} volume={0.42} />
          <Sfx src={asmr.tap(1)} at={LOCK + 20} volume={0.3} />
        </>
      }
    >
      <div style={{ position: 'absolute', inset: -200, background: theme.halo(((cx + 200) / (PANEL.width + 400)) * 100, ((cy + 200) / (PANEL.height + 400)) * 100, 520), opacity: glow }} />
      <div style={{ position: 'absolute', left: cx, top: cy }}>
        <Ring p={ring} radius={size * 0.9} width={4} />
      </div>
      <div style={{ position: 'absolute', left: cx - size / 2, top: cy - size / 2, scale: String(markScale) }}>
        <LogoMark size={size} pop={pops} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 330, textAlign: 'center', fontSize: 110, fontWeight: 700, letterSpacing: '-0.045em', color: ms.ink, opacity: name, translate: `0 ${(1 - name) * 30}px` }}>Mysocial</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 490, display: 'flex', justifyContent: 'center', opacity: interpolate(pill, [0, 0.25], [0, 1], clamp), scale: String(0.86 + 0.14 * Math.min(1.06, pill)) }}>
        <div style={{ padding: '18px 44px', borderRadius: 999, background: ms.ink, color: ms.white, fontSize: 46, fontWeight: 600, letterSpacing: '-0.02em' }}>{url}</div>
      </div>
    </Panel>
  );
};
