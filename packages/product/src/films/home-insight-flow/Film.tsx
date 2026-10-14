import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { BrandGlyph } from '../../lib/BrandGlyph';
import { Scene } from '../../lib/Scene';
import { font, ms } from '../../theme';
import { CHANNELS, COPY, FRAMES, SEGMENTS, TOPICS, type InsightIcon } from './data';

const BLUE = '#367cf4';
const LINE = '#d9e4f1';
const SECONDARY = '#687b93';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = Easing.bezier(0.4, 0, 0.2, 1);
const smooth = (frame: number, start: number, end: number) =>
  frame <= start ? 0 : frame >= end ? 1 : ease(interpolate(frame, [start, end], [0, 1], clamp));
const phase = (frame: number, start: number, end: number) => smooth(frame, start, end) * (1 - smooth(frame, 239, FRAMES - 1));

/** Semantic feature icons; platform trademarks use the shared BrandGlyph. */
const Icon: React.FC<{ name: InsightIcon; size: number; color?: string }> = ({ name, size, color = BLUE }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {name === 'growth' ? <><path d="M6 25V8M6 25H27" /><path d="m10 20 6-6 5 3 6-9" /><path d="M21 8h6v6" /></> : null}
    {name === 'business' ? <><rect x="5" y="10" width="22" height="17" rx="3" /><path d="M12 10V7a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v3M5 17c5 3 17 3 22 0M14 18h4v4h-4z" /></> : null}
    {name === 'ai' ? <><path d="m15 5 2.9 7.8L26 16l-8.1 3.2L15 27l-2.9-7.8L4 16l8.1-3.2L15 5Z" /><path d="M26 3v6M23 6h6" /></> : null}
    {name === 'comments' ? <><path d="M6 5h18a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H13l-7 5v-5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z" /><path d="M9 11h12M9 16h8" /></> : null}
  </svg>
);

const Canvas: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Scene blur={0} tone={ms.ice} vignette={false}>
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 75% at 45% 56%, rgba(226,239,255,0.55), rgba(248,250,253,0) 74%)' }} />
    <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink }}>{children}</AbsoluteFill>
  </Scene>
);

const Header: React.FC<{ title: string; mode: string; phone: boolean }> = ({ title, mode, phone }) => (
  <div style={{ position: 'absolute', inset: phone ? '56px 58px auto' : '54px 60px auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <span style={{ fontSize: phone ? 54 : 50, fontWeight: 600, letterSpacing: '-0.04em' }}>{title}</span>
    <span style={{ display: 'flex', alignItems: 'center', gap: 14, padding: phone ? '17px 23px' : '15px 23px', fontSize: phone ? 33 : 29, fontWeight: 500, border: '1px solid #dae4f0', borderRadius: 22, background: '#fff' }}>
      <span style={{ width: 13, height: 13, borderRadius: 5, background: BLUE }} />{mode}
    </span>
  </div>
);

/** A point follows a route only during collection; its return is invisible. */
const FlowDot: React.FC<{ path: string; frame: number; start: number; end: number }> = ({ path, frame, start, end }) => {
  const t = smooth(frame, start, end);
  const opacity = Math.sin(Math.PI * t) * 0.9;
  return <circle r="5" fill={BLUE} opacity={opacity} style={{ offsetPath: `path('${path}')`, offsetDistance: `${t * 100}%` }} />;
};

/** Posts and comments resolve into distinct, readable audience motivations. */
export const HomeAudience: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const phone = width === height;
  const source = phone ? { x: 150, y: 207, w: 635, h: 108 } : { x: 60, y: 408, w: 342, h: 160 };
  const row = phone ? { x: 150, y: 382, w: 692, h: 136, step: 160 } : { x: 510, y: 231, w: 630, h: 146, step: 190 };
  const fork = phone ? 99 : 453;
  const sourceY = source.y + source.h / 2;
  const ready = phase(frame, 12, 36);
  return (
    <Canvas>
      <Header {...COPY.audience} phone={phone} />
      <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
        {SEGMENTS.map((segment, i) => {
          const y = row.y + row.h / 2 + i * row.step;
          const path = phone
            ? `M ${source.x} ${sourceY} H ${fork + 18} Q ${fork} ${sourceY} ${fork} ${sourceY + 18} V ${y - 18} Q ${fork} ${y} ${fork + 18} ${y} H ${row.x}`
            : Math.abs(y - sourceY) < 36
              ? `M ${source.x + source.w} ${sourceY} H ${fork - 18} Q ${fork} ${sourceY} ${fork + 18} ${y} H ${row.x}`
              : `M ${source.x + source.w} ${sourceY} H ${fork - 18} Q ${fork} ${sourceY} ${fork} ${sourceY + (y > sourceY ? 18 : -18)} V ${y + (y > sourceY ? -18 : 18)} Q ${fork} ${y} ${fork + 18} ${y} H ${row.x}`;
          const progress = phase(frame, 25 + i * 18, 55 + i * 18);
          return <g key={segment.name}>
            <path d={path} fill="none" stroke={LINE} strokeWidth="2" />
            <path d={path} fill="none" stroke={BLUE} strokeWidth="2" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - progress} opacity={0.58} />
            <FlowDot path={path} frame={frame} start={20 + i * 18} end={58 + i * 18} />
          </g>;
        })}
      </svg>
      <div style={{ position: 'absolute', left: source.x, top: source.y, width: source.w, height: source.h, boxSizing: 'border-box', display: 'flex', alignItems: 'center', padding: phone ? '0 29px' : '0 28px', gap: phone ? 22 : 18, borderRadius: 24, background: '#fff', border: `1px solid rgba(116,155,211,${0.28 + ready * 0.2})`, boxShadow: '0 12px 36px rgba(43,71,108,0.055)' }}>
        <div style={{ width: phone ? 62 : 58, height: phone ? 62 : 58, flexShrink: 0, borderRadius: 17, background: '#edf4ff', display: 'grid', placeItems: 'center' }}><Icon name="comments" size={phone ? 39 : 36} /></div>
        <span style={{ fontSize: phone ? 40 : 34, fontWeight: 500, letterSpacing: '-0.035em', lineHeight: 1.2 }}>{COPY.audience.source}</span>
        {phone ? <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>{[0, 1, 2].map(i => <span key={i} style={{ width: 6, height: 6, borderRadius: 3, background: BLUE, opacity: 0.25 + ready * (0.3 + i * 0.12) }} />)}</span> : null}
      </div>
      {SEGMENTS.map((segment, i) => {
        const resolved = phase(frame, 42 + i * 18, 68 + i * 18);
        return <div key={segment.name} style={{ position: 'absolute', left: row.x, top: row.y + i * row.step, width: row.w, height: row.h, boxSizing: 'border-box', display: 'flex', alignItems: 'center', padding: phone ? '0 28px' : '0 25px', gap: phone ? 22 : 20, borderRadius: 24, border: `1px solid rgba(92,145,221,${0.2 + resolved * 0.36})`, background: '#fff', boxShadow: `0 12px 36px rgba(43,71,108,${0.035 + resolved * 0.025})`, transform: `translateX(${(1 - resolved) * (phone ? 12 : 18)}px)` }}>
          <div style={{ width: phone ? 68 : 65, height: phone ? 68 : 65, flexShrink: 0, borderRadius: 19, display: 'grid', placeItems: 'center', background: `rgba(225,238,255,${0.45 + resolved * 0.35})` }}><Icon name={segment.icon} size={phone ? 43 : 40} color={resolved > 0.01 ? BLUE : '#8698af'} /></div>
          <div style={{ opacity: 0.56 + resolved * 0.44 }}>
            <div style={{ fontSize: phone ? 36 : 35, fontWeight: 500, letterSpacing: '-0.035em', lineHeight: 1.2, whiteSpace: 'nowrap' }}>{segment.name}</div>
            <div style={{ fontSize: phone ? 32 : 29, color: SECONDARY, marginTop: 9, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>{segment.goal}</div>
          </div>
        </div>;
      })}
    </Canvas>
  );
};

/** Five sources settle into one qualitative topic comparison, without metrics. */
export const HomePerformance: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const phone = width === height;
  const channels = phone ? { y: 218, start: 132, step: 159, size: 75 } : { y: 220, start: 190, step: 205, size: 75 };
  const rows = phone ? { x: 58, y: 413, w: 784, h: 130, step: 148 } : { x: 125, y: 425, w: 950, h: 120, step: 142 };
  const mergeY = phone ? 353 : 366;
  const collected = phase(frame, 25, 87);
  const focus = phase(frame, 70, 102);
  return (
    <Canvas>
      <Header {...COPY.performance} phone={phone} />
      <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
        {CHANNELS.map((channel, i) => {
          const x = channels.start + i * channels.step;
          const path = `M ${x} ${channels.y + channels.size + 56} V ${mergeY - 15} Q ${x} ${mergeY} ${x + (x < width / 2 ? 15 : -15)} ${mergeY} H ${width / 2} V ${rows.y}`;
          const signal = phase(frame, 17 + i * 9, 46 + i * 9);
          return <g key={channel.name}>
            <path d={path} fill="none" stroke={LINE} strokeWidth="2" />
            <path d={path} fill="none" stroke={BLUE} strokeWidth="2" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - signal} opacity={0.32} />
            <FlowDot path={path} frame={frame} start={15 + i * 9} end={54 + i * 9} />
          </g>;
        })}
        <circle cx={width / 2} cy={mergeY} r="5" fill={BLUE} opacity={collected * 0.85} />
      </svg>
      {CHANNELS.map((channel, i) => <div key={channel.name} style={{ position: 'absolute', left: channels.start + i * channels.step, top: channels.y, translate: '-50% 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 17 }}>
        <BrandGlyph name={channel.name} size={channels.size} uid={`performance-${channel.name}`} />
        <span style={{ fontSize: phone ? 26 : 27, color: SECONDARY, letterSpacing: '-0.025em' }}>{channel.label}</span>
      </div>)}
      {TOPICS.map((topic, i) => {
        const selected = i === 0 ? focus : 0;
        return <div key={topic.name} style={{ position: 'absolute', left: rows.x, top: rows.y + i * rows.step, width: rows.w, height: rows.h, boxSizing: 'border-box', display: 'flex', alignItems: 'center', padding: phone ? '0 27px' : '0 33px', gap: phone ? 23 : 24, borderRadius: 24, background: '#fff', border: `1px solid rgba(78,137,225,${0.16 + selected * 0.52})`, boxShadow: `0 12px 35px rgba(43,71,108,${0.035 + selected * 0.035})` }}>
          <div style={{ width: phone ? 67 : 66, height: phone ? 67 : 66, borderRadius: 19, flexShrink: 0, display: 'grid', placeItems: 'center', background: i === 0 ? '#edf4ff' : '#f4f6fa' }}><Icon name={topic.icon} size={phone ? 42 : 39} color={i === 0 ? BLUE : '#8595aa'} /></div>
          <div>
            <div style={{ fontSize: phone ? 40 : 41, fontWeight: 500, letterSpacing: '-0.035em', lineHeight: 1.15, whiteSpace: 'nowrap' }}>{topic.name}</div>
            {i === 0 ? <div style={{ fontSize: phone ? 31 : 29, marginTop: 8, color: SECONDARY, opacity: focus }}>{COPY.performance.selected}</div> : null}
          </div>
          {/* Five equally sized cells represent joined channel signals, not counts or measured bars. */}
          <div style={{ display: 'flex', gap: phone ? 9 : 14, marginLeft: 'auto', alignItems: 'center' }}>
            {CHANNELS.map((channel, j) => <div key={channel.name} style={{ width: phone ? 19 : 26, height: phone ? 43 : 42, borderRadius: 7, background: i === 0 ? BLUE : '#e8eef6', opacity: i === 0 ? 0.18 + phase(frame, 28 + j * 9, 52 + j * 9) * 0.7 : 1, transform: i === 0 ? `scaleY(${0.65 + collected * 0.35})` : undefined }} />)}
          </div>
        </div>;
      })}
    </Canvas>
  );
};
