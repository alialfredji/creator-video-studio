import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { SimpleIcon } from 'simple-icons';
import { Sfx } from '../../lib/Sfx';
import { asmr } from '../../lib/asmr';
import { Check } from '../../lib/icons';
import { ScanBeam, passProgress } from '../../lib/Scan';
import { ms } from '../../theme';
import { GraphicProps } from '../../films/talk/lib';
import { PANEL, Panel, Ring, block, card, clamp, flyIn, headline } from './Panel';

/**
 * Tiles: a headline and a row of brand tiles that fly in from depth, each a
 * real brand mark from simple-icons (CC0 icon set; the marks stay their owners'
 * trademarks). On `scan` the app's scan beam sweeps the row (Mysocial reading
 * them); on `checks[i]` each tile earns its check with a ring, the last phrase
 * checking all that remain. Mustafa, 2026-10-11: "real brand logos", "much more
 * visual, cinematic, almost motion graphic".
 */
export const Tiles: React.FC<GraphicProps & { title: string; brands: SimpleIcon[]; scan?: string; checks: string[] }> = ({ at, title, brands, scan, checks }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const count = brands.length;
  const times = checks.map(at);
  const scanAt = scan ? at(scan) : -1;
  const SCAN = 26;
  const gap = 24;
  const w = (PANEL.width - gap * (count - 1)) / count;
  const h = 380;
  const { head, object: top } = block(h, true);
  const headIn = spring({ frame: frame - 2, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const checkAt = (i: number) => times[Math.min(i, times.length - 1)];
  const scanP = scan ? passProgress(frame, scanAt, SCAN) : 0;
  return (
    <Panel
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={2} volume={0.22} />
          {Array.from({ length: count }, (_, i) => <Sfx key={`p${i}`} src={asmr.pop(i)} at={6 + i * 4 + 8} volume={0.34} />)}
          {scan ? <Sfx src={asmr.beam} at={scanAt} volume={0.3} /> : null}
          {Array.from({ length: count }, (_, i) => <Sfx key={`t${i}`} src={asmr.tick(i)} at={checkAt(i) + 3} volume={0.3} />)}
          <Sfx src={asmr.chimeLow} at={checkAt(count - 1) + 6} volume={0.28} />
        </>
      }
    >
      <div style={{ position: 'absolute', left: 0, right: 0, top: head, textAlign: 'center', opacity: headIn, translate: `0 ${(1 - headIn) * 30}px`, transform: 'translateZ(40px)', ...headline }}>{title}</div>
      {Array.from({ length: count }, (_, i) => {
        const p = spring({ frame: frame - 6 - i * 4, fps, config: { damping: 16, mass: 0.7, stiffness: 150 }, durationInFrames: 24 });
        const c = spring({ frame: frame - checkAt(i) - 1, fps, config: { damping: 12, mass: 0.5, stiffness: 220 }, durationInFrames: 16 });
        const ring = interpolate(frame, [checkAt(i) + 1, checkAt(i) + 18], [0, 1], clamp);
        const lit = c > 0.2;
        return (
          <div key={i} style={{ position: 'absolute', left: i * (w + gap), top, width: w, height: h, transformStyle: 'preserve-3d', ...flyIn(p, 700, 22, (i - (count - 1) / 2) * -14) }}>
            <div style={{ position: 'absolute', inset: 0, ...card, overflow: 'hidden', borderColor: lit ? ms.logo.b : ms.line, boxShadow: lit ? `0 30px 70px rgba(37,110,255,0.16), 0 0 0 2px ${ms.logo.b}` : card.boxShadow }}>
              <div style={{ position: 'absolute', left: 0, right: 0, top: 70, display: 'flex', justifyContent: 'center' }}>
                <svg width={150} height={150} viewBox="0 0 24 24" role="img" aria-label={brands[i].title}>
                  <path d={brands[i].path} fill={`#${brands[i].hex}`} />
                </svg>
              </div>
              <div style={{ position: 'absolute', left: 0, right: 0, top: 262, textAlign: 'center', fontSize: 40, fontWeight: 600, letterSpacing: '-0.02em', color: ms.ink }}>{brands[i].title}</div>
              {scan ? <ScanBeam progress={scanP} height={h} beamHeight={h * 0.6} /> : null}
            </div>
            <div style={{ position: 'absolute', right: 22, top: 22, transform: 'translateZ(60px)', scale: String(Math.min(1.1, c)), opacity: interpolate(c, [0, 0.2], [0, 1], clamp) }}>
              <Check size={60} />
              <Ring p={ring} radius={30} />
            </div>
          </div>
        );
      })}
    </Panel>
  );
};
