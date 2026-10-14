import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr } from '../../lib/asmr';
import { ms } from '../../theme';
import { GraphicProps } from '../../films/talk/lib';
import { PANEL, Panel, Ring, block, card, clamp, flyIn, headline } from './Panel';

/**
 * Reasons: a headline and one row per thing he lists, each with its own
 * visual metaphor instead of a check (Mustafa on cut 5: "each thing should have
 * its own visual that explains … what is a clear idea, make a metaphor for
 * that"). The row flies in on its phrase and the metaphor plays:
 *   idea      a bulb switches on and its rays pop
 *   audience  a row of people lights up and three bars rise (no figures: no claim)
 *   fit       two circles slide together and their overlap glows
 */
export type Metaphor = 'idea' | 'audience' | 'fit';

const Bulb: React.FC<{ p: number; frame: number }> = ({ p, frame }) => {
  const on = interpolate(p, [0.5, 1], [0, 1], clamp);
  const flicker = on > 0 && on < 1 ? 0.6 + 0.4 * Math.abs(Math.sin(frame * 1.7)) : 1;
  const glow = on * flicker;
  return (
    <svg width={120} height={120} viewBox="0 0 120 120">
      <defs>
        <radialGradient id="bulb-g" cx="40%" cy="35%" r="70%"><stop offset="0%" stopColor={ms.logo.a} /><stop offset="55%" stopColor={ms.logo.b} /><stop offset="100%" stopColor={ms.logo.c} /></radialGradient>
      </defs>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const a = (-150 + i * 30) * (Math.PI / 180);
        const r0 = 44, r1 = 44 + 14 * glow;
        return <line key={i} x1={60 + Math.cos(a) * r0} y1={52 + Math.sin(a) * r0} x2={60 + Math.cos(a) * r1} y2={52 + Math.sin(a) * r1} stroke={ms.logo.b} strokeWidth={4} strokeLinecap="round" opacity={glow} />;
      })}
      <path d="M60 18c-17 0-30 13-30 29 0 10 5 17 11 23 4 4 6 8 6 13h26c0-5 2-9 6-13 6-6 11-13 11-23 0-16-13-29-30-29z" fill={glow > 0 ? 'url(#bulb-g)' : ms.fill} stroke={ms.ink} strokeWidth={3.5} strokeLinejoin="round" style={{ filter: glow > 0 ? `drop-shadow(0 0 ${10 * glow}px ${ms.logo.a})` : 'none' }} />
      <rect x="47" y="87" width="26" height="8" rx="3" fill={ms.ink} />
      <rect x="50" y="98" width="20" height="7" rx="3" fill={ms.ink} />
    </svg>
  );
};

const Audience: React.FC<{ p: number }> = ({ p }) => {
  const lit = [0.15, 0.35, 0.55, 0.75, 0.95].map((at) => interpolate(p, [at, Math.min(1, at + 0.2)], [0, 1], clamp));
  const bars = [0.45, 0.75, 1];
  return (
    <svg width={120} height={120} viewBox="0 0 120 120">
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`translate(${12 + i * 24} 30)`}>
          <circle cx="0" cy="-9" r="7" fill={lit[i] > 0.5 ? ms.logo.b : '#c7c7cc'} />
          <path d="M-11 12c0-7 5-12 11-12s11 5 11 12z" fill={lit[i] > 0.5 ? ms.logo.b : '#c7c7cc'} />
        </g>
      ))}
      {bars.map((h, i) => {
        const v = interpolate(p, [0.4 + i * 0.15, 0.7 + i * 0.15], [0, 1], clamp) * h;
        return <rect key={i} x={22 + i * 28} y={108 - 56 * v} width={20} height={56 * v} rx={5} fill={i === bars.length - 1 ? ms.logo.c : ms.logo.b} opacity={i === bars.length - 1 ? 1 : 0.7} />;
      })}
      <line x1="16" y1="108" x2="104" y2="108" stroke={ms.line} strokeWidth={3} strokeLinecap="round" />
    </svg>
  );
};

const Fit: React.FC<{ p: number }> = ({ p }) => {
  const d = interpolate(p, [0, 0.8], [38, 16], clamp);
  const glow = interpolate(p, [0.7, 1], [0, 1], clamp);
  return (
    <svg width={120} height={120} viewBox="0 0 120 120">
      <defs>
        <clipPath id="fit-l"><circle cx={60 - d} cy="60" r="34" /></clipPath>
        <radialGradient id="fit-g" cx="50%" cy="40%" r="70%"><stop offset="0%" stopColor={ms.logo.a} /><stop offset="100%" stopColor={ms.logo.c} /></radialGradient>
      </defs>
      <circle cx={60 - d} cy="60" r="34" fill={ms.white} stroke={ms.ink} strokeWidth={3.5} />
      <circle cx={60 + d} cy="60" r="34" fill={ms.white} stroke={ms.ink} strokeWidth={3.5} />
      <g clipPath="url(#fit-l)">
        <circle cx={60 + d} cy="60" r="34" fill="url(#fit-g)" opacity={0.25 + 0.75 * glow} style={{ filter: glow > 0 ? `drop-shadow(0 0 ${8 * glow}px ${ms.logo.a})` : 'none' }} />
      </g>
      <circle cx={60 - d} cy="60" r="34" fill="none" stroke={ms.ink} strokeWidth={3.5} />
      <path d="M52 61l6 6 11-13" stroke={ms.white} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={glow} />
    </svg>
  );
};

export const Reasons: React.FC<GraphicProps & { title?: string; items: Array<{ text: string; on: string; metaphor: Metaphor }> }> = ({ at, title, items }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const times = items.map((it) => at(it.on));
  const h = 150;
  const gap = 20;
  const { head: headTop, object: top } = block(items.length * h + (items.length - 1) * gap, Boolean(title));
  const head = spring({ frame: frame - 2, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  return (
    <Panel
      sfx={
        <>
          {title ? <Sfx src={asmr.swishSoft} at={2} volume={0.22} /> : null}
          {times.map((t, i) => <Sfx key={`s${i}`} src={asmr.swishSoft} at={t - 4} volume={0.18} />)}
          {times.map((t, i) => <Sfx key={`p${i}`} src={asmr.pop(1 + i * 2)} at={t + 6} volume={0.4} />)}
          {times.map((t, i) => <Sfx key={`t${i}`} src={asmr.tick(i)} at={t + 16} volume={0.28} />)}
          <Sfx src={asmr.chimeLow} at={times[times.length - 1] + 18} volume={0.28} />
        </>
      }
    >
      {title ? <div style={{ position: 'absolute', left: 0, right: 0, top: headTop, textAlign: 'center', opacity: head, translate: `0 ${(1 - head) * 30}px`, transform: 'translateZ(40px)', ...headline }}>{title}</div> : null}
      {items.map((it, i) => {
        const p = spring({ frame: frame - times[i], fps, config: { damping: 15, mass: 0.7, stiffness: 150 }, durationInFrames: 24 });
        const play = interpolate(frame, [times[i] + 6, times[i] + 30], [0, 1], clamp);
        return (
          <div key={i} style={{ position: 'absolute', left: 0, top: top + i * (h + gap), width: PANEL.width, height: h, transformStyle: 'preserve-3d', ...flyIn(p, 800, 30, i % 2 ? 10 : -10) }}>
            <div style={{ position: 'absolute', inset: 0, ...card, display: 'flex', alignItems: 'center', gap: 30, padding: '0 30px', boxSizing: 'border-box', transform: `translateZ(${i * 30}px)` }}>
              <div style={{ position: 'relative', width: 120, height: 120, flexShrink: 0 }}>
                {it.metaphor === 'idea' ? <Bulb p={play} frame={frame} /> : it.metaphor === 'audience' ? <Audience p={play} /> : <Fit p={play} />}
                <Ring p={interpolate(frame, [times[i] + 22, times[i] + 40], [0, 1], clamp)} radius={60} />
              </div>
              <div style={{ fontSize: 58, fontWeight: 600, letterSpacing: '-0.03em', color: ms.ink, whiteSpace: 'nowrap' }}>{it.text}</div>
            </div>
          </div>
        );
      })}
    </Panel>
  );
};

